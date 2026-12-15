import { probeEntityAvailability } from '../auditor/availability';
import { PILOT_ENTITIES } from '../core/entities';
import { QualityStore } from '../db/store';

async function main() {
  const store = new QualityStore();
  store.seedEntities(PILOT_ENTITIES);

  console.log(`\n=== Sondeo de Disponibilidad (${PILOT_ENTITIES.length} portales) ===\n`);
  for (const entity of PILOT_ENTITIES) {
    const probe = await probeEntityAvailability(entity);
    store.saveProbe(probe);
    console.log(
      `${probe.ok ? '[OK]  ' : '[FAIL]'} ${entity.id.padEnd(22)} | HTTP ${String(probe.statusCode ?? '-').padEnd(3)} | ${probe.latencyMs ?? '-'} ms ${probe.errorMessage ? `| ${probe.errorMessage}` : ''}`,
    );
  }
  store.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
