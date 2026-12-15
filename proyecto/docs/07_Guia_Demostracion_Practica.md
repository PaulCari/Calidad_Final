# Ejecutar GovQuality-PE y mostrar los resultados del artículo IEEE

**Recorrido:** levantar la aplicación real → mostrar el ranking, las cohortes y el alojamiento → abrir informes → comprobar los agregados del piloto → presentar la sensibilidad y el aseguramiento propio.

El [artículo IEEE](articulo_ieee/main.pdf), en su [sección de resultados](articulo_ieee/sections/04_resultados.tex), distingue el **piloto del 15 de diciembre de 2026** (`cdp-pre-v1.1`) de las pruebas de las extensiones de **v1.1.0**. Para mostrar las cifras publicadas, levanta GovQuality-PE directamente desde `Calidad_Final/proyecto/` con `data/govquality.sqlite`. El tablero toma la última auditoría por entidad; al pulsar **Auditar**, ejecutar el piloto o lanzar el monitor se añaden observaciones nuevas. Presenta primero los resultados publicados a partir de los datos entregados.

## 1. Arrancar la aplicación

**Objetivo:** abrir el tablero y la API de la instalación real, usando la base incluida.

**Comando — terminal A, desde la raíz `Calidad_Final/`:**

```bash
cd proyecto
node --version
npm --version
test -s data/govquality.sqlite && npm ci && npm run build &&
  GOVQUALITY_DATA_DIR="$PWD/data" npm run start -- --hostname 127.0.0.1
```

Haz `npm ci` durante la preparación; si ya instalaste las dependencias del `package-lock.json`, puedes omitirlo. Usa Node.js 24.16.0 (verificado; Lighthouse requiere al menos 22.19.0) y npm. No se necesitan credenciales, archivo `.env`, servidor de base de datos ni navegadores de Playwright para **consultar** el piloto. La instalación sí necesita acceso a npm.

**Acción:** deja A abierta al aparecer `Ready`. Abre el [Tablero de Portales](http://127.0.0.1:3050/). En otra terminal, **B**, entra desde `Calidad_Final/` con `cd proyecto` y comprueba:

```bash
curl -fsS http://127.0.0.1:3050/api/health
```

**Resultado y explicación:** la API devuelve `"status":"ok"` y el tablero muestra **25/25**. Es el último tramo del flujo de **ISO/IEC 25040** descrito en la metodología: las observaciones persistidas en SQLite se exponen por API y se presentan en el tablero.

## 2. Presentar la comparación de cohortes y alojamiento

**Objetivo:** reproducir la tabla de indicadores agregados del artículo desde el tablero y confirmar las cifras sin el redondeo de la interfaz.

**Comando — terminal B, en `proyecto/`:**

```bash
curl -fsS http://127.0.0.1:3050/api/entities |
  node -e 'const {summary,items}=JSON.parse(require("node:fs").readFileSync(0,"utf8")); console.log(summary); console.table(items.filter(({entity,latestAudit})=>entity.hostingType==="propio" && latestAudit && ["gob.pe","www.gob.pe"].includes(new URL(latestAudit.finalUrl).hostname)).map(({entity,latestAudit})=>({entidad:entity.name,catalogo:entity.hostingType,hostFinal:new URL(latestAudit.finalUrl).hostname})));'
```

**Acción:** señala las tarjetas **Cobertura Piloto**, **Promedio Global**, **Semáforo de Calidad** y **Alojamiento gob.pe vs. Propio**. Cambia el filtro de cohorte a **Solo Arequipa** y después a **Solo Otras Regiones** para mostrar las 14 y 11 entidades. Usa **Todas** para regresar al ranking completo. Los filtros cambian las filas del ranking; las tarjetas siguen mostrando los indicadores del conjunto completo. Para probar la diferencia de alojamiento, busca `Áncash` y abre su informe: figura como `propio` y su URL final es `www.gob.pe`.

**Resultado esperado:**

| Indicador del artículo | Valor exacto |
| --- | ---: |
| Promedio global | **84.95/100** (el tablero muestra `85.0`) |
| Verde / Ámbar / Rojo | **14 / 11 / 0** |
| Arequipa / otros gobiernos regionales | **82.03 / 88.68** |
| `gob.pe` / propio según catálogo | **92.13 / 75.82** (brecha de **16.31**) |
| `gob.pe` / propio según URL final | **91.40 / 68.37** (18 y 7 entidades; brecha de **23.03**) |

**Explicación:** la segunda comparación usa el host resuelto tras redirecciones. Áncash, Caylloma, Yanahuara e Islay cambian de grupo. Es una diferencia observada en las 25 entidades del piloto.

## 3. Mostrar el ranking, un informe y la evidencia cruda

**Objetivo:** relacionar la tabla de 25 entidades del artículo con las observaciones que sustentan cada puntaje.

**Comando — terminal B, en `proyecto/`:**

```bash
curl -fsS http://127.0.0.1:3050/api/entities/mp-arequipa |
  node -e 'const {history:[a]}=JSON.parse(require("node:fs").readFileSync(0,"utf8")); console.log({auditId:a.auditId,executedAt:a.executedAt,globalScore:a.globalScore,performance:a.raw.performance,security:a.dimensions.security});'
```

**Acción:** en `/`, deja **Orden: Mayor a menor** y muestra a **Municipalidad Provincial de Condesuyos** al inicio. Si deseas mostrar el extremo inferior, cambia a **Menor a mayor**: empieza **Municipalidad Distrital de J. L. Bustamante y Rivero**. Busca **Municipalidad Provincial de Arequipa**, abre **Ver informe** y señala **Rendimiento Móvil**, las **5 Dimensiones ISO/IEC 25010:2023**, **Higiene de Seguridad y Compatibilidad** y **Hallazgos de Accesibilidad WCAG 2.2**. Pulsa **Ver evidencia JSON cruda** para cotejar el ID, la fecha y las métricas. Si quieres guardar evidencia, **Imprimir / PDF** abre el diálogo del navegador y **Exportar CSV** descarga las filas filtradas, con puntajes y fecha. Limpia los filtros antes de exportar las 25.

**Resultado y explicación:** Condesuyos tiene **97.00** y Bustamante y Rivero **61.32**. La MP de Arequipa tiene **63.81**, LCP de **8.872 s**, peso de **27.482 MB** y seguridad pasiva de **30/100**. El artículo redondea LCP y peso a **8.87 s** y **27.48 MB**. `button-name` y `color-contrast` son ejemplos visibles en su informe. Las cinco dimensiones proceden de **ISO/IEC 25010:2023** y las métricas se normalizan con GQM e **ISO/IEC 25023** como referencia. El CSV no incluye LCP ni peso: consúltalos en el informe o el JSON. Estos datos históricos se recogieron antes de las extensiones de v1.1.0; la etiqueta `measurementSource: lighthouse` corresponde a las pruebas posteriores.

## 4. Comprobar medianas, sondeos y brechas que el tablero no agrega

**Objetivo:** cotejar la figura de promedios por dimensión, las medianas y los 87 sondeos con el mismo SQLite que sirve la aplicación. El comando abre la base en modo de solo lectura.

**Comando — terminal B, en `proyecto/`:**

```bash
node --input-type=module <<'NODE'
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('data/govquality.sqlite', { readOnly: true });
const latest = db.prepare(`
  SELECT e.cohort, a.raw_json
  FROM entities e
  JOIN audits a ON a.audit_id = (
    SELECT audit_id FROM audits WHERE entity_id = e.id
    ORDER BY executed_at DESC LIMIT 1
  )
`).all().map(({ cohort, raw_json }) => ({ cohort, audit: JSON.parse(raw_json) }));
const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
function median(values) {
  const cents = values.map(value => Math.round(value * 100)).sort((a, b) => a - b);
  return Math.round((cents[Math.floor((cents.length - 1) / 2)] + cents[Math.floor(cents.length / 2)]) / 2) / 100;
}
console.table(['total', 'arequipa', 'regiones'].map(cohort => {
  const scores = latest.filter(row => cohort === 'total' || row.cohort === cohort).map(row => row.audit.globalScore);
  return { cohort, portales: scores.length, promedio: mean(scores).toFixed(2), mediana: median(scores).toFixed(2) };
}));
console.table(db.prepare(`
  SELECT (SELECT COUNT(*) FROM audits) AS auditorias, COUNT(*) AS sondeos,
    SUM(ok) AS exitosos, ROUND(AVG(latency_ms), 2) AS latencia_media_ms
  FROM availability_probes
`).all());
console.table(Object.keys(latest[0].audit.dimensions).map(dimension => ({
  dimension, promedio: mean(latest.map(row => row.audit.dimensions[dimension])).toFixed(2),
})));
const rules = new Map();
for (const { audit } of latest) {
  for (const rule of new Set(audit.raw.accessibility.topViolations.map(v => v.id))) {
    rules.set(rule, (rules.get(rule) ?? 0) + 1);
  }
}
console.table([...rules].sort((a, b) => b[1] - a[1]).map(([regla, portales]) => ({ regla, portales })));
const security = latest.map(row => row.audit.raw.security);
console.log({
  tlsValido: security.filter(row => row.tlsValid).length,
  sinHsts: security.filter(row => !row.hasHsts).length,
  sinCsp: security.filter(row => !row.hasCsp).length,
  sinRedireccionHttpAHttps: security.filter(row => !row.redirectsHttpToHttps).length,
});
db.close();
NODE
```

**Acción, resultado y explicación:** señala las medianas **91.29** global, **87.17** en Arequipa y **92.65** en Regiones. Hay **26 auditorías** para **25 portales** porque Cusco tiene dos en su historial. Registra **87/87 sondeos exitosos** y **620.07 ms** de latencia media. Contrasta fiabilidad (**98.26**) y compatibilidad (**96.40**) con desempeño (**85.85**), accesibilidad (**75.65**) y seguridad pasiva (**73.80**). `aria-valid-attr` y `listitem` aparecen en **17 de 25** portales cada una; **7** carecían de HSTS y **7** de CSP. Estos son recuentos del corpus auditado; el análisis automático WCAG 2.2 no equivale a verificar todos sus criterios.

## 5. Presentar la sensibilidad GQM

**Objetivo:** mostrar cómo cambia el índice con otros pesos sin volver a medir los portales.

**Comando — terminal B, en `proyecto/`:**

```bash
curl -fsS http://127.0.0.1:3050/api/sensitivity |
  node -e 'const {rows,...resumen}=JSON.parse(require("node:fs").readFileSync(0,"utf8")); console.log(resumen); console.table(rows.filter(row=>["gore-junin","mp-caraveli","md-jlbr","mp-arequipa"].includes(row.entityId)));'
```

**Acción:** abre [Calidad del Sistema Propio](http://127.0.0.1:3050/calidad-propia) y señala la tarjeta **Sensibilidad GQM**. Usa la salida de la API para mostrar los cuatro escenarios.

**Resultado y explicación:** la base lineal da **84.95**, los pesos iguales **85.99**, la prioridad de accesibilidad **83.92** y la media geométrica **83.44** (diferencia absoluta media **1.52**). En Junín el puntaje pasa de **64.90 a 58.21**: el índice geométrico penaliza más las dimensiones débiles. Tanto el panel como la API calculan desde SQLite; no hace falta ejecutar `recalc:scores` para mostrar la sensibilidad. `data/sensitivity-report.json` contiene el cálculo archivado.

## 6. Mostrar las evidencias de calidad propia y las pruebas de v1.1.0

**Objetivo:** presentar la tabla de aseguramiento del artículo y demostrar, si se pide, el funcionamiento integrado del colector actual.

**Comando — terminal B, en `proyecto/`:**

```bash
cat data/quality-snapshot.json
for n in 01 02 03; do
  grep -H -m 1 '<testsuites ' "evidencias/corrida-$n/resultados.xml"
done
```

**Acción:** en `/calidad-propia`, muestra **13/13** pruebas, **0 errores** estáticos, la matriz **R-01…R-10**, los defectos **DEF-01…DEF-04** y las **3/3 corridas E2E** publicadas (3 casos por corrida, sin fallos; **2.54 s, 2.59 s y 2.47 s**). El snapshot archivado reporta además **3** vulnerabilidades de dependencias altas o críticas. Si quieres abrir la traza archivada de filtros y exportación, en B ejecuta `npx playwright show-report evidencias/corrida-03/html-report --host 127.0.0.1 --port 9323` y abre `http://127.0.0.1:9323/`; `Ctrl+C` libera B para los siguientes comandos.

**Para mostrar la cobertura o la ejecución del colector en laboratorio**, desde B en `proyecto/`:

```bash
npx playwright install chromium firefox &&
  npm run typecheck &&
  npm run lint &&
  npm run test:coverage
```

**Resultado y explicación:** Vitest vuelve a comprobar **13 casos** entre pruebas unitarias y de integración. Las de integración usan un portal local para verificar Lighthouse móvil, Firefox, `robots.txt`, cookies y persistencia SQLite. El comando genera `coverage/coverage-summary.json`; recarga `/calidad-propia` si la cobertura figuraba como **Pendiente**. En el entorno verificado da **83.99%** de líneas globales, **77.99%** de ramas, **94.02%** de funciones y **97.44%** de líneas en `core/` (los dos últimos valores se ven en la terminal). Los navegadores de Playwright se requieren en este paso, no para presentar el piloto. Si Linux informa bibliotecas faltantes y la distribución es compatible, instala las dependencias con `npx playwright install-deps chromium firefox`.

**Cierre:** **ISO/IEC/IEEE 29119** respalda los casos, corridas y trazas de prueba; **ISO/IEC 5055** se presenta mediante las reglas estáticas del código propio; **NTP-ISO/IEC 12207** e **ISO/IEC 33002** se vinculan con la trazabilidad, las [actas de revisión](06_Validacion_y_Actas_Calidad.md) y el cierre de defectos. El tiempo de una nueva corrida puede variar. Si quieres ejecutar un E2E adicional, usa `PW_EVIDENCE_DIR=evidencias/ultima-corrida npm run test:e2e` desde B; Playwright arranca su servidor en `3051` y conserva los tres reportes históricos.

Si también quieres enseñar `POST /api/audits/run`, tras presentar todas las cifras busca `Cusco` en el tablero y pulsa **Auditar** una vez con Chromium instalado y acceso al portal. Al concluir, el informe muestra una ejecución nueva; en **Ver evidencia JSON cruda** puedes consultar `raw.performance.measurementSource` y `notes`. Esa ejecución se añade a la base activa y puede cambiar los indicadores en pantalla. Cuando termines, detén el servidor principal con `Ctrl+C` en A.
