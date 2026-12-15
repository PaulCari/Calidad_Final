import { NextResponse } from 'next/server';
import { PILOT_ENTITIES } from '@/core/entities';
import { buildDashboardSummary } from '@/core/summary';
import { QualityStore } from '@/db/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = new QualityStore();
  try {
    store.seedEntitiesIfEmpty(PILOT_ENTITIES);
    const items = store.getLatestAudits();
    const summary = buildDashboardSummary(items);
    return NextResponse.json({ summary, items });
  } finally {
    store.close();
  }
}
