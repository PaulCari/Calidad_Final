# 02. Modelo de Calidad, Proceso de Ciclo de Vida y Trazabilidad (Criterio C2)

**Proyecto:** `GovQuality-PE`  
**Normas núcleo aplicadas:**
* **ISO/IEC 25010:2023** (Modelo de calidad del producto — 9 características, familia SQuaRE).
* **ISO/IEC 25040** (Proceso de evaluación de calidad de producto) e **ISO/IEC 25023** (Medidas de calidad).
* **NTP-ISO/IEC 12207:2016** (obligatoria en el Perú por RM N.° 041-2017-PCM; diferenciada de la edición internacional **ISO/IEC/IEEE 12207:2026**).
* **W3C WCAG 2.2** (Niveles A y AA, conforme a la RSGTD N.° 001-2025-PCM/SGTD).

---

## 1. Enfoque Dual de Calidad

Para cumplir rigurosamente la rúbrica, el proyecto separa explícitamente dos planos:
1. **Calidad del sistema evaluador que construimos (`GovQuality-PE`):** procesos, requisitos, arquitectura, pruebas automatizadas, trazabilidad y calidad del código propio.
2. **Modelo de evaluación de los portales públicos auditados:** diseño metodológico bajo **ISO/IEC 25010:2023 + ISO/IEC 25040 + GQM** para medir portales externos de forma pasiva, ética y reproducible.

---

## 2. Proceso de Ciclo de Vida (NTP-ISO/IEC 12207:2016 + Scrum)

Se adapta la norma **NTP-ISO/IEC 12207:2016** a un proyecto académico ágil de 5 integrantes, seleccionando los procesos pertinentes según el riesgo del sistema:

| Grupo / Proceso 12207 | Propósito adaptado al proyecto | Evidencia verificable generada |
| :--- | :--- | :--- |
| **Definición de Necesidades y Requisitos** | Definir alcance piloto (Arequipa + Regiones) y requisitos funcionales/no funcionales. | Matriz de Requisitos (`Sección 6`). |
| **Diseño de Arquitectura y Solución** | Estructurar monorepo TypeScript (`worker` + `web` + PostgreSQL/SQLite + Playwright/Lighthouse/axe-core). | Arquitectura técnica y esquema de BD. |
| **Implementación e Integración (NTP-ISO/IEC 12207:2016)** | Desarrollar recolectores, normalizador GQM, análisis de sensibilidad y dashboard (alineado con *Implementation/Integration* de 12207:2026). | Módulos TypeScript estrictos, API REST y registro de control de cambios en repositorio Git. |
| **Verificación** | Comprobar que las salidas cumplen la especificación (cálculos, API, UI). | Suite Vitest + Playwright Test (3 corridas, HTML/JUnit XML). |
| **Validación** | Confirmar que el índice y tablero sirven en contexto real. | Piloto real sobre Arequipa/GORE + contraste manual muestral. |
| **Gestión de Configuración (CM)** | Controlar versiones de código fuente, datos de prueba, scripts, documentación y parámetros de entorno. | Repositorio Git de respaldo del equipo, `.env.example`, `.gitignore` y snapshots reproducibles. |
| **Aseguramiento de Calidad (SQA/SQP)** | Verificar adherencia a estándares y registrar hallazgos. | Este Plan de Calidad, checklist Fagan y Registro de Defectos. |
| **Medición y Análisis (SQM)** | Definir y calcular métricas de producto propio y portales evaluados. | Enfoque GQM (`Sección 5`) y tablero de métricas. |

### 2.1 Roles y responsabilidades del equipo (5 integrantes)

| Integrante | Rol asignado | Responsabilidades principales |
| :--- | :--- | :--- |
| **Paul Andree Cari Lipe** | Líder de Calidad y Procesos (SQA / ISO 12207) | Gestión de requisitos, trazabilidad `R -> P -> Res -> Dec`, Caso de Negocio (`C1`), Plan de Calidad (`C2`), coordinación Scrum y revisión de pares. |
| **Alexandra Raquel Quispe Arratea** | Arquitecta Backend & Workers | Programador de tareas, motor Playwright/Lighthouse, chequeo TLS/cabeceras HTTP, persistencia en BD y cortesía ética (`User-Agent`, rate-limit). |
| **Jorge Luis Mamani Huarsaya** | Especialista en Accesibilidad y Métricas (GQM) | Integración `axe-core` (WCAG 2.2 A/AA), implementación de fórmulas de normalización 0–100, reglas de tope, calibración de pesos y validación manual. |
| **Yordano Hernan Boza Portilla** | Desarrollador Frontend & Visualización | API REST y Dashboard en Next.js (ranking, filtros Arequipa/Regiones, vista detalle por característica ISO 25010:2023, exportación de reportes). |
| **Jhonatan Arias Quispe** | Líder de Pruebas y Calidad Interna (QA / ISO 29119) | Plan de pruebas ISO 29119, pruebas unitarias (Vitest) y E2E (Playwright 3 corridas), análisis estático ISO 5055 (ESLint), registro y cierre de defectos. |

---

## 3. Proceso de Evaluación de Portales según ISO/IEC 25040

Cada auditoría automatizada ejecutada por `GovQuality-PE` implementa las 5 actividades de **ISO/IEC 25040**:
1. **Establecer los requisitos de evaluación:** Propósito ciudadano/fiscalizador; alcance de auditoría externa pasiva no intrusiva sobre URLs oficiales verificadas.
2. **Especificar la evaluación:** Selección de 5 características de **ISO/IEC 25010:2023**, definición formal GQM (`Sección 5`) y criterios de puntuación 0–100.
3. **Diseñar la evaluación:** Configuración reproducible de Playwright (Chromium, Firefox y WebKit con degradación controlada ante librerías de sistema), Lighthouse programático en perfil móvil simulado con medianas (`mobile`), `@axe-core/playwright` (WCAG 2.2 A y AA) y verificador TLS/HTTP con respeto estricto a `robots.txt` y 1 petición concurrente por dominio.
4. **Ejecutar la evaluación:** Recolección periódica de disponibilidad y corridas de auditoría almacenando evidencia cruda (JSON) en base de datos para permitir recálculo y trazabilidad.
5. **Concluir la evaluación:** Generación de índice global, semáforo (Verde/Ámbar/Rojo), informe por entidad y análisis comparativo regional.

---

## 4. Selección de Características ISO/IEC 25010:2023 (Portales Evaluados)

La revisión **ISO/IEC 25010:2023** define **9 características** (actualizando la edición de 2011). Dado que nuestra auditoría de portales externos es **pasiva y de caja negra (desde afuera)**, se evalúan **5 de las 9 características** y se justifica metodológicamente la exclusión de las 4 restantes:

| # | Característica (ISO/IEC 25010:2023) | Subcaracterísticas clave evaluadas / razón | ¿Se mide en portales? |
| :- | :--- | :--- | :--- |
| 1 | **Functional suitability** *(Adecuación funcional)* | Requiere conocer los requisitos funcionales específicos de cada entidad y sus trámites internos. | **No** *(fuera de alcance pasivo)* |
| 2 | **Performance efficiency** *(Eficiencia de desempeño)* | *Timing behavior* y *resource utilization*: LCP, TTFB, CLS y peso total de página (Lighthouse móvil programático con medianas y fallback CDP). | **Sí** |
| 3 | **Compatibility** *(Compatibilidad)* | *Co-existence*: renderizado sin desbordamiento horizontal, etiqueta `viewport`, recursos fallidos (`failedRequestsCount`) y errores de consola en Chromium, Firefox y WebKit (desktop `1366x768` y móvil `390x844`). | **Sí** |
| 4 | **Interaction capability** *(Capacidad de interacción; reemplaza a Usabilidad)* | *Inclusivity* (accesibilidad WCAG 2.2 A y AA con `axe-core`) y *User error protection* / soporte básico observable. | **Sí** *(foco en accesibilidad)* |
| 5 | **Reliability** *(Fiabilidad)* | *Availability* y *faultlessness*: porcentaje de tiempo de respuesta HTTP válida (2xx/3xx), tasa de errores 5xx/timeouts y latencia en sondeos periódicos. | **Sí** |
| 6 | **Security** *(Seguridad)* | *Confidentiality*, *integrity* y *authenticity* observables externamente: HTTPS, vigencia TLS 1.2/1.3, redirección HTTP→HTTPS, HSTS, CSP, `X-Content-Type-Options`, `X-Frame-Options`/CSP `frame-ancestors`, `Referrer-Policy`, flags de cookies y ausencia de contenido mixto. | **Sí** *(solo higiene pasiva)* |
| 7 | **Maintainability** *(Mantenibilidad)* | Requiere acceso al código fuente de cada municipalidad/región. | **No** *(se aplica a nuestro código propio vía ISO 5055)* |
| 8 | **Flexibility** *(Flexibilidad; reemplaza a Portabilidad)* | Requiere acceso a infraestructura de despliegue y empaquetado interno de cada entidad. | **No** |
| 9 | **Safety** *(Seguridad operacional — nueva en 2023)* | Evalúa riesgos físicos/ambientales o modos fail-safe operacionales; no aplica directamente a portales informativos pasivos. | **No** |

---

## 5. Matriz GQM Formal y Modelo de Puntuación Cerrado (ISO/IEC 25023)

### 5.1 Definición GQM (Goal - Question - Metric)

* **Objetivo (Goal):** Evaluar de forma objetiva, ética y continua la calidad técnica externa de los portales web de gobiernos regionales y municipalidades de Arequipa y el Perú, desde la perspectiva de un ciudadano con o sin discapacidad y con conectividad móvil limitada.

| Característica (Peso) | Pregunta (Question) | Métrica (Metric) & Fórmula | Escala original | Umbral Bueno (100 pts) | Umbral Malo (0 pts) | Peso interno |
| :--- | :--- | :--- | :--- | :--- | :--- | :-: |
| **1. Interaction Capability — Accesibilidad (25%)** | ¿Qué nivel de cumplimiento automático WCAG 2.2 (A y AA) presenta el portal ponderado por severidad? | $S_{\text{acc}} = 100 \times \frac{\sum w_i \cdot P_i}{\sum w_i \cdot (P_i + V_i)}$ donde $P_i$=reglas cumplidas, $V_i$=violaciones y $w_i \in \{4:\text{crítico}, 3:\text{serio}, 2:\text{moderado}, 1:\text{menor}\}$ | Razón (%) | 100% cumplimiento | ≤ 40% cumplimiento | 100% de la dim. |
| **2. Performance Efficiency (20%)** | ¿Qué tan rápido carga y responde el portal en un celular simulado? | **LCP** (Largest Contentful Paint, s) | Razón (s) | ≤ 2.5 s | ≥ 6.0 s | 35% |
| | ¿Cuál es el tiempo de respuesta inicial del servidor? | **TTFB** (Time To First Byte, s) | Razón (s) | ≤ 0.8 s | ≥ 3.0 s | 25% |
| | ¿Qué tan estable es visualmente la carga? | **CLS** (Cumulative Layout Shift) | Razón | ≤ 0.10 | ≥ 0.40 | 20% |
| | ¿Qué tan liviana es la página para usuarios con plan de datos? | **Peso total transferido** (MB) | Razón (MB) | ≤ 1.5 MB | ≥ 6.0 MB | 20% |
| **3. Reliability — Disponibilidad (20%)** | ¿Con qué frecuencia responde el portal sin errores de servidor o timeouts? | $\text{Disp} = \frac{N_{\text{ok}}}{N_{\text{total}}} \times 100$ (HTTP 2xx/3xx en sondeos periódicos) | Razón (%) | ≥ 99.5% | ≤ 80.0% | 70% |
| | ¿Cuál es la latencia mediana de respuesta HTTP? | **Latencia HTTP** (ms, mediana de sondeos) | Razón (ms) | ≤ 500 ms | ≥ 4000 ms | 30% |
| **4. Security — Higiene Externa (20%)** | ¿Protege el portal la comunicación y sesión mediante buenas prácticas visibles? | Suma ponderada de controles pasivos: HTTPS+TLS vigente (30 pts), Redirección HTTP→HTTPS (15), HSTS (15), CSP (15), `X-Content-Type-Options` (10), Anti-clickjacking (10), `Referrer-Policy` + Sin contenido mixto (5). | Intervalo (0–100) | 100 pts | 0 pts | 100% de la dim. |
| **5. Compatibility (15%)** | ¿Se visualiza correctamente en múltiples motores y pantallas (desktop y móvil)? | Cumplimiento multi-viewport (móvil `390x844` y desktop `1366x768`) y multi-motor (Chromium, Firefox y WebKit disponible): carga exitosa (30 pts), `viewport` válido (20), sin desbordamiento móvil/desktop (25), sin errores graves de consola JS ni recursos fallidos (25). | Intervalo (0–100) | 100 pts | 0 pts | 100% de la dim. |

### 5.2 Normalización, Justificación de Pesos y Reglas de Tope

1. **Función de normalización lineal (métricas continuas):**
   Para métricas "menor es mejor" ($x$, p. ej. LCP, TTFB, CLS, Peso, Latencia):
   $$N(x) = \begin{cases} 100 & \text{si } x \le B \\ 0 & \text{si } x \ge M \\ 100 \times \frac{M - x}{M - B} & \text{si } B < x < M \end{cases}$$
   *(Análogo invertido para métricas "mayor es mejor" como Disponibilidad y Accesibilidad).*
2. **Justificación de los pesos globales (suma = 100%):**
   * **Interaction Capability / Accesibilidad (25%):** Mayor peso por ser la única dimensión con **mandato legal directo y régimen sancionador vigente** (RSGTD N.° 001-2025-PCM/SGTD y Ley N.° 29973) y por cubrir el vacío dejado por la herramienta inhabilitada de Conadis.
   * **Performance Efficiency (20%):** Refleja la brecha real de conectividad móvil y zonas rurales del Perú.
   * **Reliability (20%):** Sin disponibilidad operativa, las demás características carecen de valor práctico para el ciudadano.
   * **Security (20%):** La higiene criptográfica y de cabeceras previene suplantación y ataques básicos en trámites estatales.
   * **Compatibility (15%):** Garantiza funcionamiento transversal entre navegadores y teléfonos móviles.
3. **Reglas de tope (para evitar compensación artificial):**
   * **Regla T-01 (Certificado TLS inválido o sin HTTPS):** La dimensión *Security* queda limitada a un máximo de **25/100**, sin importar otras cabeceras.
   * **Regla T-02 (Portal inalcanzable al momento de auditoría):** El índice global de esa ejecución se registra como **0 (Rojo — No disponible)** para no promediar métricas vacías.
4. **Escala de semáforo (alineada a Lighthouse):**
   * **Verde (Adecuado):** 90 – 100
   * **Ámbar (Mejorable):** 50 – 89
   * **Rojo (Deficiente):** 0 – 49
5. **Limitación metodológica declarada:** Las medidas crudas están en escala de razón; al normalizarlas e integrarlas linealmente se adopta una escala de intervalo ponderada. Para validar robustez ante compensación lineal entre dimensiones se guarda el JSON crudo en cada corrida y se ejecuta el cálculo comparativo mediante media geométrica ponderada y perfiles de sensibilidad (`recalc:scores` / `/api/sensitivity`).

---

## 6. Matriz de Requisitos y Trazabilidad del Sistema Propio (`GovQuality-PE`)

Siguiendo la trazabilidad enseñada en [cs09_1_ntp.pdf](../../stuff/cs09_1_ntp.pdf) (`Requisito → Prueba → Resultado → Decisión`):

| ID | Requisito del Sistema | Característica ISO 25010:2023 | Criterio de Aceptación Medible | Caso de Prueba | Resultado | Decisión |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **R-01** | Auditoría de accesibilidad WCAG 2.2 A/AA con `axe-core` (incl. página secundaria clave) | Functional suitability / Interaction capability | Extrae `violations`, `passes`, `incomplete` y página secundaria, calculando $S_{\text{acc}} \in [0, 100]$. | `TC-01` | Aprobado (`Vitest` integración fixture HTML) | Aceptado v1.1.0 |
| **R-02** | Normalización matemática, reglas de tope (T-01, T-02) y análisis de sensibilidad | Functional suitability (Correctness) | 100% precisión en casos límite ($x \le B$, $x \ge M$, TLS inválido < 1.2) y media geométrica ponderada. | `TC-02` | Aprobado (`Vitest` unitarias) | Aceptado v1.1.0 |
| **R-03** | Auditoría de higiene TLS y cabeceras HTTP pasivas + `Set-Cookie` | Security | Verifica TLS 1.2/1.3, HSTS, CSP, `X-Content-Type-Options`, clickjacking, redirección multi-salto, contenido mixto y flags `Secure`/`HttpOnly`/`SameSite`. | `TC-03` | Aprobado (`Vitest` unitarias exactas) | Aceptado v1.1.0 |
| **R-04** | Auditoría de compatibilidad desktop/móvil y múltiples motores | Compatibility | Detecta ausencia de `viewport`, desbordamiento móvil/desktop, recursos fallidos y ejecuta motores disponibles (Chromium, Firefox, WebKit). | `TC-04` | Aprobado (`Vitest` integración fixture HTML) | Aceptado v1.1.0 |
| **R-05** | Sondeo de disponibilidad y respeto ético estricto a `robots.txt` | Reliability / Safety | Registra código HTTP y latencia; envía `User-Agent` con contacto (`mailto:`) y detiene auditoría si `robots.txt` prohíbe `/`. | `TC-05` | Aprobado (`Vitest` unitarias + HTTP 200/500) | Aceptado v1.1.0 |
| **R-06** | Persistencia de auditorías, JSON crudo y modo daemon/live | Reliability / Maintainability | Guarda entidad, ejecución, métricas normalizadas y JSON crudo en `node:sqlite`; soporta `POST /api/audits/run` y saneamiento `clean:def03`. | `TC-06` | Aprobado (`node:sqlite` + 26 JSON limpios en `data/raw/`) | Aceptado v1.1.0 |
| **R-07** | Tablero web con ranking, filtros (Arequipa/Regiones), hosting efectivo y detalle | Interaction capability | Muestra tabla ordenable, KPIs (catálogo y host efectivo), tendencia histórica y botón de auditoría en vivo. | `TC-07` | Aprobado (3 corridas E2E Playwright sin reintentos) | Aceptado v1.1.0 |
| **R-08** | Exportación de reporte técnico por entidad (CSV e Impresión/PDF) | Functional suitability | Modal/reporte muestra fecha de auditoría, semáforo, enlaces de remediación (`helpUrl`), CSV descargable y control de impresión. | `TC-08` | Aprobado (3 corridas E2E Playwright sin reintentos) | Aceptado v1.1.0 |
| **R-09** | Calidad estructural del código propio y tablero vivo `/calidad-propia` | Maintainability (ISO 5055) | `tsc --strict` sin errores, reglas ISO 5055 ESLint (`complexity <= 15`, `max-depth <= 4`) en 0 errores y `/calidad-propia` con trazabilidad R-01..R-10. | `TC-09` | Aprobado (`tsc`, `eslint` + E2E Playwright 3/3) | Aceptado v1.1.0 |
| **R-10** | Reproducibilidad de ejecución y cobertura de pruebas | Flexibility | Instalación, `.env.example`, `test:coverage` y compilación limpia documentados y verificados mediante comandos estándar. | `TC-10` | Aprobado (`npm run build`, `test:coverage`, `quality:snapshot`) | Aceptado v1.1.0 |
