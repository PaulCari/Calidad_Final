'use client';

import { useEffect, useState } from 'react';
import { AuditResult, AvailabilityProbe, EntityRowItem, SemaphoreLevel } from '@/core/types';

interface Props {
  item: EntityRowItem;
  onClose: () => void;
}

interface EntityHistoryPayload {
  history: AuditResult[];
  probes: AvailabilityProbe[];
}

export function semaphoreBadgeClass(sem?: SemaphoreLevel): string {
  if (sem === 'VERDE') return 'badge badge-verde';
  if (sem === 'AMBAR') return 'badge badge-ambar';
  if (sem === 'ROJO') return 'badge badge-rojo';
  return 'badge badge-neutral';
}

function formatDateIso(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

const yn = (val: boolean) => (val ? 'Sí' : 'No');

function ProbeTimelineChart({ probes }: { probes: AvailabilityProbe[] }) {
  if (probes.length === 0) {
    return <p className="muted-sm">Sin sondeos registrados todavía.</p>;
  }
  const recent = probes.slice(-14);
  const maxLatency = Math.max(500, ...recent.map((p) => p.latencyMs ?? 0));

  return (
    <div data-testid="probe-timeline">
      <div className="trend-bars">
        {recent.map((p, idx) => {
          const hPct = p.latencyMs ? Math.max(12, Math.round((p.latencyMs / maxLatency) * 100)) : 12;
          return (
            <div
              key={`${p.checkedAt}-${idx}`}
              className="trend-bar-col"
              title={`${formatDateIso(p.checkedAt)} · HTTP ${p.statusCode ?? '-'} · ${p.latencyMs ?? '-'} ms`}
            >
              <div
                className={`trend-bar-fill ${p.ok ? 'bar-ok' : 'bar-fail'}`}
                style={{ height: `${hPct}%` }}
              />
              <span className="trend-bar-label">{p.latencyMs ?? 'err'}</span>
            </div>
          );
        })}
      </div>
      <div className="muted-sm" style={{ marginTop: 6 }}>
        Últimos {recent.length} sondeos de disponibilidad (latencia en ms; verde = HTTP 2xx/3xx, rojo = error).
      </div>
    </div>
  );
}

function SecurityDetailsBlock({ audit }: { audit: AuditResult }) {
  const sec = audit.raw.security;
  const comp = audit.raw.compatibility;
  const tlsExpiringSoon = sec.tlsDaysRemaining !== null && sec.tlsDaysRemaining < 15;
  const tlsText =
    sec.usesHttps && sec.tlsValid
      ? `Sí (${sec.tlsProtocol ?? 'TLS'}, ${sec.tlsDaysRemaining ?? '?'} días)`
      : 'No';

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Higiene de Seguridad y Compatibilidad</h3>
      <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.88rem' }}>
        <li>
          HTTPS / TLS válido: {tlsText}
          {tlsExpiringSoon && (
            <span className="badge badge-ambar" style={{ marginLeft: 6 }}>
              Vence pronto
            </span>
          )}
        </li>
        <li>
          Redirección HTTP→HTTPS: {yn(sec.redirectsHttpToHttps)}
          {sec.redirectCheckDetail ? ` (${sec.redirectCheckDetail})` : ''}
        </li>
        <li>
          HSTS: {yn(sec.hasHsts)} · CSP: {yn(sec.hasCsp)}
        </li>
        <li>
          X-Content-Type-Options: {yn(sec.hasXContentTypeOptions)} · Anti-clickjacking:{' '}
          {yn(sec.hasClickjackingProtection)}
        </li>
        <li>
          Referrer-Policy: {yn(sec.hasReferrerPolicy)} · Contenido mixto:{' '}
          {sec.hasMixedContent ? 'Detectado' : 'No'}
        </li>
        {sec.cookiesTotal !== undefined && (
          <li>
            Cookies ({sec.cookiesTotal}): Secure={sec.cookiesSecureCount ?? 0}, HttpOnly=
            {sec.cookiesHttpOnlyCount ?? 0}, SameSite={sec.cookiesSameSiteCount ?? 0}
          </li>
        )}
        <li>
          Viewport móvil / Sin overflow móvil: {yn(comp.hasViewportMeta)} /{' '}
          {yn(comp.noHorizontalOverflowMobile)}
        </li>
        {comp.desktopLoadedWithoutFatal !== undefined && (
          <li>
            Escritorio (1366×768): {comp.desktopLoadedWithoutFatal ? 'OK' : 'Error'} / Sin overflow:{' '}
            {yn(Boolean(comp.noHorizontalOverflowDesktop))}
          </li>
        )}
      </ul>
    </div>
  );
}

function AuditKpisBlock({ audit }: { audit: AuditResult }) {
  const perf = audit.raw.performance;
  const rel = audit.raw.reliability;
  return (
    <div className="grid-kpis" style={{ marginBottom: 16 }}>
      <div className="card">
        <div className="kpi-label">Índice Global</div>
        <div className="kpi-value">{audit.globalScore.toFixed(1)} / 100</div>
        <div className="kpi-sub">
          <span className={semaphoreBadgeClass(audit.semaphore)}>{audit.semaphore}</span>
        </div>
      </div>
      <div className="card">
        <div className="kpi-label">Disponibilidad / Latencia</div>
        <div className="kpi-value" style={{ fontSize: '1.25rem' }}>
          {rel.availabilityPct}%
        </div>
        <div className="kpi-sub">
          Mediana: {rel.medianLatencyMs ?? '—'} ms · Sondeos: {rel.probesOk}/{rel.probesTotal}
        </div>
      </div>
      <div className="card">
        <div className="kpi-label">Rendimiento Móvil</div>
        <div className="kpi-value" style={{ fontSize: '1.05rem' }}>
          LCP: {perf.lcpSec ?? '—'}s · TTFB: {perf.ttfbSec ?? '—'}s
        </div>
        <div className="kpi-sub">
          CLS: {perf.cls ?? '—'} · Peso: {perf.pageWeightMb ?? '—'} MB
          {perf.measurementSource ? ` (${perf.measurementSource})` : ''}
        </div>
      </div>
    </div>
  );
}

function ViolationsTable({ audit }: { audit: AuditResult }) {
  const acc = audit.raw.accessibility;
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <h3 style={{ marginTop: 0 }}>
        Hallazgos de Accesibilidad WCAG 2.2 (`axe-core`) — {acc.violationsCount} reglas incumplidas /{' '}
        {acc.passesCount} cumplidas
      </h3>
      {acc.topViolations.length === 0 ? (
        <p style={{ margin: 0, color: '#166534' }}>
          No se detectaron violaciones automáticas en esta corrida (requiere revisión manual complementaria).
        </p>
      ) : (
        <table data-testid="wcag-violations-table">
          <thead>
            <tr>
              <th>Regla</th>
              <th>Impacto</th>
              <th>Descripción</th>
              <th>Nodos</th>
              <th className="no-print">Guía</th>
            </tr>
          </thead>
          <tbody>
            {acc.topViolations.map((v) => (
              <tr key={v.id}>
                <td>
                  <code>{v.id}</code>
                </td>
                <td>
                  <strong>{v.impact}</strong>
                </td>
                <td>{v.description}</td>
                <td>{v.nodesCount}</td>
                <td className="no-print">
                  <a href={v.helpUrl} target="_blank" rel="noopener noreferrer">
                    Remediar
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function EntityDetailModal({ item, onClose }: Props) {
  const [showRawJson, setShowRawJson] = useState(false);
  const [historyData, setHistoryData] = useState<EntityHistoryPayload | null>(null);
  const { entity, latestAudit } = item;

  useEffect(() => {
    let active = true;
    fetch(`/api/entities/${encodeURIComponent(entity.id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: EntityHistoryPayload | null) => {
        if (active && data) {
          setHistoryData({ history: data.history ?? [], probes: data.probes ?? [] });
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [entity.id]);

  return (
    <div className="modal-backdrop" data-testid="entity-detail-modal">
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <h2 style={{ margin: 0 }}>{entity.name}</h2>
            <p className="muted-sm" style={{ margin: '4px 0 0' }}>
              <a href={entity.url} target="_blank" rel="noopener noreferrer">
                {entity.url}
              </a>
              {latestAudit && latestAudit.finalUrl !== entity.url && (
                <span> → {latestAudit.finalUrl}</span>
              )}{' '}
              · Región: {entity.region} · Alojamiento: {entity.hostingType}
            </p>
            {latestAudit && (
              <p className="muted-sm" style={{ margin: '4px 0 0' }} data-testid="modal-executed-at">
                <strong>Fecha de auditoría:</strong> {formatDateIso(latestAudit.executedAt)} · ID:{' '}
                <code>{latestAudit.auditId.slice(0, 8)}</code>
              </p>
            )}
          </div>
          <div className="no-print" style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn"
              data-testid="print-report-btn"
              onClick={() => window.print()}
            >
              Imprimir / PDF
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              data-testid="close-modal-btn"
              onClick={onClose}
            >
              Cerrar
            </button>
          </div>
        </div>

        {!latestAudit ? (
          <p>Aún no se ha ejecutado una auditoría para esta entidad.</p>
        ) : (
          <div>
            <AuditKpisBlock audit={latestAudit} />

            <div className="grid-2" style={{ marginBottom: 16 }}>
              <div className="card">
                <h3 style={{ marginTop: 0 }}>5 Dimensiones ISO/IEC 25010:2023</h3>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  <li>
                    Interaction Capability (WCAG 2.2):{' '}
                    <strong>{latestAudit.dimensions.interactionCapability}</strong>
                  </li>
                  <li>
                    Performance Efficiency:{' '}
                    <strong>{latestAudit.dimensions.performanceEfficiency}</strong>
                  </li>
                  <li>
                    Reliability: <strong>{latestAudit.dimensions.reliability}</strong>
                  </li>
                  <li>
                    Security (Higiene pasiva): <strong>{latestAudit.dimensions.security}</strong>
                  </li>
                  <li>
                    Compatibility: <strong>{latestAudit.dimensions.compatibility}</strong>
                  </li>
                </ul>
              </div>
              <SecurityDetailsBlock audit={latestAudit} />
            </div>

            <div className="card" style={{ marginBottom: 16 }} data-testid="history-trend-card">
              <h3 style={{ marginTop: 0 }}>Tendencia Temporal y Sondeos Continuos</h3>
              <ProbeTimelineChart probes={historyData?.probes ?? []} />
              {historyData && historyData.history.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <strong style={{ fontSize: '0.85rem' }}>
                    Historial de auditorías ({historyData.history.length}):
                  </strong>
                  <ul className="history-list">
                    {historyData.history.slice(0, 5).map((h) => (
                      <li key={h.auditId}>
                        <span>{formatDateIso(h.executedAt)}</span> —{' '}
                        <strong>{h.globalScore.toFixed(1)}/100</strong> ({h.semaphore})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <ViolationsTable audit={latestAudit} />

            {latestAudit.notes.length > 0 && (
              <div className="card" style={{ marginBottom: 16 }}>
                <h3 style={{ marginTop: 0 }}>Observaciones de ejecución</h3>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {latestAudit.notes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="no-print">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowRawJson((s) => !s)}
              >
                {showRawJson ? 'Ocultar JSON crudo' : 'Ver evidencia JSON cruda'}
              </button>
              {showRawJson && (
                <pre className="json-box" style={{ marginTop: 12 }}>
                  {JSON.stringify(latestAudit, null, 2)}
                </pre>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
