import { NextResponse } from 'next/server';
import { PILOT_ENTITIES } from '@/core/entities';
import { AuditResult, PublicEntity } from '@/core/types';
import { QualityStore } from '@/db/store';

export const dynamic = 'force-dynamic';

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100;
}

export async function GET() {
  const store = new QualityStore();
  try {
    store.seedEntities(PILOT_ENTITIES);
    const items = store.getLatestAudits();

    const audited = items.filter(
      (x): x is { entity: PublicEntity; latestAudit: AuditResult } => x.latestAudit !== null,
    );

    const arequipaScores = audited
      .filter((x) => x.entity.cohort === 'arequipa')
      .map((x) => x.latestAudit.globalScore);
    const regionesScores = audited
      .filter((x) => x.entity.cohort === 'regiones')
      .map((x) => x.latestAudit.globalScore);
    const gobPeScores = audited
      .filter((x) => x.entity.hostingType === 'gob.pe')
      .map((x) => x.latestAudit.globalScore);
    const propioScores = audited
      .filter((x) => x.entity.hostingType === 'propio')
      .map((x) => x.latestAudit.globalScore);

    const summary = {
      totalEntities: items.length,
      totalAudited: audited.length,
      globalAverage: avg(audited.map((x) => x.latestAudit.globalScore)),
      arequipaAverage: avg(arequipaScores),
      regionesAverage: avg(regionesScores),
      gobPeAverage: avg(gobPeScores),
      propioAverage: avg(propioScores),
      semaphoreCounts: {
        VERDE: audited.filter((x) => x.latestAudit.semaphore === 'VERDE').length,
        AMBAR: audited.filter((x) => x.latestAudit.semaphore === 'AMBAR').length,
        ROJO: audited.filter((x) => x.latestAudit.semaphore === 'ROJO').length,
      },
    };

    return NextResponse.json({ summary, items });
  } finally {
    store.close();
  }
}
