import { NextResponse } from 'next/server';
import { PILOT_ENTITIES } from '@/core/entities';
import { computeSensitivityAnalysis } from '@/core/scoring';
import { QualityStore } from '@/db/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = new QualityStore();
  try {
    store.seedEntitiesIfEmpty(PILOT_ENTITIES);
    const latest = store.getLatestAudits();
    const audited = latest
      .filter((x) => x.latestAudit !== null)
      .map((x) => ({ entityId: x.entity.id, audit: x.latestAudit! }));
    const sensitivity = computeSensitivityAnalysis(audited);
    return NextResponse.json(sensitivity);
  } finally {
    store.close();
  }
}
