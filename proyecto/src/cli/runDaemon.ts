import { chromium } from 'playwright';
import { probeEntityAvailability } from '../auditor/availability';
import { auditPublicEntity } from '../auditor/runAudit';
import { PILOT_ENTITIES } from '../core/entities';
import { QualityStore } from '../db/store';

function parseArg(prefix: string, fallback: number): number {
  const found = process.argv.slice(2).find((a) => a.startsWith(prefix));
  if (!found) return fallback;
  const val = Number(found.split('=')[1]);
  return Number.isFinite(val) && val > 0 ? val : fallback;
}

async function runAvailabilityRound(store: QualityStore, limit?: number): Promise<void> {
  const targets = limit ? PILOT_ENTITIES.slice(0, limit) : PILOT_ENTITIES;
  for (const entity of targets) {
    const probe = await probeEntityAvailability(entity);
    store.saveProbe(probe);
    console.log(
      `[PROBE] ${entity.id.padEnd(20)} | ${probe.ok ? 'OK  ' : 'FAIL'} | HTTP ${probe.statusCode ?? '-'} | ${probe.latencyMs ?? '-'} ms`,
    );
    await new Promise((r) => setTimeout(r, 200));
  }
}

async function runFullAuditRound(store: QualityStore, limit?: number): Promise<void> {
  const targets = limit ? PILOT_ENTITIES.slice(0, limit) : PILOT_ENTITIES;
  const browser = await chromium.launch({ headless: true });
  try {
    for (const entity of targets) {
      const prevProbes = store.getProbesForEntity(entity.id);
      const { audit, probe } = await auditPublicEntity(entity, prevProbes, browser, {
        useLighthouse: true,
        perfRuns: 1,
        checkDesktop: true,
      });
      store.saveProbe(probe);
      store.saveAudit(audit);
      console.log(`[AUDIT] ${entity.id.padEnd(20)} -> ${audit.semaphore} (${audit.globalScore}/100)`);
      await new Promise((r) => setTimeout(r, 500));
    }
  } finally {
    await browser.close();
  }
}

async function main() {
  const intervalSec = parseArg('--interval=', 300);
  const maxCycles = parseArg('--cycles=', 0); // 0 = continuo hasta SIGINT
  const auditEvery = parseArg('--audit-every=', 12);
  const limitVal = parseArg('--limit=', 0);
  const limit = limitVal > 0 ? limitVal : undefined;

  let stopRequested = false;
  process.on('SIGINT', () => {
    stopRequested = true;
  });
  process.on('SIGTERM', () => {
    stopRequested = true;
  });

  const store = new QualityStore();
  store.seedEntitiesIfEmpty(PILOT_ENTITIES);

  console.log(
    `\n=== Monitor Continuo GovQuality-PE (intervalo=${intervalSec}s, ciclos=${maxCycles || 'infinito'}, auditoría c/${auditEvery} ciclos) ===\n`,
  );

  let cycle = 0;
  try {
    while (!stopRequested) {
      cycle += 1;
      console.log(`\n--- Ciclo #${cycle} (${new Date().toISOString()}) ---`);
      if (cycle % auditEvery === 0) {
        await runFullAuditRound(store, limit);
      } else {
        await runAvailabilityRound(store, limit);
      }

      if (maxCycles > 0 && cycle >= maxCycles) break;
      if (stopRequested) break;

      await new Promise((r) => setTimeout(r, intervalSec * 1000));
    }
  } finally {
    store.close();
    console.log('\n=== Monitor continuo detenido ordenadamente ===\n');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
