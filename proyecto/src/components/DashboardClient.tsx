'use client';

import { useMemo, useState } from 'react';
import { AuditResult, PublicEntity, SemaphoreLevel } from '@/core/types';

export interface EntityRowItem {
  entity: PublicEntity;
  latestAudit: AuditResult | null;
}

export interface DashboardSummary {
  totalEntities: number;
  totalAudited: number;
  globalAverage: number;
  arequipaAverage: number;
  regionesAverage: number;
  gobPeAverage: number;
  propioAverage: number;
  semaphoreCounts: {
    VERDE: number;
    AMBAR: number;
    ROJO: number;
  };
}

interface Props {
  initialSummary: DashboardSummary;
  initialItems: EntityRowItem[];
}

function semaphoreBadgeClass(sem?: SemaphoreLevel): string {
  if (sem === 'VERDE') return 'badge badge-verde';
  if (sem === 'AMBAR') return 'badge badge-ambar';
  if (sem === 'ROJO') return 'badge badge-rojo';
  return 'badge badge-neutral';
}

function ScoreCell({ value }: { value: number | undefined }) {
  if (value === undefined) return <span style={{ color: '#64748b' }}>—</span>;
  return (
    <span>
      <span className="score-bar-wrap">
        <span className="score-bar-fill" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </span>
      <strong>{value.toFixed(1)}</strong>
    </span>
  );
}

export default function DashboardClient({ initialSummary, initialItems }: Props) {
  const [cohortFilter, setCohortFilter] = useState<'all' | 'arequipa' | 'regiones'>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | 'gore' | 'provincial' | 'distrital'>('all');
  const [hostingFilter, setHostingFilter] = useState<'all' | 'propio' | 'gob.pe'>('all');
  const [semaphoreFilter, setSemaphoreFilter] = useState<'all' | SemaphoreLevel>('all');
  const [search, setSearch] = useState('');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [selected, setSelected] = useState<EntityRowItem | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = initialItems.filter(({ entity, latestAudit }) => {
      if (cohortFilter !== 'all' && entity.cohort !== cohortFilter) return false;
      if (levelFilter !== 'all' && entity.level !== levelFilter) return false;
      if (hostingFilter !== 'all' && entity.hostingType !== hostingFilter) return false;
      if (semaphoreFilter !== 'all' && latestAudit?.semaphore !== semaphoreFilter) return false;
      if (
        q &&
        !entity.name.toLowerCase().includes(q) &&
        !entity.region.toLowerCase().includes(q) &&
        !entity.url.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const sa = a.latestAudit?.globalScore ?? -1;
      const sb = b.latestAudit?.globalScore ?? -1;
      return sortDir === 'desc' ? sb - sa : sa - sb;
    });
    return list;
  }, [initialItems, cohortFilter, levelFilter, hostingFilter, semaphoreFilter, search, sortDir]);

  function exportCsv() {
    const headers = [
      'id',
      'entidad',
      'cohorte',
      'region',
      'nivel',
      'alojamiento',
      'url',
      'indice_global',
      'semaforo',
      'accesibilidad',
      'desempeno',
      'fiabilidad',
      'seguridad',
      'compatibilidad',
      'fecha',
    ];
    const lines = [headers.join(',')];
    for (const { entity, latestAudit } of filteredItems) {
      lines.push(
        [
          entity.id,
          `"${entity.name.replace(/"/g, '""')}"`,
          entity.cohort,
          entity.region,
          entity.level,
          entity.hostingType,
          entity.url,
          latestAudit?.globalScore ?? '',
          latestAudit?.semaphore ?? 'SIN_AUDITORIA',
          latestAudit?.dimensions.interactionCapability ?? '',
          latestAudit?.dimensions.performanceEfficiency ?? '',
          latestAudit?.dimensions.reliability ?? '',
          latestAudit?.dimensions.security ?? '',
          latestAudit?.dimensions.compatibility ?? '',
          latestAudit?.executedAt ?? '',
        ].join(','),
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'govquality-pe-resultados.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      {/* KPIs principales */}
      <section className="grid-kpis" data-testid="kpi-section">
        <div className="card">
          <div className="kpi-label">Cobertura Piloto</div>
          <div className="kpi-value" data-testid="kpi-audited">
            {initialSummary.totalAudited} / {initialSummary.totalEntities}
          </div>
          <div className="kpi-sub">Entidades auditadas (Arequipa + Regiones)</div>
        </div>

        <div className="card">
          <div className="kpi-label">Promedio Global</div>
          <div className="kpi-value" data-testid="kpi-global-avg">
            {initialSummary.globalAverage.toFixed(1)} / 100
          </div>
          <div className="kpi-sub">
            Arequipa: <strong>{initialSummary.arequipaAverage.toFixed(1)}</strong> · Regiones:{' '}
            <strong>{initialSummary.regionesAverage.toFixed(1)}</strong>
          </div>
        </div>

        <div className="card">
          <div className="kpi-label">Alojamiento gob.pe vs. Propio</div>
          <div className="kpi-value">
            {initialSummary.gobPeAverage.toFixed(1)} vs {initialSummary.propioAverage.toFixed(1)}
          </div>
          <div className="kpi-sub">Brecha entre plataforma centralizada e infraestructura propia</div>
        </div>

        <div className="card">
          <div className="kpi-label">Semáforo de Calidad</div>
          <div className="kpi-value" style={{ fontSize: '1.1rem', marginTop: '10px' }}>
            <span className="badge badge-verde" style={{ marginRight: 6 }}>
              Verde: {initialSummary.semaphoreCounts.VERDE}
            </span>
            <span className="badge badge-ambar" style={{ marginRight: 6 }}>
              Ámbar: {initialSummary.semaphoreCounts.AMBAR}
            </span>
            <span className="badge badge-rojo">Rojo: {initialSummary.semaphoreCounts.ROJO}</span>
          </div>
          <div className="kpi-sub">Verde ≥ 90 · Ámbar 50–89 · Rojo &lt; 50</div>
        </div>
      </section>

      {/* Filtros y acciones */}
      <section className="card" style={{ marginBottom: 20 }}>
        <div className="filters-bar">
          <input
            className="input"
            data-testid="search-input"
            placeholder="Buscar entidad, región o dominio..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            data-testid="cohort-filter"
            value={cohortFilter}
            onChange={(e) => setCohortFilter(e.target.value as 'all' | 'arequipa' | 'regiones')}
          >
            <option value="all">Todas las cohortes</option>
            <option value="arequipa">Solo Arequipa</option>
            <option value="regiones">Solo Otras Regiones</option>
          </select>

          <select
            className="select"
            data-testid="level-filter"
            value={levelFilter}
            onChange={(e) =>
              setLevelFilter(e.target.value as 'all' | 'gore' | 'provincial' | 'distrital')
            }
          >
            <option value="all">Todos los niveles</option>
            <option value="gore">Gobierno Regional</option>
            <option value="provincial">Municipalidad Provincial</option>
            <option value="distrital">Municipalidad Distrital</option>
          </select>

          <select
            className="select"
            data-testid="hosting-filter"
            value={hostingFilter}
            onChange={(e) => setHostingFilter(e.target.value as 'all' | 'propio' | 'gob.pe')}
          >
            <option value="all">Todo alojamiento</option>
            <option value="propio">Dominio propio (.gob.pe)</option>
            <option value="gob.pe">Plataforma gob.pe</option>
          </select>

          <select
            className="select"
            data-testid="semaphore-filter"
            value={semaphoreFilter}
            onChange={(e) => setSemaphoreFilter(e.target.value as 'all' | SemaphoreLevel)}
          >
            <option value="all">Todo semáforo</option>
            <option value="VERDE">Verde (90–100)</option>
            <option value="AMBAR">Ámbar (50–89)</option>
            <option value="ROJO">Rojo (0–49)</option>
          </select>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
          >
            Orden: {sortDir === 'desc' ? 'Mayor a menor' : 'Menor a mayor'}
          </button>

          <button type="button" className="btn" data-testid="export-csv-btn" onClick={exportCsv}>
            Exportar CSV
          </button>
        </div>

        {/* Tabla principal de ranking */}
        <div className="table-wrap">
          <table data-testid="ranking-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Entidad Pública</th>
                <th>Cohorte / Tipo</th>
                <th>Global (0-100)</th>
                <th>Semáforo</th>
                <th>Accesib. (25%)</th>
                <th>Desemp. (20%)</th>
                <th>Fiabil. (20%)</th>
                <th>Segur. (20%)</th>
                <th>Compat. (15%)</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item, idx) => {
                const { entity, latestAudit } = item;
                return (
                  <tr key={entity.id} data-testid={`entity-row-${entity.id}`}>
                    <td>{idx + 1}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{entity.name}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        <a href={entity.url} target="_blank" rel="noopener noreferrer">
                          {entity.url}
                        </a>{' '}
                        · <span style={{ fontWeight: 500 }}>{entity.hostingType}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ textTransform: 'capitalize' }}>{entity.region}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{entity.level}</div>
                    </td>
                    <td>
                      <strong>{latestAudit ? latestAudit.globalScore.toFixed(1) : '—'}</strong>
                      {latestAudit?.cappedByT01 && (
                        <div style={{ fontSize: '0.7rem', color: '#991b1b' }}>Tope T-01</div>
                      )}
                      {latestAudit?.cappedByT02 && (
                        <div style={{ fontSize: '0.7rem', color: '#991b1b' }}>Tope T-02</div>
                      )}
                    </td>
                    <td>
                      <span className={semaphoreBadgeClass(latestAudit?.semaphore)}>
                        {latestAudit ? latestAudit.semaphore : 'PENDIENTE'}
                      </span>
                    </td>
                    <td>
                      <ScoreCell value={latestAudit?.dimensions.interactionCapability} />
                    </td>
                    <td>
                      <ScoreCell value={latestAudit?.dimensions.performanceEfficiency} />
                    </td>
                    <td>
                      <ScoreCell value={latestAudit?.dimensions.reliability} />
                    </td>
                    <td>
                      <ScoreCell value={latestAudit?.dimensions.security} />
                    </td>
                    <td>
                      <ScoreCell value={latestAudit?.dimensions.compatibility} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        data-testid={`detail-btn-${entity.id}`}
                        onClick={() => {
                          setSelected(item);
                          setShowRawJson(false);
                        }}
                      >
                        Ver informe
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan={11} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>
                    No existen entidades que coincidan con los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal / Reporte Técnico por Entidad */}
      {selected && (
        <div className="modal-backdrop" data-testid="entity-detail-modal">
          <div className="modal-panel">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
                borderBottom: '1px solid #e2e8f0',
                paddingBottom: 12,
                marginBottom: 16,
              }}
            >
              <div>
                <h2 style={{ margin: 0 }}>{selected.entity.name}</h2>
                <p style={{ margin: '4px 0 0', color: '#475569', fontSize: '0.9rem' }}>
                  <a href={selected.entity.url} target="_blank" rel="noopener noreferrer">
                    {selected.entity.url}
                  </a>
                  {selected.latestAudit && selected.latestAudit.finalUrl !== selected.entity.url && (
                    <span> → {selected.latestAudit.finalUrl}</span>
                  )}{' '}
                  · Región: {selected.entity.region} · Alojamiento: {selected.entity.hostingType}
                </p>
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
                  onClick={() => setSelected(null)}
                >
                  Cerrar
                </button>
              </div>
            </div>

            {!selected.latestAudit ? (
              <p>Aún no se ha ejecutado una auditoría para esta entidad.</p>
            ) : (
              <div>
                <div className="grid-kpis" style={{ marginBottom: 16 }}>
                  <div className="card">
                    <div className="kpi-label">Índice Global</div>
                    <div className="kpi-value">{selected.latestAudit.globalScore.toFixed(1)} / 100</div>
                    <div className="kpi-sub">
                      <span className={semaphoreBadgeClass(selected.latestAudit.semaphore)}>
                        {selected.latestAudit.semaphore}
                      </span>
                    </div>
                  </div>
                  <div className="card">
                    <div className="kpi-label">Disponibilidad / Latencia</div>
                    <div className="kpi-value" style={{ fontSize: '1.25rem' }}>
                      {selected.latestAudit.raw.reliability.availabilityPct}%
                    </div>
                    <div className="kpi-sub">
                      Latencia mediana:{' '}
                      {selected.latestAudit.raw.reliability.medianLatencyMs ?? '—'} ms
                    </div>
                  </div>
                  <div className="card">
                    <div className="kpi-label">Rendimiento Móvil</div>
                    <div className="kpi-value" style={{ fontSize: '1.1rem' }}>
                      LCP: {selected.latestAudit.raw.performance.lcpSec ?? '—'}s · TTFB:{' '}
                      {selected.latestAudit.raw.performance.ttfbSec ?? '—'}s
                    </div>
                    <div className="kpi-sub">
                      CLS: {selected.latestAudit.raw.performance.cls ?? '—'} · Peso:{' '}
                      {selected.latestAudit.raw.performance.pageWeightMb ?? '—'} MB
                    </div>
                  </div>
                </div>

                <div className="grid-2" style={{ marginBottom: 16 }}>
                  <div className="card">
                    <h3 style={{ marginTop: 0 }}>5 Dimensiones ISO/IEC 25010:2023</h3>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      <li>
                        Interaction Capability (Accesibilidad WCAG 2.2):{' '}
                        <strong>{selected.latestAudit.dimensions.interactionCapability}</strong>
                      </li>
                      <li>
                        Performance Efficiency:{' '}
                        <strong>{selected.latestAudit.dimensions.performanceEfficiency}</strong>
                      </li>
                      <li>
                        Reliability:{' '}
                        <strong>{selected.latestAudit.dimensions.reliability}</strong>
                      </li>
                      <li>
                        Security (Higiene pasiva):{' '}
                        <strong>{selected.latestAudit.dimensions.security}</strong>
                      </li>
                      <li>
                        Compatibility:{' '}
                        <strong>{selected.latestAudit.dimensions.compatibility}</strong>
                      </li>
                    </ul>
                  </div>

                  <div className="card">
                    <h3 style={{ marginTop: 0 }}>Higiene de Seguridad y Compatibilidad</h3>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.88rem' }}>
                      <li>
                        HTTPS / TLS válido:{' '}
                        {selected.latestAudit.raw.security.usesHttps &&
                        selected.latestAudit.raw.security.tlsValid
                          ? `Sí (${selected.latestAudit.raw.security.tlsProtocol ?? 'TLS'}, ${selected.latestAudit.raw.security.tlsDaysRemaining ?? '?'} días)`
                          : 'No'}
                      </li>
                      <li>
                        Redirección HTTP→HTTPS:{' '}
                        {selected.latestAudit.raw.security.redirectsHttpToHttps ? 'Sí' : 'No'}
                      </li>
                      <li>HSTS: {selected.latestAudit.raw.security.hasHsts ? 'Sí' : 'No'}</li>
                      <li>CSP: {selected.latestAudit.raw.security.hasCsp ? 'Sí' : 'No'}</li>
                      <li>
                        X-Content-Type-Options:{' '}
                        {selected.latestAudit.raw.security.hasXContentTypeOptions ? 'Sí' : 'No'}
                      </li>
                      <li>
                        Anti-clickjacking:{' '}
                        {selected.latestAudit.raw.security.hasClickjackingProtection ? 'Sí' : 'No'}
                      </li>
                      <li>
                        Viewport móvil / Sin desbordamiento:{' '}
                        {selected.latestAudit.raw.compatibility.hasViewportMeta ? 'Sí' : 'No'} /{' '}
                        {selected.latestAudit.raw.compatibility.noHorizontalOverflowMobile
                          ? 'Sí'
                          : 'No'}
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="card" style={{ marginBottom: 16 }}>
                  <h3 style={{ marginTop: 0 }}>
                    Hallazgos de Accesibilidad WCAG 2.2 (`axe-core`) —{' '}
                    {selected.latestAudit.raw.accessibility.violationsCount} reglas incumplidas /{' '}
                    {selected.latestAudit.raw.accessibility.passesCount} cumplidas
                  </h3>
                  {selected.latestAudit.raw.accessibility.topViolations.length === 0 ? (
                    <p style={{ margin: 0, color: '#166534' }}>
                      No se detectaron violaciones automáticas en esta corrida (nota: requiere revisión manual complementaria).
                    </p>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          <th>Regla</th>
                          <th>Impacto</th>
                          <th>Descripción</th>
                          <th>Nodos</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selected.latestAudit.raw.accessibility.topViolations.map((v) => (
                          <tr key={v.id}>
                            <td>
                              <code>{v.id}</code>
                            </td>
                            <td>
                              <strong>{v.impact}</strong>
                            </td>
                            <td>{v.description}</td>
                            <td>{v.nodesCount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {selected.latestAudit.notes.length > 0 && (
                  <div className="card" style={{ marginBottom: 16 }}>
                    <h3 style={{ marginTop: 0 }}>Observaciones de ejecución</h3>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {selected.latestAudit.notes.map((n, i) => (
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
                      {JSON.stringify(selected.latestAudit, null, 2)}
                    </pre>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
