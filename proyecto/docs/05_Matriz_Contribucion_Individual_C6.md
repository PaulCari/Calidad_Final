# 05. Matriz de Contribución Individual y Sustentación (Criterios C6, C7 y C8)

**Proyecto:** `GovQuality-PE`  
**Propósito:** Garantizar trazabilidad verificable del aporte propio de cada uno de los 5 integrantes en calidad de software (requisitos, diseño GQM, implementación, pruebas, revisiones por pares y corrección de defectos), conforme a la rúbrica (`C6`, `C7`, `C8`).

---

## 1. Asignación de Entregables y Evidencias por Integrante

| Integrante | Rol | Artefactos documentales asignados | Módulos técnicos / Calidad asignados (`src/`, `tests/`) | Evidencia verificable en el producto y documentación (`C6`) |
| :--- | :--- | :--- | :--- | :--- |
| **Paul Andree Cari Lipe** | Líder de Calidad y Procesos (SQA / ISO 12207) | `01_Caso_Negocio_e_Impacto_C1.md`, `02_Plan_Calidad_y_Modelo_C2.md`, `06_Validacion_y_Actas_Calidad.md` | Gestión de configuración (`.env.example`, scripts reproducibles), trazabilidad `R-01..R-10`, inspección de pares Fagan y seguimiento en repositorio Git de coordinación. | Matrices `R-01..R-10` cerradas en docs y `/calidad-propia`, actas de inspección Fagan reales (`DEF-01..DEF-04`). |
| **Alexandra Raquel Quispe Arratea** | Arquitecta Backend & Workers | Sección Arquitectura en `04_Articulo_Propuesta_C4.md`, `README.md` de despliegue | Worker Playwright + Lighthouse CDP (`src/auditor/browserAudit.ts`, `lighthouseRunner.ts`), verificador TLS/cookies/robots (`tlsAndHeaders.ts`, `runAudit.ts`), persistencia SQLite (`src/db/store.ts`) y daemon (`runDaemon.ts`). | Ejecución verificable de piloto, 26 JSON crudos en `data/raw/`, modo live `POST /api/audits/run` y saneamiento `cleanDef03.ts`. |
| **Jorge Luis Mamani Huarsaya** | Especialista Accesibilidad & Métricas GQM | Sección GQM y Normalización en `02_Plan_Calidad_y_Modelo_C2.md`, Discusión en `C4`, Contraste WCAG en `06_Validacion_y_Actas_Calidad.md` | Integración `@axe-core/playwright` (WCAG 2.2 A/AA + página clave), funciones de normalización 0–100, media geométrica y análisis de sensibilidad (`src/core/scoring.ts`, `summary.ts`, `recalculateScores.ts`). | Reporte `data/sensitivity-report.json`, `/api/sensitivity`, contraste automatizado vs. manual sobre datos reales de `data/raw/*.json`. |
| **Yordano Hernan Boza Portilla** | Desarrollador Frontend & Tablero de Calidad | Documentación de interfaz y reporte técnico | API REST (`src/app/api/**`) y Dashboard Next.js (`src/app/page.tsx`, `src/components/DashboardClient.tsx`, `EntityDetailModal.tsx`, `src/app/calidad-propia/page.tsx`). | Ranking filtrable, KPIs de hosting efectivo, modal histórico con fecha/WCAG `helpUrl`, exportación CSV/impresión y tablero vivo `/calidad-propia`. |
| **Jhonatan Arias Quispe** | Líder de Pruebas y Calidad Interna (QA / ISO 29119) | `03_Plan_Pruebas_y_Aseguramiento_C3.md`, Registro de Defectos (`DEF-01..04`) | Pruebas unitarias/integración con cobertura (`vitest.config.ts`, `tests/unit/`, `tests/integration/`), suite E2E Playwright (`tests/e2e/`), snapshot (`qualitySnapshot.ts`) y reglas ISO 5055 (`eslint.config.mjs`). | Cobertura verificada (`npm run test:coverage`), 3 corridas consecutivas sin reintentos en `evidencias/corrida-01..03/`, `eslint`/`tsc` con 0 errores. |

---

## 2. Guía de Defensa Individual para la Sustentación (`C7` y `C8`)

Cada integrante debe poder responder con métricas reales (no solo definiciones teóricas):
1. **Paul Cari:** ¿Por qué eligieron ISO/IEC 25010:2023 e ISO 12207 sobre otros modelos? ¿Cómo aseguraron la trazabilidad `Requisito → Prueba → Resultado → Decisión` y la viabilidad del emprendimiento?
2. **Alexandra Quispe:** ¿Cómo implementaron las 5 actividades de ISO/IEC 25040 en el auditor (`src/auditor/`)? ¿Qué medidas éticas/cortesía aplicaron para no saturar servidores municipales (`robots.txt`, `User-Agent`, concurrencia 1) y qué hallaron en TLS/disponibilidad y Lighthouse móvil?
3. **Jorge Luis Mamani:** ¿Cómo justifican los pesos (25/20/20/20/15), la normalización lineal, las reglas de tope y el análisis de sensibilidad con media geométrica ponderada? ¿Qué detecta y qué no detecta `axe-core` frente a WCAG 2.2 AA?
4. **Yordano Boza:** ¿Cómo traduce el tablero de calidad las métricas crudas a decisiones accionables (semáforo, hosting efectivo vs. catálogo en `gob.pe`, reporte por entidad con exportación CSV/impresión, auditoría en vivo y vista `/calidad-propia`)?
5. **Jhonatan Arias:** ¿Qué pruebas unitarias, integración y E2E ejecutaron bajo ISO/IEC/IEEE 29119 (`retries: 0`), qué cobertura alcanzaron, qué resultados dieron las 3 pasadas, qué defectos reales (`DEF-01..04`) cerraron y cómo verifican la calidad interna ISO 5055 (`complexity <= 15`)?
