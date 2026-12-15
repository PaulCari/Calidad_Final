import { NextResponse } from 'next/server';
import { PILOT_ENTITIES } from '@/core/entities';
import { QualityStore } from '@/db/store';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const store = new QualityStore();
  try {
    store.seedEntitiesIfEmpty(PILOT_ENTITIES);
    const entity = store.getEntities().find((e) => e.id === id);
    if (!entity) {
      return NextResponse.json({ error: 'Entidad no encontrada' }, { status: 404 });
    }
    const history = store.getAuditHistoryForEntity(id);
    const probes = store.getProbesForEntity(id);
    return NextResponse.json({ entity, history, probes });
  } finally {
    store.close();
  }
}
