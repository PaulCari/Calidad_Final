import { chromium } from 'playwright';
import { auditPublicEntity } from '../auditor/runAudit';
import { PILOT_ENTITIES } from '../core/entities';
import { PublicEntity } from '../core/types';
import { QualityStore } from '../db/store';

function getArgVal(args: string[], prefix: string): string | undefined {
  return args.find((a) => a.startsWith(prefix))?.split('=')[1];
}

function selectTargets(args: string[]): PublicEntity[] {
  const cohortFilter = getArgVal(args, '--cohort=');
  const entityFilter = getArgVal(args, '--entity=');
  const limitArg = getArgVal(args, '--limit=');
  const limit = limitArg ? Number(limitArg) : undefined;

  let targets = PILOT_ENTITIES;
  if (entityFilter) {
    targets = targets.filter((e) => e.id === entityFilter);
  } else if (cohortFilter === 'arequipa' || cohortFilter === 'regiones') {
    targets = targets.filter((e) => e.cohort === cohortFilter);
  }
  if (limit && Number.isFinite(limit)) {
    targets = targets.slice(0, limit);
  }
  return targets;
}

async function main() {
  const args = process.argv.slice(2);
  const perfRunsArg = getArgVal(args, '--perf-runs=');
  const perfRuns = perfRunsArg && Number.isFinite(Number(perfRunsArg)) ? Number(perfRunsArg) : 1;
  const noLighthouse = args.includes('--no-lighthouse');
  const multiEngine = args.includes('--multi-engine');
  const includeSecondaryPage = args.includes('--secondary-page');
  const targets = selectTargets(args);

  const store = new QualityStore();
  store.seedEntities(PILOT_ENTITIES);

  console.log(`\n=== GovQuality-PE Piloto de Auditoría (${targets.length} entidades) ===\n`);

  const browser = await chromium.launch({ headless: true });
  try {
    for (let i = 0; i < targets.length; i += 1) {
      const entity = targets[i];
      console.log(`[${i + 1}/${targets.length}] Auditando ${entity.name} (${entity.url})...`);
      const prevProbes = store.getProbesForEntity(entity.id);
      const { audit, probe } = await auditPublicEntity(entity, prevProbes, browser, {
        useLighthouse: !noLighthouse,
        perfRuns,
        checkMultiEngine: multiEngine,
        checkDesktop: true,
        includeSecondaryPage,
      });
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
      if (i + 1 < targets.length) {
        await new Promise((r) => setTimeout(r, 500));
      }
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
