# 03. Plan de Pruebas, Aseguramiento y Mejora Continua (Criterio C3)

**Proyecto:** `GovQuality-PE`  
**Estándares aplicados:**
* **ISO/IEC/IEEE 29119 (Partes 1–4):** Procesos, documentación y técnicas de prueba de software.
* **ISO/IEC 5055:2021:** Medición automatizada de calidad estructural del código fuente propio.
* **ISO/IEC 33002:2015:** Evidencia objetiva, trazable y repetible de evaluaciones.

---

## 1. Estrategia y Niveles de Prueba (ISO/IEC/IEEE 29119)

| Nivel / Tipo | Qué verifica | Herramienta | Criterio de aceptación |
| :--- | :--- | :--- | :--- |
| **Pruebas Unitarias** | Normalización GQM, cálculo de índices, media geométrica/sensibilidad, reglas de tope (T-01/T-02), parser de cabeceras HTTP, `Set-Cookie` y `robots.txt`. | **Vitest** | 100% de casos aprobados; cobertura ≥ 80% global (y ≥ 95% en `core/`). |
| **Pruebas de Integración** | Recolector Playwright + `axe-core` + Lighthouse CDP sobre fixture HTML controlado; persistencia SQLite. | **Vitest + HTTP** | Persistencia íntegra, medición real de métricas y respeto estricto de `robots.txt`. |
| **Pruebas E2E Automatizadas** | Flujo completo del Dashboard Next.js (ranking, filtros Arequipa/Regiones, reporte con fecha/WCAG/CSV/impresión y `/calidad-propia`). | **Playwright Test** | **3 pasadas consecutivas sin fallos ni reintentos (`retries: 0`)**, siguiendo el criterio del curso. |
| **Análisis Estático (ISO 5055)** | Complejidad ciclomática (`<= 15`), profundidad (`<= 4`), líneas/función (`<= 140`), tipado estricto y ausencia de `eval`. | **TypeScript `--strict` + ESLint** | 0 errores de compilación; 0 errores y 0 advertencias de linter. |
| **Validación Manual y Pares** | Contraste de hallazgos automáticos (`axe-core`) vs checklist WCAG 2.2 manual, actas Fagan sobre defectos reales (`DEF-01..04`) y protocolo de validación ciudadana/OTI. | **Actas Fagan / Checklist** | Documentado en `docs/06_Validacion_y_Actas_Calidad.md` sin inventar entrevistas no ejecutadas. |

---

## 2. Catálogo de Casos de Prueba (Trazabilidad con Matriz de Requisitos)

| ID Caso | Requisito | Descripción y Oráculo Esperado | Tipo | Estado / Corrida 1–3 |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | R-01 | Ejecutar `axe-core` sobre página HTML de prueba con errores conocidos (imagen sin `alt`, bajo contraste, sin `lang`). **Oráculo:** detecta las violaciones esperadas y devuelve $S_{\text{acc}} < 100$. | Integración | Aprobado (Vitest) |
| **TC-02** | R-02 | Probar función `normalizeMetric()` y `computeGlobalIndex()` con valores extremos ($x=0$, $x=B$, $x=M$, $x>M$, TLS inválido, portal caído). **Oráculo:** cumple límites $[0,100]$, aplica T-01 (≤ 25 en Security) y T-02 (global = 0). | Unitaria | Aprobado (Vitest, 5 tests) |
| **TC-03** | R-03 | Evaluar cabeceras simuladas con y sin `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options` y contenido mixto. **Oráculo:** puntuación exacta según tabla GQM. | Unitaria | Aprobado (Vitest, 1 test) |
| **TC-04** | R-04 | Abrir página de prueba en viewport móvil (`390x844`) con elemento que excede ancho (`overflow-x`). **Oráculo:** detecta desbordamiento horizontal y falta de `viewport`. | Integración | Aprobado (Vitest) |
| **TC-05** | R-05 | Ejecutar sondeo HTTP de disponibilidad contra endpoint válido (200) y endpoint con error/timeout (500/timeout). **Oráculo:** registra estado, latencia y cabecera `User-Agent` identificable del proyecto. | Integración | Aprobado (Vitest) |
| **TC-06** | R-06 | Guardar una auditoría completa en base de datos y consultarla desde API `/api/entities`. **Oráculo:** el JSON crudo y los subíndices recuperados coinciden exactamente con los guardados. | Integración | Aprobado (Vitest) |
| **TC-07** | R-07 | Navegar al Dashboard (`/`), filtrar por región `"Arequipa"`, ordenar por puntaje y abrir detalle de entidad. **Oráculo:** tabla visible, filtro reduce filas correctamente, detalle carga `/api/entities/[id]` con 5 dimensiones ISO 25010:2023 y botón `Auditar` en vivo. | E2E Playwright | Aprobado (3/3 corridas) |
| **TC-08** | R-08 | Abrir reporte modal de una entidad auditada y validar exportación. **Oráculo:** muestra fecha de auditoría (`modal-executed-at`), semáforo, violaciones WCAG ordenadas por impacto crítico/serio con `helpUrl`, botón de impresión y descarga CSV válida. | E2E Playwright | Aprobado (3/3 corridas) |
| **TC-09** | R-09 | Navegar a `/calidad-propia` y ejecutar `tsc --noEmit` + `eslint` ISO 5055. **Oráculo:** tablero vivo muestra trazabilidad `R-01..R-10`, corridas E2E, cobertura, análisis de sensibilidad y `DEF-01..DEF-04`; `tsc` y `eslint` retornan código 0. | E2E + Estática | Aprobado (3/3 corridas, 0 errores) |
| **TC-10** | R-10 | Ejecutar instalación y arranque limpio según `README.md` (`test:coverage`, `quality:snapshot`, `build`). **Oráculo:** aplicación, cobertura y pruebas corren sin pasos manuales no documentados. | Sistema | Aprobado (`next build` + `coverage`) |

---

## 3. Generación de Evidencias de Ejecución (ISO 29119 + Criterio Playwright)

Siguiendo las diapositivas de automatización ([cs6_1_autom.pdf](../../stuff/cs6_1_autom.pdf), diapos 34–35):
* Configuración de `playwright.config.ts` con `retries: 0`, `workers: 1`, `trace: 'on'`, `screenshot: 'only-on-failure'`.
* Salidas conservadas en `proyecto/evidencias/`:
  * `corrida-01/` (Reporte HTML, `resultados.xml` JUnit, trazas).
  * `corrida-02/` (Reporte HTML, `resultados.xml` JUnit, trazas).
  * `corrida-03/` (Reporte HTML, `resultados.xml` JUnit, trazas).

### Registro mínimo de ejecución
| ID Caso | Fecha | Versión | Entorno / Navegador | Resultado | Duración | Ruta de evidencia |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-01..TC-06` | 2026-12-15 | `v1.1.0` | Vitest 3.2.7 (`@vitest/coverage-v8`) / Node 24.16 | **13/13 Passed** (3 archivos, **83.99%** líneas, **97.44%** `core/`) | 10.60 s | `tests/unit/`, `tests/integration/`, `coverage/` |
| `TC-07..TC-09` (Corrida 1) | 2026-12-15 | `v1.1.0` | Playwright 1.52 / Chromium (`workers: 1`, `retries: 0`) | **3/3 Passed** | 2.54 s | `evidencias/corrida-01/` |
| `TC-07..TC-09` (Corrida 2) | 2026-12-15 | `v1.1.0` | Playwright 1.52 / Chromium (`workers: 1`, `retries: 0`) | **3/3 Passed** | 2.59 s | `evidencias/corrida-02/` |
| `TC-07..TC-09` (Corrida 3) | 2026-12-15 | `v1.1.0` | Playwright 1.52 / Chromium (`workers: 1`, `retries: 0`) | **3/3 Passed** | 2.47 s | `evidencias/corrida-03/` |
| `TC-09..TC-10` | 2026-12-15 | `v1.1.0` | `tsc --noEmit`, `eslint` ISO 5055, `next build`, `quality:snapshot` | **0 errores**, snapshot generado (3 vuln. transitivas en `npm audit`) | ~28 s | `.next/`, `data/quality-snapshot.json` |

---

## 4. Registro de Defectos y Ciclo de Mejora Verificable

Cada fallo detectado durante desarrollo, pruebas unitarias/E2E o auditoría piloto se registra y clasifica por causa (**Producto**, **Script**, **Datos** o **Entorno**) hasta su verificación de cierre (regresión).

| ID Defecto | Fecha | Módulo / Caso | Descripción del hallazgo | Severidad | Clasificación | Acción correctiva | Estado / Regresión |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **DEF-01** | 2026-12-15 | `availability.ts` / `TC-01..06` | Timeout en primera corrida de prueba de integración (`30000 ms`) y cuerpos `fetch` sin cancelar explícitamente (`keep-alive`). | Media | Producto / Entorno | Se añadió `await res.body?.cancel()` en `availability.ts` y `tlsAndHeaders.ts` y se amplió timeout de arranque frío a `60000 ms`. | **Cerrado** (regresión Vitest sin fugas) |
| **DEF-02** | 2026-12-15 | `entities.ts` / Piloto | Tres slugs iniciales (`mp-castilla`, `md-cayma`, `md-paucarpata`) devolvieron **HTTP 404** en el primer sondeo de disponibilidad; `municayma.gob.pe` devolvió **HTTP 500 Database Error**. | Alta | Datos | Verificación oficial en `gob.pe` y actualización a `/municastilla`, `/municayma` y `/munipaucarpata`. | **Cerrado** (actualización verificada en `gob.pe`, 25/25 HTTP 200) |
| **DEF-03** | 2026-12-15 | `runPilot.ts` / Piloto | Caída temporal de DNS local y corte en segunda sesión provocaron 21 registros contaminados en `govquality.sqlite` / `data/raw/*.json`. | Alta | Entorno | Saneamiento automatizado con `cleanDef03.ts` (eliminación de timestamps contaminados) y conservación íntegra de 26 auditorías limpias. | **Cerrado** (saneamiento SQLite/JSON via `clean:def03`) |
| **DEF-04** | 2026-12-15 | `dashboard.spec.ts` / `tlsAndHeaders.ts` | La prueba `TC-08` originalmente invocaba una ruta inexistente (`/reporte/...`), `checkHttpRedirect` perdía puertos efímeros `http:` y las reglas ISO 5055 revelaron complejidad > 15 en `browserAudit.ts`. | Media | Script / Producto | Refactorización de `TC-08` contra el modal real (CSV/fecha/impresión) + `TC-09` (`/calidad-propia`), preservación de puerto en HTTP local y descomposición modular de `browserAudit.ts`. | **Cerrado** (3/3 corridas E2E y `eslint` 0 errores) |

---

## 5. Inspección de Pares (Método Fagan adaptado) y Mejora Continua

* **Revisión 1 (Diseño y GQM):** Validación cruzada entre Paul Cari y Jorge Mamani sobre fórmulas de normalización, regla de tope TLS `< 1.2` y contraste mediante media geométrica ponderada.
* **Revisión 2 (Código, Pruebas e ISO 5055):** Revisión cruzada entre Alexandra Quispe, Yordano Boza y Jhonatan Arias sobre cumplimiento de TypeScript estricto, reglas ESLint ISO 5055 (`complexity <= 15`), manejo de errores de red y motores no disponibles (WebKit) y reproducibilidad Playwright (`retries: 0`, BD aislada `.e2e-data`). Ver acta detallada en [06_Validacion_y_Actas_Calidad.md](./06_Validacion_y_Actas_Calidad.md).
* **Mejoras aplicadas tras piloto y evaluación diagnóstica:**
  1. **Limpieza explícita de flujos HTTP (`res.body?.cancel()`):** eliminó retención de sockets en sondeos consecutivos sobre 25 portales.
  2. **Validación previa de URLs reales mediante sondeo HTTP antes de auditoría pesada:** permitió detectar 3 URLs desactualizadas (404) y 1 servidor legado caído (500) antes de lanzar Playwright, evitando falsos negativos en el índice.
  3. **Saneamiento `clean:def03` e integración real de Lighthouse móvil CDP + cookies + multi-motor:** consolidó la coherencia entre el documento técnico y la ejecución verificable en código.
