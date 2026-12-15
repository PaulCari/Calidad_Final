'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type Ref } from 'react';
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
  return 'badge';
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
    <div className="timeline" data-testid="probe-timeline">
      <ol className="trend-bars" aria-label="Sondeos recientes de disponibilidad" tabIndex={0}>
        {recent.map((p, idx) => {
          const hPct = p.latencyMs ? Math.max(12, Math.round((p.latencyMs / maxLatency) * 100)) : 12;
          return (
            <li
              key={`${p.checkedAt}-${idx}`}
              className="trend-bar-col"
              title={`${formatDateIso(p.checkedAt)} · HTTP ${p.statusCode ?? '-'} · ${p.latencyMs ?? '-'} ms`}
            >
              <span className="sr-only">
                {formatDateIso(p.checkedAt)}. {p.ok ? 'Correcto' : 'Error'}. HTTP {p.statusCode ?? '—'}.
                {' '}Latencia: {p.latencyMs === null ? 'sin dato' : `${p.latencyMs} ms`}.
              </span>
              <div className="trend-bar-track" aria-hidden="true">
                <div
                  className={p.ok ? 'trend-bar-fill' : 'trend-bar-fill trend-bar-fill--failed'}
                  style={{ height: `${hPct}%` }}
                />
              </div>
              <span className="trend-bar-label" aria-hidden="true">{p.ok ? '' : '× '}{p.latencyMs ?? '—'}</span>
            </li>
          );
        })}
      </ol>
      <p className="muted-sm">
        Últimos {recent.length} sondeos de disponibilidad. Latencia en ms; × indica error.
      </p>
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
      <h3 className="section-title">Higiene de Seguridad y Compatibilidad</h3>
      <ul className="detail-list">
        <li>
          HTTPS / TLS válido: {tlsText}
          {tlsExpiringSoon && (
            <> <span className="badge badge-ambar">Vence pronto</span></>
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
    <section className="grid-kpis grid-kpis--report" aria-label="Indicadores del informe">
      <div className="metric">
        <div className="kpi-label">Índice Global</div>
        <div className="kpi-value">{audit.globalScore.toFixed(1)} / 100</div>
        <div className="kpi-sub">
          <span className={semaphoreBadgeClass(audit.semaphore)}>{audit.semaphore}</span>
        </div>
      </div>
      <div className="metric">
        <div className="kpi-label">Disponibilidad / Latencia</div>
        <div className="kpi-value">
          {rel.availabilityPct}%
        </div>
        <div className="kpi-sub">
          Mediana: {rel.medianLatencyMs ?? '—'} ms · Sondeos: {rel.probesOk}/{rel.probesTotal}
        </div>
      </div>
      <div className="metric">
        <div className="kpi-label">Rendimiento Móvil</div>
        <div className="kpi-value kpi-value--compact">
          LCP: {perf.lcpSec ?? '—'}s · TTFB: {perf.ttfbSec ?? '—'}s
        </div>
        <div className="kpi-sub">
          CLS: {perf.cls ?? '—'} · Peso: {perf.pageWeightMb ?? '—'} MB
          {perf.measurementSource ? ` (${perf.measurementSource})` : ''}
        </div>
      </div>
    </section>
  );
}

function ViolationsTable({ audit }: { audit: AuditResult }) {
  const acc = audit.raw.accessibility;
  return (
    <section className="card table-panel" aria-labelledby="violations-title">
      <div className="panel-heading">
        <h3 className="section-title" id="violations-title">Hallazgos de Accesibilidad WCAG 2.2</h3>
        <p className="muted-sm">
          <code translate="no">axe-core</code>: {acc.violationsCount} reglas incumplidas / {acc.passesCount} cumplidas
        </p>
      </div>
      {acc.topViolations.length === 0 ? (
        <p className="muted-sm table-note">
          No se detectaron violaciones automáticas en esta corrida (requiere revisión manual complementaria).
        </p>
      ) : (
        <div className="table-wrap" role="region" aria-label="Tabla de hallazgos WCAG" tabIndex={0}>
          <table className="violations-table" data-testid="wcag-violations-table">
            <thead>
              <tr>
                <th scope="col">Regla</th>
                <th scope="col">Impacto</th>
                <th scope="col">Descripción</th>
                <th scope="col" className="numeric">Nodos</th>
                <th scope="col" className="no-print">Guía</th>
              </tr>
            </thead>
            <tbody>
              {acc.topViolations.map((v) => (
                <tr key={v.id}>
                  <td><code translate="no">{v.id}</code></td>
                  <td><strong>{v.impact}</strong></td>
                  <td>{v.description}</td>
                  <td className="numeric">{v.nodesCount}</td>
                  <td className="no-print">
                    <a href={v.helpUrl} target="_blank" rel="noopener noreferrer" aria-label={`Remediar: ${v.id}`}>
                      Remediar
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function keepFocusInReport(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== 'Tab') return;

  const stops = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), [tabindex="0"]'),
  );
  const first = stops[0];
  const last = stops.at(-1);
  if (!first || !last) return;

  const focused = document.activeElement;
  if (event.shiftKey && (focused === first || !stops.some((stop) => stop === focused))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && focused === last) {
    event.preventDefault();
    first.focus();
  }
}

function ReportHeader({
  item,
  titleRef,
  onClose,
}: {
  item: EntityRowItem;
  titleRef: Ref<HTMLHeadingElement>;
  onClose: () => void;
}) {
  const { entity, latestAudit } = item;

  return (
    <header className="modal-header">
      <div className="modal-intro">
        <h2 className="modal-title" id="report-title" tabIndex={-1} ref={titleRef}>{entity.name}</h2>
        <p className="muted-sm">
          <a href={entity.url} target="_blank" rel="noopener noreferrer">
            <span translate="no">{entity.url}</span>
          </a>
          {latestAudit && latestAudit.finalUrl !== entity.url && (
            <span translate="no"> → {latestAudit.finalUrl}</span>
          )}{' '}
          · Región: {entity.region} · Alojamiento: {entity.hostingType}
        </p>
        {latestAudit && (
          <p className="muted-sm" data-testid="modal-executed-at">
            <strong>Fecha de auditoría:</strong> {formatDateIso(latestAudit.executedAt)} · ID:{' '}
            <code translate="no">{latestAudit.auditId.slice(0, 8)}</code>
          </p>
        )}
      </div>
      <div className="actions no-print">
        <button
          type="button"
          className="btn btn-primary"
          data-testid="print-report-btn"
          onClick={() => window.print()}
        >
          Imprimir / PDF
        </button>
        <button type="button" className="btn" data-testid="close-modal-btn" onClick={onClose}>
          Cerrar
        </button>
      </div>
    </header>
  );
}

export default function EntityDetailModal({ item, onClose }: Props) {
  const [showRawJson, setShowRawJson] = useState(false);
  const [historyData, setHistoryData] = useState<EntityHistoryPayload | null>(null);
  const { entity, latestAudit } = item;
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const opener = document.activeElement;
    titleRef.current?.focus({ preventScroll: true });
    return () => {
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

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
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
        onKeyDown={keepFocusInReport}
      >
        <ReportHeader item={item} titleRef={titleRef} onClose={onClose} />

        {!latestAudit ? (
          <p>Aún no se ha ejecutado una auditoría para esta entidad.</p>
        ) : (
          <div className="stack">
            <AuditKpisBlock audit={latestAudit} />

            <div className="grid-2">
              <div className="card">
                <h3 className="section-title">5 Dimensiones ISO/IEC 25010:2023</h3>
                <ul className="detail-list">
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

            <div className="card" data-testid="history-trend-card">
              <h3 className="section-title">Tendencia Temporal y Sondeos Continuos</h3>
              <ProbeTimelineChart probes={historyData?.probes ?? []} />
              {historyData && historyData.history.length > 0 && (
                <div className="history-block">
                  <strong>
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
              <div className="card">
                <h3 className="section-title">Observaciones de ejecución</h3>
                <ul className="detail-list">
                  {latestAudit.notes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="no-print">
              <button
                type="button"
                className="btn"
                aria-expanded={showRawJson}
                onClick={() => setShowRawJson((s) => !s)}
              >
                {showRawJson ? 'Ocultar JSON crudo' : 'Ver evidencia JSON cruda'}
              </button>
              {showRawJson && (
                <pre className="json-box" role="region" aria-label="Evidencia JSON cruda" tabIndex={0} translate="no">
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
