# 06. Actas de Inspección Formal (Fagan), Contraste WCAG 2.2 y Validación Externa

**Proyecto:** `GovQuality-PE`  
**Versión evaluada:** `v1.1.0`  
**Normas de referencia:** `NTP-ISO/IEC 12207:2016` (Verificación y Validación), `ISO/IEC 25040` (Actividades 4 y 5), `ISO/IEC 5055:2021`, `ISO/IEC 33002:2015` y `WCAG 2.2` (niveles A y AA).

---

## 1. Actas de Inspección Formal de Pares (Método Fagan Adaptado)

En cumplimiento de las prácticas de aseguramiento y verificación (`VER` / `PPQA`), el equipo ejecutó dos ciclos formales de revisión por pares con roles diferenciados (Moderador, Autor y Revisores) dejando trazabilidad de defectos reales corregidos.

### Acta FAGAN-01 — Revisión de Modelo de Calidad ISO 25010:2023 y Fórmulas GQM
* **Artefactos inspeccionados:** `docs/02_Plan_Calidad_y_Modelo_C2.md`, `src/core/types.ts`, `src/core/scoring.ts`.
* **Participantes:** Paul Cari (Moderador), Jorge Mamani (Autor GQM), Alexandra Quispe (Revisora).
* **Aspectos verificados:**
  1. Pesos de dimensiones suman 100% (`25% + 20% + 20% + 20% + 15%`).
  2. Reglas de tope `T-01` (TLS inválido o protocolo `< 1.2` limita global ≤ 50 y fuerza Ámbar/Rojo) y `T-02` (portal inalcanzable fuerza 0 y Rojo).
  3. Transparencia estadística frente a compensación lineal mediante media geométrica ponderada y análisis de sensibilidad (`computeWeightedGeometricMean`, `computeSensitivityAnalysis`).
* **Hallazgo corregido:** Se detectó que inicialmente `computeSecurityScore` validaba `tlsValid` pero no bloqueaba versiones obsoletas (`TLSv1` / `TLSv1.1`) ni desacoplaba el castigo por contenido mixto (`hasMixedContent`); además, `checkHttpRedirect` descartaba el puerto en URLs locales `http://127.0.0.1:<puerto>`. Ambos puntos fueron corregidos y cubiertos con pruebas unitarias en `tests/unit/scoring.test.ts` y `tests/unit/tlsAndRobots.test.ts`.
* **Dictamen:** **Aprobado tras retrabajo** (`v1.1.0`).

### Acta FAGAN-02 — Revisión de Código Fuente (ISO 5055), Worker y Automatización E2E
* **Artefactos inspeccionados:** `eslint.config.mjs`, `src/auditor/browserAudit.ts`, `src/auditor/lighthouseRunner.ts`, `src/auditor/runAudit.ts`, `tests/e2e/dashboard.spec.ts`, `src/components/EntityDetailModal.tsx`.
* **Participantes:** Jhonatan Arias (Moderador / QA), Alexandra Quispe (Autora Worker), Yordano Boza (Autor Dashboard / Revisor).
* **Aspectos verificados y defectos detectados (`DEF-01` a `DEF-04`):**
  1. **Sockets abiertos y timeout frío (`DEF-01`):** Cierre explícito de `res.body?.cancel()` en `availability.ts` y `tlsAndHeaders.ts`.
  2. **Slugs desactualizados en catálogo inicial (`DEF-02`):** Verificación en `gob.pe` y corrección de 3 slugs que devolvían 404.
  3. **Sondeos contaminados por caída DNS local (`DEF-03`):** Creación de `src/cli/cleanDef03.ts` para purgar 21 registros contaminados preservando las 26 auditorías limpias correspondientes a las 25 entidades.
  4. **Calidad estructural ISO 5055 y script E2E (`DEF-04`):** Las reglas ESLint (`complexity <= 15`, `max-depth <= 4`, `max-lines-per-function <= 140`) detectaron alta complejidad en `browserAudit.ts`; se extrajeron helpers cohesivos (`createEmptyCompatibility`, `inspectViewportOverflow`, `probeExtraEngine`, `discoverKeyPageUrl`, `runSecondaryPageAccessibility`) y se corrigió `TC-08` para verificar el modal real, fecha, enlaces `helpUrl`, impresión y descarga CSV.
  5. **Degradación controlada multi-motor:** Verificado en entorno Linux que Chromium y Firefox ejecutan de forma nativa, mientras que WebKit informa `available: false` sin abortar el flujo cuando faltan librerías del SO anfitrión (`libicu74`/`libxml2`).
* **Dictamen:** **Aprobado con 0 errores de `tsc` y 0 errores/advertencias de `eslint` ISO 5055**.

---

## 2. Contraste Técnico: Detección Automatizada (`axe-core`) vs. Alcance Manual WCAG 2.2 AA

Sobre las **25 auditorías más recientes almacenadas en `data/govquality.sqlite` y `data/raw/*.json`**, `@axe-core/playwright` identificó patrones recurrentes de incumplimiento automático:

| Regla `axe-core` | Impacto reportado | Portales afectados (sobre 25) | Criterio WCAG 2.2 asociado | Qué verifica automáticamente vs. qué requiere inspección manual |
| :--- | :--- | :---: | :--- | :--- |
| `aria-valid-attr` | Crítico | **17 / 25** | 4.1.2 Nombre, función, valor | Automático detecta atributos `aria-*` mal formados en componentes plantillados de `gob.pe` / portales; manual debe verificar si el estado dinámico cambia realmente al operar con teclado. |
| `listitem` | Serio | **17 / 25** | 1.3.1 Información y relaciones | Automático detecta `<li>` fuera de `<ul>`/`<ol>`; manual comprueba si la estructura visual corresponde a menús o listas semánticas reales. |
| `link-name` | Serio | **9 / 25** | 2.4.4 Propósito de los enlaces | Automático detecta enlaces vacíos (ej. íconos sociales o banners sin texto); manual evalúa si un texto existente como *"Clic aquí"* es ambigüo para trámites ciudadanos. |
| `button-name` | Crítico | **8 / 25** | 4.1.2 Nombre, función, valor | Automático detecta botones sin etiqueta accesible (`aria-label`/texto); manual valida si el rótulo describe la acción real (ej. cerrar modal TUPA vs. enviar formulario). |
| `color-contrast` | Serio | **6 / 25** | 1.4.3 Contraste (mínimo 4.5:1) | Automático mide colores sólidos computados; manual debe auditar textos superpuestos sobre fotografías institucionales o degradados CSS. |
| `frame-title` | Serio | **6 / 25** | 2.4.1 Evitar bloques / 4.1.2 | Automático verifica atributo `title` en `<iframe>` (visores PDF/mapas/transparencia); manual valida que el iframe interno sea navegable con teclado. |
| `target-size` | Serio | **4 / 25** | 2.5.8 Tamaño del objetivo (WCAG 2.2 AA) | Automático valida área mínima 24x24 px en controles; manual verifica colisión táctil en menús desplegables móviles reales. |
| `image-alt` | Crítico | **2 / 25** | 1.1.1 Contenido no textual | Automático detecta ausencia de `alt`; manual evalúa calidad descriptiva (ej. comunicados publicados como imagen JPG sin transcripción en HTML). |
| `meta-viewport` | Moderado | **1 / 25** | 1.4.4 / 1.4.10 Reajuste (Reflow) | Automático detecta bloqueo de zoom (`user-scalable=no`); manual verifica pérdida de información al aplicar zoom al 200%–400%. |

### Limitaciones declaradas del análisis automatizado
El motor `@axe-core/playwright` cubre eficazmente reglas programáticas DOM/CSS (aprox. 35–45% de los criterios de éxito WCAG 2.2), pero **no sustituye la inspección humana** en:
* **2.4.3 Orden del foco** y **2.4.11 Foco no oculto** (especialmente tras cabeceras fijas institucionales o banners emergentes).
* **3.3.1 / 3.3.3 Identificación y sugerencia de errores** en formularios de Mesa de Partes Virtual o consulta de expedientes.
* **1.1.1 Calidad semántica real** de comunicados oficiales subidos como imágenes planas o PDF escaneados sin OCR en el Portal de Transparencia Estándar (PTE).

> **Transparencia metodológica:** Todos los conteos de la tabla anterior proceden directamente de los 25 JSON auditados en `proyecto/data/raw/*.json`. A la fecha de cierre de esta entrega (`v1.1.0`), no se ha ejecutado una auditoría humana de campo sobre los 25 portales con usuarios con discapacidad visual; por ello, el equipo deja formalizado el protocolo reproducible en la Sección 3 para dicha fase de validación institucional.

---

## 3. Protocolo e Instrumento de Validación con Usuarios y Especialistas (`NTP-ISO/IEC 12207` Validation)

Conforme a la distinción normativa entre **Verificación** (*¿construimos el producto correctamente?* — cubierta por pruebas unitarias, integración, E2E y `tsc/eslint`) y **Validación** (*¿construimos el producto correcto para sus usuarios en operación real?*), se define el siguiente instrumento estructurado listo para ejecución en sesión controlada con actores externos.

> **Estado del instrumento:** **Diseñado y alineado con `v1.1.0`** (pendiente de aplicación con participantes externos fuera del equipo; no se reportan respuestas ni puntajes simulados como si hubieran ocurrido).

### 3.1 Perfil de participantes previstos (muestra piloto recomendada: 5 personas)
1. **2 responsables de OTI / Transparencia municipal** (entidad provincial o distrital de Arequipa).
2. **2 ciudadanos habituales de servicios digitales públicos** (perfil no técnico).
3. **1 evaluador/usuario con lector de pantalla (NVDA / TalkBack)** para validar utilidad práctica del reporte de violaciones WCAG y accesibilidad del propio tablero `GovQuality-PE`.

### 3.2 Escenarios de validación sobre el sistema funcional
| Escenario | Acción solicitada al participante | Criterio de éxito operativo | Evidencia esperada en tablero |
| :--- | :--- | :--- | :--- |
| **VAL-01** | Identificar la municipalidad con menor puntaje en Arequipa y explicar sus 2 dimensiones más débiles. | Logrado en `< 60 s` sin asistencia técnica. | Tabla filtrada (`cohort=arequipa`) + modal con 5 dimensiones ISO 25010:2023. |
| **VAL-02** | Distinguir entre hosting catalogado en `gob.pe` y resolución efectiva (`finalUrl`) tras redirección. | Participante explica correctamente la diferencia observada en los KPIs superiores. | Tarjeta KPI catálogo vs. host efectivo. |
| **VAL-03** | Abrir el reporte de una entidad, ubicar los enlaces de remediación WCAG (`helpUrl`) y descargar el CSV. | Descarga exitosa en `< 90 s` y comprensión de severidad Crítico vs. Serio. | Archivo CSV con métricas, timestamp y enlaces de corrección. |
| **VAL-04** | Verificar la confiabilidad de la evaluación revisando `/calidad-propia` (sensibilidad y 3 corridas E2E). | Participante OTI confirma si la media geométrica altera la clasificación de su entidad. | Matriz `R-01..R-10`, tabla `corrida-01..03` y comparación lineal vs. geométrica. |

### 3.3 Acta plantilla de registro de Validación Externa
```markdown
Fecha de sesión: ____ / ____ / 2026 | Versión evaluada: GovQuality-PE v1.1.0
Participante (rol): ________________________ | Tiempo total de tareas: ______ min
Resultados por tarea: VAL-01 [ ]  VAL-02 [ ]  VAL-03 [ ]  VAL-04 [ ]
Puntaje de Usabilidad percibida (SUS, 0-100): ______
Observaciones sobre falsos positivos o brechas frente a requisitos de OTI/Transparencia:
__________________________________________________________________________
Firma / Conformidad del revisor: ______________________
```

---

## 4. Seguimiento del Proceso de Desarrollo (Scrum / CM)

De acuerdo con el marco teórico de gestión del curso (`NTP-ISO/IEC 12207` e `ISO/IEC 33002`), la coordinación del equipo se organizó en tres iteraciones incrementales apoyadas en un tablero Kanban compartido y un repositorio Git para respaldo del código y control de versiones entre los cinco integrantes:

1. **Sprint 1 (Alcance, Modelo GQM y Motor Inicial):** Definición de características ISO/IEC 25010:2023 y pesos, modelo relacional SQLite (`schema.ts`), verificador pasivo de seguridad HTTP/TLS, recolector inicial Playwright + `axe-core` y sondeo piloto de Arequipa (`14` entidades, resolución de `DEF-01` y `DEF-02`).
2. **Sprint 2 (Cobertura Regional, Tablero Next.js y Pruebas 29119):** Incorporación de la cohorte regional (`11` GORE), saneamiento `DEF-03`, desarrollo del Dashboard filtrable + modal histórico + exportación, compilación y ejecución inicial de 3 corridas E2E Playwright (`retries: 0`) y redacción del artículo C4.
3. **Sprint 3 (Cierre Técnico v1.1.0 — Alineación Completa con Propuesta y Normas):** Integración de Lighthouse móvil programático (`lighthouseRunner.ts`), auditoría dual desktop/móvil y multi-motor (Chromium/Firefox/WebKit), inspección de cookies `Set-Cookie`, reglas estrictas TLS `< 1.2` y `robots.txt`, endpoint en vivo `POST /api/audits/run`, análisis de sensibilidad por media geométrica (`recalc:scores`), vista viva `/calidad-propia`, cobertura automatizada (`vitest` + `v8`) y reglas estructurales ESLint ISO/IEC 5055 (`DEF-04`).
