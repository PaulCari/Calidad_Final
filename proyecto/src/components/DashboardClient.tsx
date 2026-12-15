'use client';

import { useMemo, useState } from 'react';
import { DashboardSummary, EntityRowItem, SemaphoreLevel } from '@/core/types';
import EntityDetailModal, { semaphoreBadgeClass } from './EntityDetailModal';

interface Props {
  initialSummary: DashboardSummary;
  initialItems: EntityRowItem[];
}

function ScoreCell({ value }: { value: number | undefined }) {
  if (value === undefined) return <span className="muted-sm">—</span>;
  return (
    <span className="score">
      <span className="score-bar-wrap" aria-hidden="true">
        <span className="score-bar-fill" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </span>
      <strong className="score-value">{value.toFixed(1)}</strong>
    </span>
  );
}

function KpiCards({ summary }: { summary: DashboardSummary }) {
  return (
    <section className="grid-kpis" aria-label="Indicadores del piloto" data-testid="kpi-section">
      <div className="metric">
        <div className="kpi-label">Cobertura Piloto</div>
        <div className="kpi-value" data-testid="kpi-audited">
          {summary.totalAudited} / {summary.totalEntities}
        </div>
        <div className="kpi-sub">Entidades auditadas (Arequipa + Regiones)</div>
      </div>

      <div className="metric">
        <div className="kpi-label">Promedio Global</div>
        <div className="kpi-value" data-testid="kpi-global-avg">
          {summary.globalAverage.toFixed(1)} / 100
        </div>
        <div className="kpi-sub">
          Arequipa: <strong>{summary.arequipaAverage.toFixed(1)}</strong> · Regiones:{' '}
          <strong>{summary.regionesAverage.toFixed(1)}</strong>
        </div>
      </div>

      <div className="metric">
        <div className="kpi-label">Alojamiento gob.pe vs. Propio</div>
        <div className="kpi-value">
          {summary.gobPeAverage.toFixed(1)} vs {summary.propioAverage.toFixed(1)}
        </div>
        <div className="kpi-sub">
          Efectivo por URL final: {summary.effectiveGobPeAverage.toFixed(1)} ({summary.effectiveGobPeCount}) vs{' '}
          {summary.effectivePropioAverage.toFixed(1)} ({summary.effectivePropioCount})
        </div>
      </div>

      <div className="metric">
        <div className="kpi-label">Semáforo de Calidad</div>
        <div className="badge-list">
          <span className="badge badge-verde">
            Verde: {summary.semaphoreCounts.VERDE}
          </span>
          <span className="badge badge-ambar">
            Ámbar: {summary.semaphoreCounts.AMBAR}
          </span>
          <span className="badge badge-rojo">Rojo: {summary.semaphoreCounts.ROJO}</span>
        </div>
        <div className="kpi-sub">Verde ≥ 90 · Ámbar 50–89 · Rojo &lt; 50</div>
      </div>
    </section>
  );
}

function entityToCsvRow({ entity, latestAudit }: EntityRowItem): string {
  const base = [
    entity.id,
    `"${entity.name.replace(/"/g, '""')}"`,
    entity.cohort,
    entity.region,
    entity.level,
    entity.hostingType,
    entity.url,
  ];
  if (!latestAudit) {
    return [...base, '', 'SIN_AUDITORIA', '', '', '', '', '', ''].join(',');
  }
  const d = latestAudit.dimensions;
  return [
    ...base,
    latestAudit.globalScore,
    latestAudit.semaphore,
    d.interactionCapability,
    d.performanceEfficiency,
    d.reliability,
    d.security,
    d.compatibility,
    latestAudit.executedAt,
  ].join(',');
}

function buildCsvContent(items: EntityRowItem[]): string {
  const header =
    'id,entidad,cohorte,region,nivel,alojamiento,url,indice_global,semaforo,accesibilidad,desempeno,fiabilidad,seguridad,compatibilidad,fecha';
  return [header, ...items.map(entityToCsvRow)].join('\n');
}

function FiltersToolbar(props: {
  search: string;
  onSearch: (v: string) => void;
  cohortFilter: 'all' | 'arequipa' | 'regiones';
  onCohort: (v: 'all' | 'arequipa' | 'regiones') => void;
  levelFilter: 'all' | 'gore' | 'provincial' | 'distrital';
  onLevel: (v: 'all' | 'gore' | 'provincial' | 'distrital') => void;
  hostingFilter: 'all' | 'propio' | 'gob.pe';
  onHosting: (v: 'all' | 'propio' | 'gob.pe') => void;
  semaphoreFilter: 'all' | SemaphoreLevel;
  onSemaphore: (v: 'all' | SemaphoreLevel) => void;
  sortDir: 'desc' | 'asc';
  onToggleSort: () => void;
  onExportCsv: () => void;
}) {
  return (
    <div className="filters-bar" role="group" aria-label="Filtros y acciones del ranking">
      <div className="filter-fields">
        <label className="field field-search">
          Buscar entidad, región o dominio
          <input
            className="input"
            name="busqueda"
            autoComplete="off"
            data-testid="search-input"
            placeholder="Ej.: Cusco o gob.pe…"
            value={props.search}
            onChange={(e) => props.onSearch(e.target.value)}
          />
        </label>
        <label className="field">
          Cohorte
          <select
            className="select"
            data-testid="cohort-filter"
            value={props.cohortFilter}
            onChange={(e) => props.onCohort(e.target.value as 'all' | 'arequipa' | 'regiones')}
          >
            <option value="all">Todas</option>
            <option value="arequipa">Solo Arequipa</option>
            <option value="regiones">Solo Otras Regiones</option>
          </select>
        </label>
        <label className="field">
          Nivel
          <select
            className="select"
            data-testid="level-filter"
            value={props.levelFilter}
            onChange={(e) =>
              props.onLevel(e.target.value as 'all' | 'gore' | 'provincial' | 'distrital')
            }
          >
            <option value="all">Todos</option>
            <option value="gore">Regional</option>
            <option value="provincial">Provincial</option>
            <option value="distrital">Distrital</option>
          </select>
        </label>
        <label className="field">
          Alojamiento
          <select
            className="select"
            data-testid="hosting-filter"
            value={props.hostingFilter}
            onChange={(e) => props.onHosting(e.target.value as 'all' | 'propio' | 'gob.pe')}
          >
            <option value="all">Todos</option>
            <option value="propio">Dominio propio (.gob.pe)</option>
            <option value="gob.pe">gob.pe</option>
          </select>
        </label>
        <label className="field">
          Semáforo
          <select
            className="select"
            data-testid="semaphore-filter"
            value={props.semaphoreFilter}
            onChange={(e) => props.onSemaphore(e.target.value as 'all' | SemaphoreLevel)}
          >
            <option value="all">Todos</option>
            <option value="VERDE">Verde (90–100)</option>
            <option value="AMBAR">Ámbar (50–89)</option>
            <option value="ROJO">Rojo (0–49)</option>
          </select>
        </label>
      </div>
      <div className="actions toolbar-actions">
        <button type="button" className="btn" data-testid="sort-toggle-btn" onClick={props.onToggleSort}>
          Orden: {props.sortDir === 'desc' ? 'Mayor a menor' : 'Menor a mayor'}
        </button>
        <button type="button" className="btn btn-primary" data-testid="export-csv-btn" onClick={props.onExportCsv}>
          Exportar CSV
        </button>
      </div>
      <p className="muted-sm table-scroll-hint">Desplaza la tabla para ver todas las columnas y acciones.</p>
    </div>
  );
}

function RankingTable({
  items,
  auditingId,
  sortDir,
  onSelect,
  onRunAudit,
}: {
  items: EntityRowItem[];
  auditingId: string | null;
  sortDir: 'desc' | 'asc';
  onSelect: (item: EntityRowItem) => void;
  onRunAudit: (entityId: string) => void;
}) {
  return (
    <div className="table-wrap" role="region" aria-label="Tabla del ranking de portales" tabIndex={0}>
      <table className="ranking-table" data-testid="ranking-table">
        <thead>
          <tr>
            <th scope="col" className="numeric">#</th>
            <th scope="col" className="entity-cell">Entidad pública</th>
            <th scope="col">Cohorte / Tipo</th>
            <th scope="col" className="numeric" aria-sort={sortDir === 'desc' ? 'descending' : 'ascending'}>
              Global <span className="nowrap">(0–100)</span>
            </th>
            <th scope="col">Semáforo</th>
            <th scope="col" className="numeric">Cap. de interacción (25%)</th>
            <th scope="col" className="numeric">Desempeño (20%)</th>
            <th scope="col" className="numeric">Fiabilidad (20%)</th>
            <th scope="col" className="numeric">Seguridad (20%)</th>
            <th scope="col" className="numeric">Compatibilidad (15%)</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => {
            const { entity, latestAudit } = item;
            return (
              <tr key={entity.id} data-testid={`entity-row-${entity.id}`}>
                <td className="numeric">{idx + 1}</td>
                <td className="entity-cell">
                  <div className="entity-name">{entity.name}</div>
                  <div className="cell-meta">
                    <a href={entity.url} target="_blank" rel="noopener noreferrer">
                      <span translate="no">{entity.url}</span>
                    </a>{' '}
                    · <span translate="no">{entity.hostingType}</span>
                  </div>
                </td>
                <td>
                  <div className="region-name">{entity.region}</div>
                  <div className="cell-meta">{entity.level}</div>
                </td>
                <td className="numeric">
                  <strong>{latestAudit ? latestAudit.globalScore.toFixed(1) : '—'}</strong>
                  {latestAudit?.cappedByT01 && (
                    <div><span className="badge badge-rojo nowrap">Tope T-01</span></div>
                  )}
                  {latestAudit?.cappedByT02 && (
                    <div><span className="badge badge-rojo nowrap">Tope T-02</span></div>
                  )}
                </td>
                <td>
                  <span className={`${semaphoreBadgeClass(latestAudit?.semaphore)} nowrap`}>
                    {latestAudit ? latestAudit.semaphore : 'PENDIENTE'}
                  </span>
                </td>
                <td className="numeric">
                  <ScoreCell value={latestAudit?.dimensions.interactionCapability} />
                </td>
                <td className="numeric">
                  <ScoreCell value={latestAudit?.dimensions.performanceEfficiency} />
                </td>
                <td className="numeric">
                  <ScoreCell value={latestAudit?.dimensions.reliability} />
                </td>
                <td className="numeric">
                  <ScoreCell value={latestAudit?.dimensions.security} />
                </td>
                <td className="numeric">
                  <ScoreCell value={latestAudit?.dimensions.compatibility} />
                </td>
                <td>
                  <div className="actions row-actions">
                    <button
                      type="button"
                      className="btn btn-sm nowrap"
                      data-testid={`detail-btn-${entity.id}`}
                      aria-label={`Ver informe de ${entity.name}`}
                      onClick={() => onSelect(item)}
                    >
                      Ver informe
                    </button>
                    <button
                      type="button"
                      className="btn btn-quiet btn-sm nowrap"
                      data-testid={`audit-btn-${entity.id}`}
                      aria-label={auditingId === entity.id ? `Auditando ${entity.name}…` : `Auditar ${entity.name}`}
                      disabled={auditingId !== null}
                      onClick={() => onRunAudit(entity.id)}
                    >
                      {auditingId === entity.id ? 'Auditando…' : 'Auditar'}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
          {items.length === 0 && (
            <tr>
              <td colSpan={11} className="empty-row">
                <p>No hay entidades que coincidan. Cambia la búsqueda o los filtros.</p>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function DashboardClient({ initialSummary, initialItems }: Props) {
  const [summary, setSummary] = useState<DashboardSummary>(initialSummary);
  const [items, setItems] = useState<EntityRowItem[]>(initialItems);
  const [cohortFilter, setCohortFilter] = useState<'all' | 'arequipa' | 'regiones'>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | 'gore' | 'provincial' | 'distrital'>('all');
  const [hostingFilter, setHostingFilter] = useState<'all' | 'propio' | 'gob.pe'>('all');
  const [semaphoreFilter, setSemaphoreFilter] = useState<'all' | SemaphoreLevel>('all');
  const [search, setSearch] = useState('');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [selected, setSelected] = useState<EntityRowItem | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [auditingId, setAuditingId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter(({ entity, latestAudit }) => {
      if (cohortFilter !== 'all' && entity.cohort !== cohortFilter) return false;
      if (levelFilter !== 'all' && entity.level !== levelFilter) return false;
      if (hostingFilter !== 'all' && entity.hostingType !== hostingFilter) return false;
      if (semaphoreFilter !== 'all' && latestAudit?.semaphore !== semaphoreFilter) return false;
      if (!q) return true;
      return (
        entity.name.toLowerCase().includes(q) ||
        entity.region.toLowerCase().includes(q) ||
        entity.url.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      const sa = a.latestAudit?.globalScore ?? -1;
      const sb = b.latestAudit?.globalScore ?? -1;
      return sortDir === 'desc' ? sb - sa : sa - sb;
    });
    return list;
  }, [items, cohortFilter, levelFilter, hostingFilter, semaphoreFilter, search, sortDir]);

  function exportCsv() {
    const csv = buildCsvContent(filteredItems);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'govquality-pe-resultados.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function runLiveAudit(entityId: string) {
    setAuditingId(entityId);
    setLiveStatus(`Ejecutando auditoría ISO 25040 en vivo para ${entityId}…`);
    try {
      const res = await fetch('/api/audits/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityId, useLighthouse: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLiveStatus(`Aviso: ${data.error ?? 'No se pudo completar la auditoría.'}`);
        return;
      }
      setItems((prev) =>
        prev.map((row) =>
          row.entity.id === entityId ? { ...row, latestAudit: data.audit } : row,
        ),
      );
      if (data.summary) setSummary(data.summary);
      setLiveStatus(
        `Auditoría completada para ${data.entity.name}: ${data.audit.globalScore.toFixed(1)}/100 (${data.audit.semaphore}).`,
      );
    } catch {
      setLiveStatus('Error de red al invocar auditoría en vivo.');
    } finally {
      setAuditingId(null);
    }
  }

  return (
    <div>
      <div className={selected ? 'stack no-print' : 'stack'}>
        <header className="page-heading">
          <h1>Tablero de Portales</h1>
          <p>Compara la calidad técnica de portales públicos de Arequipa y otras regiones.</p>
          <p className="page-reference">
            ISO/IEC 25010:2023, ISO/IEC 25040 y WCAG 2.2 (RSGTD N.° 001-2025-PCM/SGTD). UNSA-EPIS.
          </p>
        </header>
        <KpiCards summary={summary} />
        <div role="status" className={liveStatus ? 'card audit-status' : 'sr-only'} data-testid="live-audit-status">
          {liveStatus}
        </div>
        <section className="card table-panel" aria-labelledby="ranking-title">
          <div className="panel-heading">
            <h2 className="section-title" id="ranking-title">Ranking de entidades</h2>
          </div>
          <FiltersToolbar
            search={search}
            onSearch={setSearch}
            cohortFilter={cohortFilter}
            onCohort={setCohortFilter}
            levelFilter={levelFilter}
            onLevel={setLevelFilter}
            hostingFilter={hostingFilter}
            onHosting={setHostingFilter}
            semaphoreFilter={semaphoreFilter}
            onSemaphore={setSemaphoreFilter}
            sortDir={sortDir}
            onToggleSort={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
            onExportCsv={exportCsv}
          />
          <RankingTable
            items={filteredItems}
            auditingId={auditingId}
            sortDir={sortDir}
            onSelect={setSelected}
            onRunAudit={runLiveAudit}
          />
        </section>
      </div>
      {selected && <EntityDetailModal item={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
