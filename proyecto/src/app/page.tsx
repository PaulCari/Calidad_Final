import DashboardClient from '@/components/DashboardClient';
import { PILOT_ENTITIES } from '@/core/entities';
import { buildDashboardSummary } from '@/core/summary';
import { QualityStore } from '@/db/store';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const store = new QualityStore();
  try {
    store.seedEntitiesIfEmpty(PILOT_ENTITIES);
    const items = store.getLatestAudits();
    const summary = buildDashboardSummary(items);
    return <DashboardClient initialSummary={summary} initialItems={items} />;
  } finally {
    store.close();
  }
}
