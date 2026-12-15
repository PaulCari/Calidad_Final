import { NextResponse } from 'next/server';
import { auditPublicEntity } from '@/auditor/runAudit';
import { PILOT_ENTITIES } from '@/core/entities';
import { buildDashboardSummary } from '@/core/summary';
import { QualityStore } from '@/db/store';

export const dynamic = 'force-dynamic';

let auditInProgress = false;

export async function POST(req: Request) {
  if (auditInProgress) {
    return NextResponse.json(
      { error: 'Ya existe una auditoría en ejecución; por cortesía ética solo se ejecuta una a la vez.' },
      { status: 409 },
    );
  }

  let body: { entityId?: string; useLighthouse?: boolean; checkMultiEngine?: boolean } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Cuerpo JSON inválido' }, { status: 400 });
  }

  if (!body.entityId) {
    return NextResponse.json({ error: 'entityId es requerido' }, { status: 400 });
  }

  const store = new QualityStore();
  auditInProgress = true;
  try {
    store.seedEntitiesIfEmpty(PILOT_ENTITIES);
    const entity = store.getEntities().find((e) => e.id === body.entityId);
    if (!entity) {
      return NextResponse.json({ error: 'Entidad no encontrada' }, { status: 404 });
    }

    const prevProbes = store.getProbesForEntity(entity.id);
    const { audit, probe } = await auditPublicEntity(entity, prevProbes, undefined, {
      useLighthouse: body.useLighthouse ?? true,
      perfRuns: 1,
      checkDesktop: true,
      checkMultiEngine: body.checkMultiEngine ?? false,
    });
    store.saveProbe(probe);
    store.saveAudit(audit);

    const summary = buildDashboardSummary(store.getLatestAudits());
    return NextResponse.json({ entity, audit, probe, summary });
  } finally {
    auditInProgress = false;
    store.close();
  }
}
