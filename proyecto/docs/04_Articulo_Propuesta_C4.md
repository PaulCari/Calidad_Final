# 04. Propuesta de Artículo Técnico / Científico (Criterio C4)

---

# Evaluación Automatizada y Continua de la Calidad Técnica de Portales Web Subnacionales del Perú bajo ISO/IEC 25010:2023 y WCAG 2.2: Caso Arequipa y Gobiernos Regionales

**Autores:**  
Paul Andree Cari Lipe¹, Alexandra Raquel Quispe Arratea¹, Jorge Luis Mamani Huarsaya¹, Yordano Hernan Boza Portilla¹, Jhonatan Arias Quispe¹  
¹ Escuela Profesional de Ingeniería de Sistemas, Universidad Nacional de San Agustín de Arequipa (UNSA), Arequipa, Perú.

---

## Resumen

Los portales web de gobiernos regionales y municipalidades en el Perú constituyen el punto de contacto digital principal para trámites, transparencia presupuestal y servicios ciudadanos. Sin embargo, los mecanismos estatales de supervisión vigentes son manuales, muestrales y centrados en la presencia de contenidos documentales, mientras que la Guía Técnica estatal de evaluación de software (RM N.° 139-2004-PCM) continúa referenciando la norma obsoleta ISO/IEC 9126 y la herramienta oficial de accesibilidad de Conadis permanece inhabilitada desde 2021. En este trabajo se presenta el diseño, implementación y validación de **GovQuality-PE**, una plataforma automatizada de evaluación continua de calidad técnica externa basada en el modelo **ISO/IEC 25010:2023**, el proceso de evaluación **ISO/IEC 25040** y el enfoque **Goal-Question-Metric (GQM)**. El sistema integra Playwright, Lighthouse, `axe-core` (WCAG 2.2 niveles A y AA) y verificación pasiva de higiene TLS/HTTP sobre una arquitectura reproducible en TypeScript, aplicando además estándares de ciclo de vida (**NTP-ISO/IEC 12207:2016**), pruebas (**ISO/IEC/IEEE 29119**) y calidad de código (**ISO/IEC 5055:2021**) al propio sistema desarrollado. Se reporta la evaluación piloto ejecutada el 15 de diciembre de 2026 sobre **25 entidades públicas**: 14 de Arequipa (Gobierno Regional, 8 municipalidades provinciales y 5 distritales metropolitanas) y 11 gobiernos regionales del país. Los resultados muestran un promedio global de **84.95/100** (mediana **91.29**), con **14 portales en Verde (56%)** y **11 en Ámbar (44%)**, revelando una brecha de **16.31 puntos** entre entidades alojadas en `gob.pe` (**92.13**) frente a infraestructuras propias (**75.82**), concentrándose las mayores brechas en seguridad pasiva (**73.80**) y accesibilidad WCAG 2.2 (**75.65**).

**Palabras clave:** Calidad de software, ISO/IEC 25010:2023, ISO/IEC 25040, WCAG 2.2, Gobierno Digital, GQM, Portales municipales.

---

## 1. Introducción

La calidad del software se define como el grado en que un sistema satisface necesidades explícitas e implícitas de sus usuarios. En la Administración Pública peruana, la disponibilidad, velocidad de carga móvil, compatibilidad y accesibilidad de un portal institucional determinan si un ciudadano —especialmente en zonas con conectividad limitada o con alguna discapacidad— puede ejercer efectivamente su derecho a la información y a los servicios públicos digitales.

En el Perú, la Defensoría del Pueblo supervisa el cumplimiento del Portal de Transparencia Estándar (PTE) conforme a la Directiva N.° 001-2017-PCM/SGP, evidenciando brechas importantes en gobiernos regionales y locales en supervisiones previas (2017 y 2020). No obstante, dicha supervisión presenta tres limitaciones estructurales frente a un universo de aproximadamente 1,891 municipalidades registradas en el RENAMU del INEI y 26 entidades de nivel regional: (1) es manual y periódica por muestra, (2) verifica publicación de contenidos y no funcionamiento técnico, y (3) no reemplaza la evaluación sistemática de accesibilidad web exigida por la Resolución de Secretaría de Gobierno y Transformación Digital N.° 001-2025-PCM/SGTD (WCAG 2.2) tras la inhabilitación de la herramienta de Conadis desde noviembre de 2021.

Este artículo propone **GovQuality-PE**, una plataforma abierta y continua que complementa la fiscalización de contenido mediante un índice técnico objetivo (0–100) construido con normas internacionales vigentes.

---

## 2. Marco Normativo y Fundamento de Calidad

El proyecto se articula sobre dos ejes normativos:
1. **Marco legal peruano de Gobierno Digital y Accesibilidad:** D.L. N.° 1412 (Ley de Gobierno Digital), RM N.° 041-2017-PCM (uso obligatorio de NTP-ISO/IEC 12207:2016), RM N.° 004-2016-PCM (NTP-ISO/IEC 27001), Ley N.° 29973 (Ley General de la Persona con Discapacidad) y RSGTD N.° 001-2025-PCM/SGTD (adopción obligatoria de WCAG 2.2). Adicionalmente, se contrasta la obsolescencia de la RM N.° 139-2004-PCM (basada en ISO/IEC 9126) frente al estándar vigente ISO/IEC 25010:2023.
2. **Estándares de Ingeniería y Calidad de Software:** Se emplea **ISO/IEC 25010:2023** (que amplía el modelo de calidad del producto a 9 características, actualizando *Usability* a *Interaction Capability* e incorporando *Safety*), **ISO/IEC 25040** para estructurar las cinco fases del proceso de evaluación, **ISO/IEC 25023** para la especificación de métricas, **ISO/IEC/IEEE 29119** para la verificación automatizada del sistema y **ISO/IEC 5055:2021** para asegurar la calidad estructural del código fuente desarrollado.

---

## 3. Método de Calidad y Arquitectura del Sistema

### 3.1 Selección de características bajo auditoría externa pasiva
Dado que los portales públicos se evalúan desde el exterior sin acceso al código fuente ni a sus requisitos funcionales internos, se evalúan **5 de las 9 características de ISO/IEC 25010:2023**:
* *Interaction Capability* (25%, centrada en *Inclusivity* / accesibilidad WCAG 2.2 A y AA).
* *Performance Efficiency* (20%, métricas de laboratorio Lighthouse móvil: LCP, TTFB, CLS y peso total).
* *Reliability* (20%, disponibilidad HTTP y latencia mediana en sondeos periódicos).
* *Security* (20%, higiene pasiva visible: HTTPS/TLS 1.2–1.3, redirección, HSTS, CSP, `X-Content-Type-Options`, anti-clickjacking y contenido mixto).
* *Compatibility* (15%, renderizado en motores de navegador, etiqueta `viewport`, ausencia de desbordamiento horizontal móvil y errores de consola).

Se excluyen explícitamente *Functional Suitability*, *Maintainability*, *Flexibility* y *Safety* como alcance metodológico de una auditoría pasiva de caja negra.

### 3.2 Formulación GQM, normalización y reglas de tope
Cada medida cruda (escala de razón) se normaliza al intervalo $[0, 100]$ mediante interpolación lineal entre un umbral bueno ($B = 100$) y malo ($M = 0$), aplicando reglas de tope no compensatorias: certificado TLS inválido o ausente limita *Security* a máximo 25 puntos (`T-01`), y un portal inalcanzable recibe puntaje global 0 (`T-02`). La clasificación final adopta un semáforo de tres niveles: Verde (90–100), Ámbar (50–89) y Rojo (0–49). *(Las fórmulas exactas constan en `02_Plan_Calidad_y_Modelo_C2.md`)*.

### 3.3 Arquitectura y aseguramiento de calidad propio
El sistema opera en un monorepo TypeScript compuesto por: (1) un motor de auditoría con Playwright, `@axe-core/playwright`, Lighthouse móvil (con respaldo CDP y cálculo por medianas), verificación de compatibilidad en escritorio/multi-motor y verificador TLS/HTTP/cookies respetuoso de `robots.txt`, concurrencia unitaria por dominio y `User-Agent` identificable; (2) base de datos relacional SQLite con almacenamiento de evidencia JSON cruda para recálculo, análisis de sensibilidad y monitoreo continuo mediante daemon periódico; y (3) tablero web en Next.js con filtros regionales, tendencia temporal, disparo controlado en vivo, exportación CSV/PDF y módulo de trazabilidad propia (`/calidad-propia`).

**Gestión del desarrollo, seguimiento y control de configuración:** Para soportar los procesos de *Gestión de Configuración*, *Seguimiento y Control de Proyecto* y *Aseguramiento de la Calidad* establecidos en la **NTP-ISO/IEC 12207:2016** (y alineados con las prácticas de gestión y control del marco CMMI), el equipo empleó **GitHub** como repositorio centralizado y plataforma de coordinación durante la construcción e integración del sistema. Mediante este entorno se consolidaron los entregables de los cinco roles técnicos, se mantuvo el control de versiones sobre el código fuente, los catálogos de entidades y los artefactos de evidencia, y se gestionó la corrección y cierre regresivo de los hallazgos técnicos detectados durante las pruebas de integración y el piloto (`DEF-01` a `DEF-04`). De este modo, GitHub respaldó la preservación de la línea base reproducible del producto entregado, articulándose con la verificación estática (`tsc`/`eslint` bajo reglas ISO/IEC 5055:2021), la suite automatizada con cobertura en Vitest y las tres corridas consecutivas en Playwright (`ISO/IEC/IEEE 29119`).

---

## 4. Estudio Piloto: Arequipa y Gobiernos Regionales

Se define una cohorte empírica en dos niveles:
* **Cohorte Arequipa:** Gobierno Regional de Arequipa, las 8 Municipalidades Provinciales (Arequipa, Camaná, Caravelí, Castilla, Caylloma, Condesuyos, Islay y La Unión) y muestra de distritales de Arequipa Metropolitana.
* **Cohorte Nacional:** Portales oficiales de los Gobiernos Regionales del Perú.

**Ventana y ejecución del piloto:** El piloto se ejecutó el **15 de diciembre de 2026** alcanzando el **100% de las 25 entidades** con 3 sondeos de disponibilidad previos y auditoría completa en navegador headless. Durante la validación previa del catálogo se detectó que el dominio institucional histórico de la Municipalidad Distrital de Cayma (`municayma.gob.pe`) devolvía error **HTTP 500 Database Error**, por lo que se evaluó su canal oficial vigente en `gob.pe/municayma`.

---

## 5. Resultados

### 5.1 Resultados de la evaluación de portales públicos

| Indicador Agregado (n = 25) | Valor observado |
| :--- | :--- |
| **Promedio Global / Mediana Global** | **84.95 / 100** (Mediana: **91.29**) |
| **Distribución Semáforo** | **14 Verde (56%)** · **11 Ámbar (44%)** · **0 Rojo (0%)** |
| **Cohorte Arequipa (n = 14)** | Promedio **82.03** · Mediana **87.17** |
| **Cohorte Otras Regiones (n = 11)** | Promedio **88.68** · Mediana **92.65** |
| **Alojamiento `gob.pe` (n = 14) vs. Propio (n = 11)** | **92.13** vs. **75.82** *(brecha de 16.31 puntos)* |
| **Promedios por dimensión ISO/IEC 25010:2023** | Fiabilidad **98.26** · Compatibilidad **96.40** · Desempeño **85.85** · Accesibilidad **75.65** · Seguridad **73.80** |

**Hallazgos críticos por dimensión:**
1. **Accesibilidad WCAG 2.2 (`axe-core`, promedio 75.65):** Las reglas más incumplidas fueron `aria-valid-attr` (17 portales), `listitem` (17), `link-name` (9), `button-name` (8), `color-contrast` (6), `frame-title` (6), `definition-list` (5) y `target-size` (4, criterio nuevo de WCAG 2.2).
2. **Higiene de Seguridad Pasiva (promedio 73.80):** Aunque las 25 entidades presentaron certificados TLS vigentes (0 bloqueos por T-01), **7** carecían de `Strict-Transport-Security` (HSTS), **7** de `Content-Security-Policy` (CSP), **6** de `Referrer-Policy`, **5** de `X-Content-Type-Options`, **5** de protección anti-clickjacking y **21** no devolvían redirección directa 3xx en la sonda HTTP inicial.
3. **Eficiencia de Desempeño Móvil (promedio 85.85):** Los portales propios presentaron páginas excesivamente pesadas y lentas frente al estándar de 2.5 s LCP y 1.5 MB: MP Arequipa (**27.48 MB**, LCP **8.87 s**), MD J. L. Bustamante y Rivero (**14.83 MB**, LCP **7.49 s**), MD Cerro Colorado (**14.59 MB**, LCP **4.56 s**), MP Caravelí (**11.06 MB**, LCP **21.89 s**) y GORE Junín (**11.24 MB**, LCP **12.28 s**).

#### Tabla comparativa completa de las 25 entidades evaluadas

| Entidad | Cohorte | Aloj. | Global | Semáforo | Acc. | Desemp. | Fiab. | Seg. | Comp. | LCP (s) | Peso (MB) |
| :--- | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| MP Condesuyos | Arequipa | gob.pe | **97.00** | VERDE | 100.0 | 100.0 | 100.0 | 85 | 100 | 1.22 | 1.45 |
| GORE Cusco | Regiones | gob.pe | **93.01** | VERDE | 84.02 | 100.0 | 100.0 | 85 | 100 | 0.84 | 1.48 |
| GORE La Libertad | Regiones | gob.pe | **92.77** | VERDE | 83.09 | 100.0 | 100.0 | 85 | 100 | 1.01 | 1.48 |
| GORE Piura | Regiones | gob.pe | **92.77** | VERDE | 83.09 | 100.0 | 100.0 | 85 | 100 | 1.02 | 1.48 |
| GORE Lambayeque | Regiones | gob.pe | **92.71** | VERDE | 82.84 | 100.0 | 100.0 | 85 | 100 | 0.98 | 1.47 |
| GORE Moquegua | Regiones | gob.pe | **92.65** | VERDE | 82.59 | 100.0 | 100.0 | 85 | 100 | 1.02 | 1.47 |
| GORE Tacna | Regiones | gob.pe | **92.65** | VERDE | 82.59 | 100.0 | 100.0 | 85 | 100 | 1.31 | 1.47 |
| GORE Loreto | Regiones | gob.pe | **92.51** | VERDE | 82.05 | 100.0 | 100.0 | 85 | 100 | 1.06 | 1.47 |
| GORE Puno | Regiones | gob.pe | **92.51** | VERDE | 82.05 | 100.0 | 100.0 | 85 | 100 | 1.02 | 1.48 |
| GORE Áncash | Regiones | propio* | **92.37** | VERDE | 81.48 | 100.0 | 100.0 | 85 | 100 | 1.51 | 1.47 |
| MP Castilla (Aplao) | Arequipa | gob.pe | **92.29** | VERDE | 81.18 | 100.0 | 99.97 | 85 | 100 | 1.70 | 1.46 |
| MD Cayma | Arequipa | gob.pe | **91.37** | VERDE | 77.48 | 100.0 | 100.0 | 85 | 100 | 1.14 | 1.47 |
| MD Paucarpata | Arequipa | gob.pe | **91.29** | VERDE | 77.17 | 100.0 | 100.0 | 85 | 100 | 1.14 | 1.47 |
| MP Caylloma (Chivay) | Arequipa | propio* | **90.68** | VERDE | 75.49 | 100.0 | 99.03 | 85 | 100 | 2.42 | 1.46 |
| GORE Arequipa | Arequipa | gob.pe | **88.45** | AMBAR | 76.53 | 87.20 | 99.41 | 85 | 100 | 3.78 | 1.47 |
| MP La Unión (Cotahuasi) | Arequipa | gob.pe | **87.80** | AMBAR | 63.20 | 100.0 | 100.0 | 85 | 100 | 1.19 | 1.45 |
| MD Yanahuara | Arequipa | propio* | **86.53** | AMBAR | 67.43 | 100.0 | 88.35 | 85 | 100 | 2.34 | 1.47 |
| MP Islay (Mollendo) | Arequipa | propio* | **85.91** | AMBAR | 65.86 | 100.0 | 98.46 | 85 | 85 | 2.03 | 1.48 |
| MP Camaná | Arequipa | propio | **78.95** | AMBAR | 71.83 | 81.73 | 89.48 | 70 | 85 | 3.35 | 2.57 |
| GORE Cajamarca | Regiones | propio | **76.58** | AMBAR | 65.69 | 76.06 | 95.96 | 65 | 85 | 2.64 | 9.49 |
| MD Cerro Colorado | Arequipa | propio | **69.25** | AMBAR | 62.75 | 59.36 | 99.71 | 45 | 85 | 4.56 | 14.59 |
| GORE Junín | Regiones | propio | **64.90** | AMBAR | 68.60 | 36.80 | 96.94 | 30 | 100 | 12.28 | 11.24 |
| MP Arequipa | Arequipa | propio | **63.81** | AMBAR | 63.37 | 43.27 | 91.57 | 30 | 100 | 8.87 | 27.48 |
| MP Caravelí | Arequipa | propio | **63.77** | AMBAR | 71.49 | 36.80 | 98.96 | 30 | 85 | 21.89 | 11.06 |
| MD J. L. Bustamante y Rivero | Arequipa | propio | **61.32** | AMBAR | 59.40 | 25.00 | 98.62 | 45 | 85 | 7.49 | 14.83 |

*(Nota: los dominios propios marcados con `*` —Áncash, Caylloma, Yanahuara, Islay— redirigen automáticamente hacia la plantilla centralizada de `gob.pe`, por lo que alcanzan métricas equivalentes al bloque `gob.pe`).*

### 5.2 Resultados de aseguramiento de calidad del sistema propio (`GovQuality-PE`) y análisis de sensibilidad
* **Análisis estático (ISO/IEC 5055:2021):** `tsc --noEmit` y `eslint src tests` (con límites estructurales `complexity <= 15`, `max-depth <= 4` y `max-lines-per-function <= 140`) finalizados con **0 errores y 0 advertencias**. El snapshot (`data/quality-snapshot.json`) registra además `3` vulnerabilidades altas/críticas en dependencias transitivas (`npm audit`), trazadas como riesgo gestionado.
* **Pruebas unitarias, integración y cobertura (`Vitest` + `v8`):** **13/13 pruebas aprobadas** en **10.60 s** (`3` archivos, `TC-01..TC-06`, robots/TLS/cookies/Lighthouse CDP y SQLite), alcanzando **83.99%** de cobertura global de líneas/sentencias (**94.02%** en funciones y **97.44%** en `src/core/`).
* **Pruebas E2E automatizadas (`Playwright Test`, `retries: 0`, `workers: 1`):** **3/3 corridas consecutivas aprobadas** (`3/3` casos en **2.54 s**, **2.59 s** y **2.47 s**) cubriendo filtros/ordenamiento/modal (`TC-07`), reporte con fecha, violaciones ordenadas y CSV (`TC-08`) y tablero vivo `/calidad-propia` (`TC-09`), con reportes HTML, JUnit XML y trazas en `evidencias/corrida-01..03/`.
* **Análisis de sensibilidad GQM y hosting efectivo (`data/sensitivity-report.json`):** Al contrastar el índice lineal base (**84.95**) frente a pesos iguales (**85.99**, $|\Delta| = 1.04$), prioridad accesibilidad (**83.92**) y **media geométrica ponderada** (**83.44**, $|\Delta| = 1.52$), la jerarquía se mantiene estable salvo en portales desequilibrados (ej. MD J. L. Bustamante y Rivero desciende de `61.32` a `55.19` y GORE Junín de `64.90` a `58.21`). Asimismo, al distinguir el catálogo inicial frente al host efectivo resuelto tras redirecciones (`finalUrl`), **18** portales operan efectivamente en `www.gob.pe` (**91.40**) frente a **7** que permanecen en infraestructura propia (**68.37**).
* **Defectos resueltos (`DEF-01` a `DEF-04`):** Se corrigieron limpieza de sockets `fetch` (`DEF-01`), 3 slugs 404 en el catálogo inicial (`DEF-02`), saneamiento SQLite/JSON de registros contaminados (`DEF-03`, `clean:def03`) y actualización del script E2E `TC-08`, puertos HTTP efímeros en redirecciones y descomposición ISO 5055 de `browserAudit.ts` (`DEF-04`).

---

## 6. Discusión y Amenazas a la Validez

1. **Cobertura automática parcial de WCAG 2.2:** Herramientas como `axe-core` detectan objetivamente barreras sintácticas y de contraste, pero no reemplazan la auditoría humana de criterios semánticos (pertinencia del texto alternativo, orden lógico de foco o claridad lingüística). Se complementa con contraste técnico documentado de los 25 portales reales y un protocolo formal de validación con usuarios/OTI (`docs/06_Validacion_y_Actas_Calidad.md`), cuya aplicación en campo queda declarada como fase posterior de despliegue institucional.
2. **Variabilidad de laboratorio y motores disponibles:** Los tiempos de Lighthouse dependen de la red y hora; se mitiga usando **Lighthouse móvil programático con medianas** (`lighthouseRunner.ts`) y registrando sondeos múltiples de disponibilidad (`availability_probes`). Asimismo, en entornos Linux donde falten librerías del sistema para WebKit (`libicu74`/`libxml2`), `browserAudit.ts` aplica degradación controlada registrando qué motores estuvieron activos (Chromium y Firefox nativos) sin abortar la evaluación.
3. **Bloqueos perimetrales (WAF/Firewalls):** Portales que bloquean bots automatizados o restringen rastreo vía `robots.txt` (`checkRobotsAllowsRoot`) detienen o degradan la medición automatizada y se registran explícitamente como hallazgo de observabilidad y cumplimiento ético.
4. **Muestreo de páginas:** El estudio piloto comparativo de 25 entidades evaluó principalmente las URLs de entrada; aunque el recolector v1.1.0 incorpora muestreo automático de hasta una página secundaria clave (`Transparencia`/`TUPA`), no cubre la totalidad de trámites internos autenticados.
5. **Higiene de seguridad pasiva vs. SGSI:** La puntuación de *Security* evalúa controles externos observables y no sustituye auditorías bajo NTP-ISO/IEC 27001.

---

## 7. Conclusiones

1. **La migración a `gob.pe` explica la mayor parte de la brecha técnica subnacional:** Los portales alojados o redirigidos a `gob.pe` promedian **92.13/100** (desempeño de 100 en casi todos los casos y 85 en seguridad pasiva), mientras que las municipalidades y gobiernos regionales con infraestructura propia promedian **75.82/100**, llegando hasta **61.32–64.90** en entidades clave como MD J. L. Bustamante y Rivero, MP Caravelí, MP Arequipa y GORE Junín debido a cargas superiores a **11–27 MB**, LCP entre **7.5 s y 21.9 s** y ausencia de cabeceras de seguridad básicas (`HSTS`, `CSP`, `X-Content-Type-Options`).
2. **La accesibilidad WCAG 2.2 sigue siendo una deuda transversal:** Incluso los portales centralizados en `gob.pe` promedian alrededor de 76–84 en accesibilidad automática debido a atributos ARIA inválidos (`aria-valid-attr`) y listas/enlaces sin nombre accesible, lo que evidencia necesidad de remediación directa conforme a la RSGTD N.° 001-2025-PCM/SGTD.
3. **Coherencia metodológica bajo estándares vigentes:** La integración de **ISO/IEC 25010:2023**, **ISO/IEC 25040**, **NTP-ISO/IEC 12207:2016**, **ISO/IEC/IEEE 29119** e **ISO/IEC 5055:2021** permitió demostrar trazabilidad completa tanto sobre los 25 portales públicos evaluados como sobre la calidad propia de `GovQuality-PE`.

---

## Referencias

1. ISO/IEC. *ISO/IEC 25010:2023 — Systems and software engineering — Systems and software Quality Requirements and Evaluation (SQuaRE) — Product quality model*. 2023.
2. ISO/IEC. *ISO/IEC 25040:2011 — Systems and software engineering — SQuaRE — Evaluation process*.
3. ISO/IEC/IEEE. *ISO/IEC/IEEE 29119 — Software and systems engineering — Software testing* (Partes 1–4).
4. ISO/IEC. *ISO/IEC 5055:2021 — Information technology — Software measurement — Software quality measurement — Automated source code quality measures*.
5. Presidencia del Consejo de Ministros (Perú). *Resolución de Secretaría de Gobierno y Transformación Digital N.° 001-2025-PCM/SGTD: Lineamiento para el diseño y desarrollo de servicios o plataformas digitales accesibles para personas con discapacidad*. Diario Oficial El Peruano, 26 de junio de 2025.
6. Presidencia del Consejo de Ministros (Perú). *Resolución Ministerial N.° 041-2017-PCM: Uso obligatorio de la Norma Técnica Peruana NTP-ISO/IEC 12207:2016*.
7. Presidencia del Consejo de Ministros (Perú). *Resolución Ministerial N.° 139-2004-PCM: Guía Técnica de Evaluación de Software para la Administración Pública*.
8. Congreso de la República del Perú. *Decreto Legislativo N.° 1412: Ley de Gobierno Digital*.
9. W3C. *Web Content Accessibility Guidelines (WCAG) 2.2*. W3C Recommendation, 2023.
10. INEI. *Registro Nacional de Municipalidades (RENAMU)*. Instituto Nacional de Estadística e Informática, Perú.
11. Defensoría del Pueblo. *Reportes de Supervisión de Portales de Transparencia Estándar (2017, 2020)*.
