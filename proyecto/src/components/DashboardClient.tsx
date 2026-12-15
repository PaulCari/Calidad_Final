'use client';

import { useMemo, useState } from 'react';
import { DashboardSummary, EntityRowItem, SemaphoreLevel } from '@/core/types';
import EntityDetailModal, { semaphoreBadgeClass } from './EntityDetailModal';

interface Props {
  initialSummary: DashboardSummary;
  initialItems: EntityRowItem[];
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

function KpiCards({ summary }: { summary: DashboardSummary }) {
  return (
    <section className="grid-kpis" data-testid="kpi-section">
      <div className="card">
        <div className="kpi-label">Cobertura Piloto</div>
        <div className="kpi-value" data-testid="kpi-audited">
          {summary.totalAudited} / {summary.totalEntities}
        </div>
        <div className="kpi-sub">Entidades auditadas (Arequipa + Regiones)</div>
      </div>

      <div className="card">
        <div className="kpi-label">Promedio Global</div>
        <div className="kpi-value" data-testid="kpi-global-avg">
          {summary.globalAverage.toFixed(1)} / 100
        </div>
        <div className="kpi-sub">
          Arequipa: <strong>{summary.arequipaAverage.toFixed(1)}</strong> · Regiones:{' '}
          <strong>{summary.regionesAverage.toFixed(1)}</strong>
        </div>
      </div>

      <div className="card">
        <div className="kpi-label">Alojamiento gob.pe vs. Propio</div>
        <div className="kpi-value">
          {summary.gobPeAverage.toFixed(1)} vs {summary.propioAverage.toFixed(1)}
        </div>
        <div className="kpi-sub">
          Efectivo por URL final: {summary.effectiveGobPeAverage.toFixed(1)} ({summary.effectiveGobPeCount}) vs{' '}
          {summary.effectivePropioAverage.toFixed(1)} ({summary.effectivePropioCount})
        </div>
      </div>

      <div className="card">
        <div className="kpi-label">Semáforo de Calidad</div>
        <div className="kpi-value" style={{ fontSize: '1.1rem', marginTop: '10px' }}>
          <span className="badge badge-verde" style={{ marginRight: 6 }}>
            Verde: {summary.semaphoreCounts.VERDE}
          </span>
          <span className="badge badge-ambar" style={{ marginRight: 6 }}>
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
    <div className="filters-bar">
      <input
        className="input"
        data-testid="search-input"
        placeholder="Buscar entidad, región o dominio..."
        value={props.search}
        onChange={(e) => props.onSearch(e.target.value)}
      />
      <select
        className="select"
        data-testid="cohort-filter"
        value={props.cohortFilter}
        onChange={(e) => props.onCohort(e.target.value as 'all' | 'arequipa' | 'regiones')}
      >
        <option value="all">Todas las cohortes</option>
        <option value="arequipa">Solo Arequipa</option>
        <option value="regiones">Solo Otras Regiones</option>
      </select>
      <select
        className="select"
        data-testid="level-filter"
        value={props.levelFilter}
        onChange={(e) =>
          props.onLevel(e.target.value as 'all' | 'gore' | 'provincial' | 'distrital')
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
        value={props.hostingFilter}
        onChange={(e) => props.onHosting(e.target.value as 'all' | 'propio' | 'gob.pe')}
      >
        <option value="all">Todo alojamiento</option>
        <option value="propio">Dominio propio (.gob.pe)</option>
        <option value="gob.pe">Plataforma gob.pe</option>
      </select>
      <select
        className="select"
        data-testid="semaphore-filter"
        value={props.semaphoreFilter}
        onChange={(e) => props.onSemaphore(e.target.value as 'all' | SemaphoreLevel)}
      >
        <option value="all">Todo semáforo</option>
        <option value="VERDE">Verde (90–100)</option>
        <option value="AMBAR">Ámbar (50–89)</option>
        <option value="ROJO">Rojo (0–49)</option>
      </select>
      <button
        type="button"
        className="btn btn-secondary"
        data-testid="sort-toggle-btn"
        onClick={props.onToggleSort}
      >
        Orden: {props.sortDir === 'desc' ? 'Mayor a menor' : 'Menor a mayor'}
      </button>
      <button type="button" className="btn" data-testid="export-csv-btn" onClick={props.onExportCsv}>
        Exportar CSV
      </button>
    </div>
  );
}

function RankingTable({
  items,
  auditingId,
  onSelect,
  onRunAudit,
}: {
  items: EntityRowItem[];
  auditingId: string | null;
  onSelect: (item: EntityRowItem) => void;
  onRunAudit: (entityId: string) => void;
}) {
  return (
    <div className="table-wrap">
      <table data-testid="ranking-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Entidad Pública</th>
            <th>Cohorte / Tipo</th>
            <th>Global (0-100)</th>
            <th>Semáforo</th>
            <th>Cap. Interacc. (25%)</th>
            <th>Desemp. (20%)</th>
            <th>Fiabil. (20%)</th>
            <th>Segur. (20%)</th>
            <th>Compat. (15%)</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => {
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
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      data-testid={`detail-btn-${entity.id}`}
                      onClick={() => onSelect(item)}
                    >
                      Ver informe
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      data-testid={`audit-btn-${entity.id}`}
                      disabled={auditingId !== null}
                      onClick={() => onRunAudit(entity.id)}
                    >
                      {auditingId === entity.id ? 'Auditando...' : 'Auditar'}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
          {items.length === 0 && (
            <tr>
              <td colSpan={11} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>
                No existen entidades que coincidan con los filtros seleccionados.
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
    setLiveStatus(`Ejecutando auditoría ISO 25040 en vivo para ${entityId}...`);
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
      <div className={selected ? 'no-print' : ''}>
        <KpiCards summary={summary} />
        {liveStatus && (
          <div
            className="card"
            style={{ marginBottom: 16, borderLeft: '4px solid #0f3d75' }}
            data-testid="live-audit-status"
          >
            {liveStatus}
          </div>
        )}
        <section className="card" style={{ marginBottom: 20 }}>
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
            onSelect={setSelected}
            onRunAudit={runLiveAudit}
          />
        </section>
      </div>
      {selected && <EntityDetailModal item={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
