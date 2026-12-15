import fs from 'node:fs';
import path from 'node:path';
import { computeSensitivityAnalysis } from '../core/scoring';
import { QualityStore, resolveDataDir } from '../db/store';

function main() {
  const store = new QualityStore();
  try {
    const latest = store.getLatestAudits();
    const audited = latest
      .filter((x) => x.latestAudit !== null)
      .map((x) => ({ entityId: x.entity.id, audit: x.latestAudit! }));

    const sensitivity = computeSensitivityAnalysis(audited);
    const outPath = path.join(resolveDataDir(), 'sensitivity-report.json');
    fs.writeFileSync(
      outPath,
      JSON.stringify({ generatedAt: new Date().toISOString(), ...sensitivity }, null, 2),
      'utf-8',
    );

    console.log(`\n=== Análisis de Sensibilidad GQM (${sensitivity.entitiesCount} entidades) ===`);
    console.log(`Promedio Base (25/20/20/20/15):      ${sensitivity.baselineAvg}`);
    console.log(`Promedio Pesos Iguales (20x5):       ${sensitivity.equalWeightsAvg} (|Δ|=${sensitivity.meanAbsDeltaEqual})`);
    console.log(`Promedio Prioridad Acc. (35/20/...): ${sensitivity.accessibilityPriorityAvg}`);
    console.log(`Promedio Geométrico Ponderado:       ${sensitivity.geometricMeanAvg} (|Δ|=${sensitivity.meanAbsDeltaGeometric})`);
    console.log(`Guardado en: ${outPath}\n`);
  } finally {
    store.close();
  }
}

main();
