import { AuditResult, DashboardSummary, EntityRowItem, PublicEntity } from './types';

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100;
}

export function isEffectiveGobPeUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === 'gob.pe' || host === 'www.gob.pe';
  } catch {
    return false;
  }
}

export function buildDashboardSummary(items: EntityRowItem[]): DashboardSummary {
  const audited = items.filter(
    (x): x is { entity: PublicEntity; latestAudit: AuditResult } => x.latestAudit !== null,
  );

  const byEffectiveGob = audited.filter((x) => isEffectiveGobPeUrl(x.latestAudit.finalUrl));
  const byEffectivePropio = audited.filter((x) => !isEffectiveGobPeUrl(x.latestAudit.finalUrl));

  return {
    totalEntities: items.length,
    totalAudited: audited.length,
    globalAverage: avg(audited.map((x) => x.latestAudit.globalScore)),
    arequipaAverage: avg(
      audited.filter((x) => x.entity.cohort === 'arequipa').map((x) => x.latestAudit.globalScore),
    ),
    regionesAverage: avg(
      audited.filter((x) => x.entity.cohort === 'regiones').map((x) => x.latestAudit.globalScore),
    ),
    gobPeAverage: avg(
      audited
        .filter((x) => x.entity.hostingType === 'gob.pe')
        .map((x) => x.latestAudit.globalScore),
    ),
    propioAverage: avg(
      audited
        .filter((x) => x.entity.hostingType === 'propio')
        .map((x) => x.latestAudit.globalScore),
    ),
    effectiveGobPeAverage: avg(byEffectiveGob.map((x) => x.latestAudit.globalScore)),
    effectivePropioAverage: avg(byEffectivePropio.map((x) => x.latestAudit.globalScore)),
    effectiveGobPeCount: byEffectiveGob.length,
    effectivePropioCount: byEffectivePropio.length,
    semaphoreCounts: {
      VERDE: audited.filter((x) => x.latestAudit.semaphore === 'VERDE').length,
      AMBAR: audited.filter((x) => x.latestAudit.semaphore === 'AMBAR').length,
      ROJO: audited.filter((x) => x.latestAudit.semaphore === 'ROJO').length,
    },
  };
}
