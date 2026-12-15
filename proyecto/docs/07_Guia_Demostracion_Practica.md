# Guía operativa para la demostración de GovQuality-PE

**Secuencia:** preparar una copia de exposición → levantar Next.js → mostrar el piloto y exportar un informe → recalcular la sensibilidad → auditar un portal en vivo → generar y presentar las evidencias de calidad del sistema.

La demostración arranca con la **línea base del 15 de diciembre de 2026**, incluida en el repositorio: 25 portales auditados y 26 registros de auditoría. Muéstrala antes de lanzar una auditoría nueva, porque el tablero resume la última auditoría de cada entidad. Puedes ensayar todos los pasos; en la exposición conviene llevar la instalación y la compilación listas.

## 1. Preparar el entorno y los datos

**Objetivo:** ejecutar la versión entregada con sus datos reales y generar las evidencias de la exposición en una copia independiente.

**Requisitos:** Linux con Bash, Git, `tar`, `curl`, Node.js y npm; un navegador para ver el tablero y guardar PDF. Usa **Node.js 24.16.0** (versión verificada) o una versión compatible con el *lockfile*: Lighthouse 13.8.0 requiere **Node.js ≥ 22.19.0**. Se requiere acceso a npm y a las descargas de Playwright durante la preparación, y salida a los portales peruanos para la auditoría en vivo. Reserva el puerto `3050` para el tablero, `3051` para Playwright y `9323` para el reporte HTML.

**Comando — terminal A, desde la raíz del repositorio `Calidad_Final/`:**

```bash
bash
```

Dentro de Bash, en la misma terminal:

```bash
set -o pipefail
node --version
npm --version
node -e 'const {DatabaseSync}=require("node:sqlite"); new DatabaseSync(":memory:").close(); console.log("SQLite OK")'
git log -1 --oneline
```

Con `SQLite OK` confirmado, ejecuta:

```bash
DEMO_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/govquality-demo.XXXXXX")" &&
git archive HEAD proyecto | tar -x -C "$DEMO_ROOT" &&
cd "$DEMO_ROOT/proyecto" &&
mv evidencias evidencias-linea-base &&
mkdir -p evidencias/demo &&
export DEMO_PROJECT="$PWD" &&
export GOVQUALITY_DATA_DIR="$DEMO_PROJECT/data" &&
printf 'Copia estas dos líneas en la terminal B:\nexport DEMO_PROJECT=%q\nexport GOVQUALITY_DATA_DIR="$DEMO_PROJECT/data"\n' "$DEMO_PROJECT" &&
npm ci &&
npx playwright install chromium firefox webkit
```

**Acción:** conserva la línea `export DEMO_PROJECT=…` que imprime el comando. En una **terminal B independiente**, entra a Bash (`bash`), pega las dos líneas impresas y ejecuta `cd "$DEMO_PROJECT"`. Usa A para servir la aplicación y B para el resto de los comandos.

**Resultado esperado:** dependencias del `package-lock.json` instaladas y copia con `data/govquality.sqlite`, `data/raw/` y `evidencias-linea-base/`. Si Playwright informa bibliotecas faltantes para Chromium o Firefox, en una distribución Debian/Ubuntu compatible ejecuta desde `$DEMO_PROJECT` `npx playwright install-deps chromium firefox` (puede pedir permisos de administrador) y repite la instalación de navegadores. Chromium es necesario para el flujo principal; Firefox se usa en la prueba de integración y el chequeo WebKit admite degradación si faltan bibliotecas del host.

**Explicación:** el sistema actual consta de Next.js (UI y API REST), recolectores invocados por la API o por CLI y SQLite embebido (`node:sqlite`), con respaldo JSON. Se usa el contenido versionado de `HEAD` como línea base de configuración (NTP-ISO/IEC 12207:2016). No se necesitan credenciales, claves API, `.env`, Docker, PostgreSQL, Redis ni un *worker* separado para abrir el tablero. `GOVQUALITY_DATA_DIR` apunta a la misma copia para Next.js y las CLI; `PW_EVIDENCE_DIR` se asigna por cada corrida E2E.

## 2. Compilar y levantar el tablero

**Objetivo:** arrancar el producto en modo producción y comprobar que la aplicación responde.

**Comando — terminal A, desde `$DEMO_PROJECT`:**

```bash
cd "$DEMO_PROJECT"
npm run build && npm run start -- --hostname 127.0.0.1
```

Cuando aparezca `Ready`, comprueba la API en **B**, desde `$DEMO_PROJECT`:

```bash
cd "$DEMO_PROJECT"
curl -fsS http://127.0.0.1:3050/api/health
```

**Acción:** deja A ejecutándose. Abre [Tablero de Portales](http://127.0.0.1:3050/).

**Resultado esperado:** la API devuelve `status: "ok"`, `service: "govquality-pe"` y una marca de tiempo. En el tablero se ve `25 / 25`, promedio `85.0 / 100` redondeado desde `84.95`, y **14 verdes, 11 ámbar y 0 rojos**. Si el puerto `3050` está ocupado, detén la instancia anterior de GovQuality-PE antes de arrancar esta copia.

**Explicación:** `/api/health` verifica que Next.js responde; los indicadores del tablero verifican además que la aplicación lee la línea base SQLite. ISO/IEC 25040 da la estructura de evaluación: establecer requisitos, especificar, diseñar, ejecutar y concluir. El tablero presenta el resultado de esa última actividad.

## 3. Mostrar el ranking, el informe y las exportaciones

**Objetivo:** demostrar que una persona puede pasar del ranking general a un hallazgo verificable y guardar los resultados.

**Comando — terminal B, desde `$DEMO_PROJECT`:**

```bash
cd "$DEMO_PROJECT"
curl -fsS http://127.0.0.1:3050/api/entities/mp-arequipa |
  node -e 'const {entity,history,probes}=JSON.parse(require("node:fs").readFileSync(0,"utf8")); const {auditId,executedAt,globalScore}=history[0]; console.log({id:entity.id,auditId,executedAt,globalScore,sondeos:probes.length});'
printf 'Carpeta para guardar el CSV y el PDF: %s\n' "$DEMO_PROJECT/evidencias/demo"
```

**Acción:**

1. En `/`, señala **Cobertura Piloto**, **Semáforo de Calidad** y **Alojamiento gob.pe vs. Propio**. En la última tarjeta, contrasta el alojamiento catalogado con el dominio efectivo según la URL final.
2. Selecciona **Solo Arequipa**, pulsa **Orden: Mayor a menor** para pasar a **Menor a mayor** y pulsa **Exportar CSV**. Guarda `govquality-pe-resultados.csv` en la carpeta impresa. Si el navegador descarga automáticamente, muévelo desde **Descargas** a esa carpeta.
3. En la fila **Municipalidad Provincial de Arequipa**, pulsa **Ver informe**. Muestra fecha UTC, índice y cinco dimensiones; señala `button-name` o `color-contrast` en **Hallazgos de Accesibilidad WCAG 2.2**. Muestra también **Rendimiento Móvil**, **Higiene de Seguridad y Compatibilidad** y **Tendencia Temporal y Sondeos Continuos**.
4. Pulsa **Ver evidencia JSON cruda** y compara `auditId`, `executedAt` y `globalScore` con la terminal. Pulsa **Imprimir / PDF**, elige **Guardar como PDF** en el navegador y guarda `informe-mp-arequipa.pdf` en `evidencias/demo/`. Cierra el informe.

**Resultado esperado:** aparecen **14 filas** tras filtrar, con **Municipalidad Distrital de J. L. Bustamante y Rivero** primero (`61.3`, ámbar). El CSV contiene las 14 filas en ese orden más la cabecera, con ID, puntajes, semáforo y fecha. El informe provincial muestra `63.8 / 100` en pantalla (`63.81` en JSON), fecha `2026-12-15 08:15:15 UTC`, tres sondeos en la línea base y los hallazgos de accesibilidad. La vista de impresión presenta el informe de la entidad.

**Explicación:** ISO/IEC 25010:2023 aporta las **cinco características observables usadas de un total de nueve**: capacidad de interacción (25 %, centrada en accesibilidad), eficiencia de desempeño (20 %), fiabilidad (20 %), seguridad pasiva (20 %) y compatibilidad (15 %). En el enfoque GQM del proyecto, con ISO/IEC 25023 como referencia de medición, LCP/TTFB/CLS/peso, proporción de sondeos HTTP exitosos y latencia, controles HTTPS/TLS y cabeceras, y pruebas de renderizado se traducen a dimensiones de 0–100. `axe-core` aporta hallazgos automáticos WCAG 2.2 A/AA; la conformidad completa requiere revisión manual, por ejemplo del orden de foco. Los indicadores de higiene externa tampoco constituyen una evaluación de un SGSI (ISO/IEC 27001).

## 4. Recalcular y explicar la sensibilidad GQM

**Objetivo:** comprobar cómo cambia el índice al aplicar otros pesos o una agregación geométrica sobre las mismas auditorías.

**Comando — terminal B, desde `$DEMO_PROJECT`, antes de la auditoría en vivo:**

```bash
cd "$DEMO_PROJECT"
npm run recalc:scores &&
curl -fsS http://127.0.0.1:3050/api/sensitivity |
  node -e 'const {rows,...resumen}=JSON.parse(require("node:fs").readFileSync(0,"utf8")); console.log(resumen); console.log(rows.find(fila=>fila.entityId==="md-jlbr"));'
```

**Acción:** señala en la salida los cuatro promedios y compara el caso `md-jlbr`. Usa `data/sensitivity-report.json` como evidencia fechada.

**Resultado esperado:** 25 entidades; promedio **84.95** con los pesos base, **85.99** con pesos iguales, **83.92** al dar prioridad a accesibilidad y **83.44** con la media geométrica. El cambio absoluto medio entre base y geométrico es **1.52** puntos. Para `md-jlbr` se observa `61.32` frente a `55.19`.

**Explicación:** el recálculo usa las dimensiones ya guardadas en SQLite; genera un JSON comparativo y conserva los puntajes del ranking. ISO/IEC 25023 orienta la definición de las medidas; los pesos, umbrales y topes son decisiones del modelo del proyecto. La media geométrica reduce la compensación de una dimensión débil por otras altas. El modelo aplica **T-01**, que limita Seguridad a 25 ante ausencia de HTTPS, TLS inválido o protocolo legado detectado, y **T-02**, que lleva a 0 el índice de una auditoría marcada como no alcanzable.

## 5. Ejecutar y comprobar una auditoría en vivo

**Objetivo:** mostrar la cadena completa `botón → API → mediciones → SQLite y respaldo JSON → tablero`, con un portal del catálogo.

**Comando — terminal B, desde `$DEMO_PROJECT`:** ejecuta este bloque una vez antes y otra después de pulsar **Auditar** para comparar la evidencia.

```bash
cd "$DEMO_PROJECT"
curl -fsS http://127.0.0.1:3050/api/entities/gore-cusco |
  node -e '
    const fs = require("node:fs");
    const {history, probes} = JSON.parse(fs.readFileSync(0, "utf8"));
    const {auditId, executedAt, globalScore, reachable, raw, notes} = history[0];
    const archivo = `data/raw/gore-cusco_${executedAt.replace(/[:.]/g, "-")}.json`;
    const respaldoCoincide = fs.existsSync(archivo) && JSON.parse(fs.readFileSync(archivo, "utf8")).auditId === auditId;
    console.log({auditId, executedAt, globalScore, reachable, fuente: raw.performance.measurementSource, auditorias: history.length, sondeos: probes.length, archivo, respaldoCoincide, notes});
  '
```

**Acción:** vuelve a `/`, selecciona **Solo Otras Regiones**, escribe `Cusco` en el buscador y abre **Ver informe** en la fila **Gobierno Regional de Cusco**. Observa el historial, cierra el informe y pulsa **Auditar** una sola vez. Al finalizar, vuelve a abrir el informe y repite el comando de B. Compara la fecha y el ID nuevos con los anteriores.

**Resultado esperado:** antes de ejecutar hay **2 auditorías y 5 sondeos** de Cusco. La UI muestra `Auditando...` y luego `Auditoría completada…`; en una corrida guardada el historial pasa a **3 auditorías y 6 sondeos**, aparece el nuevo JSON y `respaldoCoincide` es `true`. El puntaje y el semáforo dependen de la medición. La fuente puede ser `lighthouse` o `playwright-cdp` cuando se usan las métricas de respaldo; una auditoría no alcanzable puede tener métricas vacías y notas sobre la causa. Si la red de la sala impide completar la operación, muestra el historial guardado y usa la integración local del paso 6 como evidencia del recolector.

**Explicación:** el botón llama a `POST /api/audits/run` para una entidad del catálogo. Ejecuta sondeo HTTP, navega con Chromium en móvil y escritorio, recoge métricas externas, calcula el índice y guarda los artefactos. Eso hace visible la ejecución y conclusión de ISO/IEC 25040 y deja evidencia con fecha e ID. La serie refleja el porcentaje de sondeos exitosos de esta muestra, no un SLA anual.

## 6. Generar cobertura y evidencia de calidad estructural

**Objetivo:** verificar el motor del sistema propio con datos controlados y registrar los resultados de análisis estático.

**Comando — terminal B, desde `$DEMO_PROJECT`, con el tablero aún activo en A:**

```bash
cd "$DEMO_PROJECT"
npm run test:coverage &&
npm run quality:snapshot &&
cat data/quality-snapshot.json
```

**Acción:** señala la prueba de integración que abre un portal HTML de prueba en localhost, detecta problemas WCAG/viewport, toma medidas Lighthouse y comprueba persistencia. En el JSON final, muestra `typecheckOk`, `eslintOk` y `unitTestsPassed`. Si un indicador está en `false`, ejecuta `npm run typecheck` o `npm run lint` desde B para ver los errores concretos.

**Resultado esperado:** **13/13** pruebas aprobadas; referencia verificada de **83.99 %** de líneas globales, **77.99 %** de ramas y **97.44 %** de líneas en `core/` dentro del alcance configurado de cobertura. Se generan `coverage/coverage-summary.json` y `data/quality-snapshot.json` con `typecheckOk: true` y `eslintOk: true`. El conteo de dependencias altas/críticas proviene de `npm audit`; puede variar según el registro consultado y aparecer como `null` si el resultado no está disponible.

**Explicación:** ISO/IEC/IEEE 29119 orienta el diseño de pruebas con casos y resultados esperados, incluida la distinción entre unitarias e integración. TypeScript estricto y las reglas de ESLint (complejidad ≤15, profundidad ≤4 y ≤140 líneas por función según la regla) son la evidencia de las medidas estructurales adoptadas con referencia a ISO/IEC 5055:2021. El snapshot ya ejecuta `typecheck`, `lint`, Vitest y `npm audit`; la ejecución con cobertura es la que genera el archivo de cobertura. El conteo de dependencias es una medida aparte del análisis estructural del código propio.

## 7. Ejecutar tres corridas E2E y presentar la trazabilidad

**Objetivo:** demostrar repetibilidad del tablero y cerrar la cadena de evidencia desde el requisito hasta la decisión documentada.

**Comando — terminal B, desde `$DEMO_PROJECT`, después de compilar en el paso 2:**

```bash
cd "$DEMO_PROJECT"
PW_EVIDENCE_DIR=evidencias/corrida-01 npm run test:e2e &&
PW_EVIDENCE_DIR=evidencias/corrida-02 npm run test:e2e &&
PW_EVIDENCE_DIR=evidencias/corrida-03 npm run test:e2e

for n in 01 02 03; do
  grep -H -m 1 '<testsuites ' "evidencias/corrida-$n/resultados.xml"
done
```

**Acción:** espera a que termine cada corrida. Playwright arranca y apaga su propio Next.js en `3051` y crea automáticamente la base de prueba `tests/e2e/.e2e-data/`, con 25 entidades de catálogo y tres auditorías de prueba. No arranques manualmente un servidor en `3051` ni ejecutes las tres corridas en paralelo. Después abre [Calidad del Sistema Propio](http://127.0.0.1:3050/calidad-propia) o recarga la página.

**Resultado esperado:** `3 passed` en cada ejecución. Cada `evidencias/corrida-0N/` contiene `resultados.xml`, `html-report/` y `test-results/` con las trazas. El panel lee los JUnit de esas tres rutas y muestra **3 / 3 corridas**, la cobertura del paso 6, la sensibilidad recalculada en vivo desde SQLite, `R-01..R-10` y `DEF-01..DEF-04`. Si se acaba el tiempo de exposición, puedes abrir los reportes ya entregados bajo `evidencias-linea-base/` y presentarlos como corridas históricas.

**Explicación:** muestra **R-08 → TC-08 → resultado de las corridas → decisión registrada** y enlázalo con **DEF-04** y el CSV/PDF del paso 3. TC-08 comprueba fecha, orden de los hallazgos, presencia del botón de impresión y descarga CSV; guardar el PDF se muestra en la prueba manual. La decisión de aceptación es parte de la matriz del proyecto. Los resultados JUnit y las trazas son evidencia reproducible bajo ISO/IEC/IEEE 29119; documentar resultados e inspecciones respalda la evaluación de procesos con referencia a ISO/IEC 33002:2015 y la verificación del ciclo de vida según NTP-ISO/IEC 12207:2016.

### Cierre: mostrar el reporte HTML y conservar los artefactos

**Objetivo:** respaldar lo que muestra el panel con una evidencia navegable.

**Comando — terminal B, desde `$DEMO_PROJECT`:**

```bash
cd "$DEMO_PROJECT"
npx playwright show-report evidencias/corrida-03/html-report --host 127.0.0.1 --port 9323
```

**Acción:** abre [el reporte Playwright](http://127.0.0.1:9323/), selecciona **TC-08** y abre su traza para señalar la secuencia de pasos y la descarga. Si presentas la línea base, usa `evidencias-linea-base/corrida-03/html-report` en el mismo comando. Para cerrar, pulsa `Ctrl+C` primero en B (reporte) y luego en A (tablero). Guarda la carpeta `evidencias/` de la copia y, para conservar la ejecución completa, también `coverage/` y `data/`.

**Resultado esperado:** tres casos aprobados en el reporte HTML, pasos navegables de la traza y los archivos CSV/PDF en `evidencias/demo/`. El JSON de sensibilidad del paso 4 corresponde a la línea base previa a la auditoría en vivo; el panel muestra los datos actuales. Si necesitas entregar el JSON de sensibilidad posterior a la auditoría, vuelve a ejecutar `npm run recalc:scores` desde `$DEMO_PROJECT` antes de copiar los artefactos.

**Explicación:** cierra mostrando el contraste entre la evidencia de evaluación de **portales** (informe de una entidad, métricas y sensibilidad) y la evidencia de **verificación de GovQuality-PE** (casos, cobertura, análisis estático y defectos). Presenta la aplicación de las normas dentro del alcance académico. Si preguntan por validación externa con usuarios, el [acta y protocolo](06_Validacion_y_Actas_Calidad.md#3-protocolo-e-instrumento-de-validación-con-usuarios-y-especialistas-ntp-isoiec-12207-validation) documentan que su aplicación externa está pendiente.

## Flujos adicionales, solo si se solicitan

| Flujo y objetivo | Comando exacto (terminal B, desde `$DEMO_PROJECT`) | Acción, resultado y explicación |
| --- | --- | --- |
| **Monitor:** mostrar que la disponibilidad se mide periódicamente. | `cd "$DEMO_PROJECT" && npm run monitor:daemon -- --limit=1 --cycles=2 --interval=5 --audit-every=12` | Espera dos líneas `[PROBE]` y la salida ordenada. En el tablero, busca **Gobierno Regional de Arequipa**, cierra y reabre **Ver informe** para consultar la tendencia. El ejemplo registra dos sondeos de la primera entidad sin lanzar una auditoría completa. En la configuración por defecto hay un ciclo cada 300 s de espera y auditoría completa cada 12 ciclos. Demuestra fiabilidad (ISO/IEC 25010:2023). |
| **Piloto desde cero:** repetir la recolección de las 25 entidades fuera de la exposición. | `cd "$DEMO_PROJECT" && (export GOVQUALITY_DATA_DIR="$DEMO_PROJECT/data-piloto-nuevo"; npm run probe:availability && npm run audit:pilot && npm run recalc:scores)` | Espera el sondeo, la auditoría secuencial y el cálculo final. Revisa `data-piloto-nuevo/govquality.sqlite`, `data-piloto-nuevo/raw/` y `data-piloto-nuevo/sensitivity-report.json`. `[FAIL]` informa del resultado de un sondeo y puede señalar una incidencia de red o del portal. Este flujo reproduce la ejecución y conclusión de ISO/IEC 25040 con mediciones nuevas. |

Ejecuta estos flujos de red por separado de la auditoría en vivo. La limpieza histórica `clean:def03` ya se aplicó a la línea base. Si sale el tema, muestra el cierre de `DEF-03` en el panel y en el [Plan de Pruebas](03_Plan_Pruebas_y_Aseguramiento_C3.md#4-registro-de-defectos-y-ciclo-de-mejora-verificable).
