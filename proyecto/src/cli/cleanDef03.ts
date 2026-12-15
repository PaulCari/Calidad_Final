import { QualityStore } from '../db/store';

/**
 * Elimina de la tabla `audits` y de `data/raw/` los registros contaminados por el incidente
 * DEF-03 (corte temporal de DNS local a las 08:46Z y la corrida previa a limpiar probes a las 10:38-10:39Z).
 */
function main() {
  const store = new QualityStore();
  try {
    const result = store.removeAuditsByTimestampPrefixes([
      '2026-12-15T08:46:',
      '2026-12-15T10:38:',
      '2026-12-15T10:39:',
    ]);
    console.log(
      `Saneamiento DEF-03 completado: ${result.dbDeleted} registros eliminados de SQLite y ${result.filesDeleted} JSON crudos eliminados de data/raw/.`,
    );
  } finally {
    store.close();
  }
}

main();
