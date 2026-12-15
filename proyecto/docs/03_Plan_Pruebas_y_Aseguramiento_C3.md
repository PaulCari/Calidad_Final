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
| **Pruebas Unitarias** | Normalización GQM, cálculo de índices, reglas de tope (T-01/T-02), parser de cabeceras HTTP. | **Vitest** | 100% de casos aprobados; cobertura ≥ 80% en módulo de cálculo. |
| **Pruebas de Integración** | Recolector Playwright + `axe-core` sobre fixture HTML controlado; persistencia en BD; API REST. | **Vitest + HTTP** | Respuestas 200/400 esperadas; persistencia íntegra de JSON crudo. |
| **Pruebas E2E Automatizadas** | Flujo completo del Dashboard Next.js (ranking, filtros Arequipa/Regiones, vista detalle, exportación). | **Playwright Test** | **3 pasadas consecutivas sin fallos ni reintentos (`retries: 0`)**, siguiendo el criterio del curso. |
| **Análisis Estático (ISO 5055)** | Complejidad, tipado estricto, errores potenciales y deuda técnica del código propio. | **TypeScript `--strict` + ESLint** | 0 errores de compilación; 0 errores críticos de linter. |
| **Validación Manual Externa** | Contraste de hallazgos automáticos (`axe-core` / cabeceras) frente a inspección manual en 3–5 portales. | **Checklist Fagan / Experto** | Concordancia documentada y falsos positivos/límites registrados. |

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
| **TC-07** | R-07 | Navegar al Dashboard, filtrar por región `"Arequipa"`, ordenar por puntaje y abrir detalle de entidad. **Oráculo:** tabla visible, filtro reduce filas correctamente y detalle muestra 5 dimensiones ISO 25010:2023. | E2E Playwright | Aprobado (3/3 corridas) |
| **TC-08** | R-08 | Acceder a vista de reporte de una entidad auditada y activar exportación/impresión. **Oráculo:** reporte contiene entidad, fecha, semáforo y violaciones WCAG ordenadas por impacto. | E2E Playwright | Aprobado (3/3 corridas) |
| **TC-09** | R-09 | Ejecutar `tsc --noEmit` y `eslint` sobre todo el repositorio. **Oráculo:** código de salida 0 sin errores. | Estática | Aprobado (0 errores) |
| **TC-10** | R-10 | Ejecutar instalación y arranque limpio según `README.md`. **Oráculo:** aplicación y pruebas corren sin pasos manuales no documentados. | Sistema | Aprobado (`next build` + CLI) |

---

## 3. Generación de Evidencias de Ejecución (ISO 29119 + Criterio Playwright)

Siguiendo las diapositivas de automatización ([cs6_1_autom.pdf](file:///C:/ProyectoFinal/cs6_1_autom.pdf), diapos 34–35):
* Configuración de `playwright.config.ts` con `retries: 0`, `workers: 1`, `trace: 'on'`, `screenshot: 'only-on-failure'`.
* Salidas conservadas en `proyecto/evidencias/`:
  * `corrida-01/` (Reporte HTML, `resultados.xml` JUnit, trazas).
  * `corrida-02/` (Reporte HTML, `resultados.xml` JUnit, trazas).
  * `corrida-03/` (Reporte HTML, `resultados.xml` JUnit, trazas).

### Registro mínimo de ejecución
| ID Caso | Fecha | Versión | Entorno / Navegador | Resultado | Duración | Ruta de evidencia |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-01..TC-06` | 2026-12-15 | `v1.0.0` | Vitest 3.2.7 / Node 24.19 | **7/7 Passed** (2 archivos) | 3.47 s | `tests/unit/`, `tests/integration/` |
| `TC-07..TC-08` (Corrida 1) | 2026-12-15 | `v1.0.0` | Playwright 1.52 / Chromium | **2/2 Passed** (`retries: 0`) | 7.4 s | `evidencias/corrida-01/` |
| `TC-07..TC-08` (Corrida 2) | 2026-12-15 | `v1.0.0` | Playwright 1.52 / Chromium | **2/2 Passed** (`retries: 0`) | 7.5 s | `evidencias/corrida-02/` |
| `TC-07..TC-08` (Corrida 3) | 2026-12-15 | `v1.0.0` | Playwright 1.52 / Chromium | **2/2 Passed** (`retries: 0`) | 7.6 s | `evidencias/corrida-03/` |
| `TC-09..TC-10` | 2026-12-15 | `v1.0.0` | `tsc --noEmit`, `eslint`, `next build` | **0 errores** | 11 s / 30 s | Salida CLI / `.next/` |

---

## 4. Registro de Defectos y Ciclo de Mejora Verificable

Cada fallo detectado durante desarrollo, pruebas unitarias/E2E o auditoría piloto se registra y clasifica por causa (**Producto**, **Script**, **Datos** o **Entorno**) hasta su verificación de cierre (regresión).

| ID Defecto | Fecha | Módulo / Caso | Descripción del hallazgo | Severidad | Clasificación | Acción correctiva | Estado / Regresión |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **DEF-01** | 2026-12-15 | `availability.ts` / `TC-01..06` | Timeout en primera corrida de prueba de integración (`30000 ms`) y cuerpos `fetch` sin cancelar explícitamente (`keep-alive`). | Media | Producto / Entorno | Se añadió `await res.body?.cancel()` en `availability.ts` y `tlsAndHeaders.ts` y se amplió timeout de arranque frío a `60000 ms`. | **Cerrado** (regresión Vitest 7/7 en 3.47 s) |
| **DEF-02** | 2026-12-15 | `entities.ts` / Piloto | Tres slugs iniciales (`mp-castilla`, `md-cayma`, `md-paucarpata`) devolvieron **HTTP 404** en el primer sondeo de disponibilidad; `municayma.gob.pe` devolvió **HTTP 500 Database Error**. | Alta | Datos | Verificación oficial en `gob.pe` y actualización a `/municastilla`, `/municayma` y `/munipaucarpata`. | **Cerrado** (sondeo posterior 25/25 HTTP 200) |
| **DEF-03** | 2026-12-15 | `runPilot.ts` / Piloto | Caída temporal de DNS local en el host provocó `net::ERR_NAME_NOT_RESOLVED` en las últimas 10 entidades regionales, penalizando injustamente su `Reliability` (`30/100`). | Alta | Entorno | Depuración de los 10 sondeos contaminados (`ok = 0` por corte local) y re-ejecución limpia de `--cohort=regiones`. | **Cerrado** (11/11 regiones auditadas limpiamente) |

---

## 5. Inspección de Pares (Método Fagan adaptado) y Mejora Continua

* **Revisión 1 (Diseño y GQM):** Validación cruzada entre Paul Cari y Jorge Mamani sobre fórmulas de normalización y reglas de tope antes de codificar.
* **Revisión 2 (Código y Pruebas):** Revisión cruzada entre Alexandra Quispe, Yordano Boza y Jhonatan Arias sobre cumplimiento de TypeScript estricto, manejo de errores de red en portales reales (timeouts, WAF/firewalls) y reproducibilidad de los scripts Playwright.
* **Mejoras aplicadas tras piloto:**
  1. **Limpieza explícita de flujos HTTP (`res.body?.cancel()`):** eliminó retención de sockets en sondeos consecutivos sobre 25 portales.
  2. **Validación previa de URLs reales mediante sondeo HTTP antes de auditoría pesada:** permitió detectar 3 URLs desactualizadas (404) y 1 servidor legado caído (500) antes de lanzar Playwright, evitando falsos negativos en el índice.
