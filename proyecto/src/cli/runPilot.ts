import { chromium } from 'playwright';
import { auditPublicEntity } from '../auditor/runAudit';
import { PILOT_ENTITIES } from '../core/entities';
import { QualityStore } from '../db/store';

async function main() {
  const args = process.argv.slice(2);
  const cohortFilter = args.find((a) => a.startsWith('--cohort='))?.split('=')[1];
  const limitArg = args.find((a) => a.startsWith('--limit='))?.split('=')[1];
  const limit = limitArg ? Number(limitArg) : undefined;

  const store = new QualityStore();
  store.seedEntities(PILOT_ENTITIES);

  let targets = PILOT_ENTITIES;
  if (cohortFilter === 'arequipa' || cohortFilter === 'regiones') {
    targets = targets.filter((e) => e.cohort === cohortFilter);
  }
  if (limit && Number.isFinite(limit)) {
    targets = targets.slice(0, limit);
  }

  console.log(`\n=== GovQuality-PE Piloto de Auditoría (${targets.length} entidades) ===\n`);

  const browser = await chromium.launch({ headless: true });
  try {
    for (let i = 0; i < targets.length; i += 1) {
      const entity = targets[i];
      console.log(`[${i + 1}/${targets.length}] Auditando ${entity.name} (${entity.url})...`);
      const prevProbes = store.getProbesForEntity(entity.id);
      const { audit, probe } = await auditPublicEntity(entity, prevProbes, browser);
      store.saveProbe(probe);
      store.saveAudit(audit);

      console.log(
        `   -> ${audit.semaphore} (${audit.globalScore}/100) | Alcance=${audit.reachable} | ` +
          `Acc=${audit.dimensions.interactionCapability} Perf=${audit.dimensions.performanceEfficiency} ` +
          `Rel=${audit.dimensions.reliability} Seg=${audit.dimensions.security} Comp=${audit.dimensions.compatibility}`,
      );
      if (audit.notes.length > 0) {
        console.log(`   -> Notas: ${audit.notes.join(' | ')}`);
      }
      // Pausa de cortesía de 500ms entre entidades
      await new Promise((r) => setTimeout(r, 500));
    }
  } finally {
    await browser.close();
    store.close();
  }

  console.log('\n=== Piloto completado y almacenado en data/govquality.sqlite ===\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
