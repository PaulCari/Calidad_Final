# 05. Matriz de Contribución Individual y Sustentación (Criterios C6, C7 y C8)

**Proyecto:** `GovQuality-PE`  
**Propósito:** Garantizar trazabilidad verificable del aporte propio de cada uno de los 5 integrantes en calidad de software (requisitos, diseño GQM, implementación, pruebas, revisiones por pares y corrección de defectos), conforme a la rúbrica (`C6`, `C7`, `C8`).

---

## 1. Asignación de Entregables y Evidencias por Integrante

| Integrante | Rol | Artefactos documentales asignados | Módulos técnicos / Calidad asignados | Evidencia verificable esperada (`C6`) |
| :--- | :--- | :--- | :--- | :--- |
| **Paul Andree Cari Lipe** | Líder de Calidad y Procesos (SQA / ISO 12207) | `01_Caso_Negocio_e_Impacto_C1.md`, `02_Plan_Calidad_y_Modelo_C2.md`, Matriz de Trazabilidad | Gestión de configuración (Git), revisión de cumplimiento ISO 12207 y revisión de pares (Fagan). | Commits/PRs de docs, actas de revisión, matriz de requisitos cerrada. |
| **Alexandra Raquel Quispe Arratea** | Arquitecta Backend & Workers | Sección Arquitectura en `04_Articulo_Propuesta_C4.md`, `README.md` de despliegue | Worker Playwright + Lighthouse, verificador TLS/cabeceras HTTP, sondeo de disponibilidad, esquema BD. | Commits en módulo `worker/` y `db/`, logs de corridas piloto en Arequipa y GORE. |
| **Jorge Luis Mamani Huarsaya** | Especialista Accesibilidad & Métricas GQM | Sección GQM y Normalización en `02_Plan_Calidad_y_Modelo_C2.md`, Discusión en `C4` | Integración `@axe-core/playwright` (WCAG 2.2 A/AA), funciones de normalización 0–100, reglas de tope, validación manual muestral. | Commits en módulo `scoring/` y `accessibility/`, tabla de contraste manual (3–5 portales). |
| **Yordano Hernan Boza Portilla** | Desarrollador Frontend & Tablero de Calidad | Documentación de interfaz y reporte técnico | API REST + Dashboard Next.js (ranking, filtros Arequipa/Regiones, vista detalle 5 características, exportación). | Commits en `web/`, capturas y funcionamiento reproducible del tablero. |
| **Jhonatan Arias Quispe** | Líder de Pruebas y Calidad Interna (QA / ISO 29119) | `03_Plan_Pruebas_y_Aseguramiento_C3.md`, Registro de Defectos | Pruebas unitarias (Vitest), suite E2E Playwright (3 corridas sin reintentos), análisis estático ISO 5055 (`tsc`/`eslint`). | Commits en `tests/`, reportes HTML/JUnit XML en `evidencias/corrida-01..03/`, registro de defectos cerrados. |

---

## 2. Guía de Defensa Individual para la Sustentación (`C7` y `C8`)

Cada integrante debe poder responder con métricas reales (no solo definiciones teóricas):
1. **Paul Cari:** ¿Por qué eligieron ISO/IEC 25010:2023 e ISO 12207 sobre otros modelos? ¿Cómo aseguraron la trazabilidad `Requisito → Prueba → Resultado → Decisión` y la viabilidad del emprendimiento?
2. **Alexandra Quispe:** ¿Cómo implementaron las 5 actividades de ISO/IEC 25040 en el worker? ¿Qué medidas éticas/cortesía aplicaron para no saturar servidores municipales y qué hallaron en TLS/disponibilidad?
3. **Jorge Luis Mamani:** ¿Cómo justifican los pesos (25/20/20/20/15), la normalización lineal y las reglas de tope? ¿Qué detecta y qué no detecta `axe-core` frente a WCAG 2.2 y qué mostró la validación manual?
4. **Yordano Boza:** ¿Cómo traduce el tablero de calidad las métricas crudas a decisiones accionables (semáforo, comparativa Arequipa vs. Regiones, reporte por entidad)?
5. **Jhonatan Arias:** ¿Qué pruebas unitarias y E2E ejecutaron bajo ISO/IEC/IEEE 29119, qué resultados dieron las 3 pasadas sin reintentos, qué defectos reales encontraron y cómo verificaron su corrección y la calidad interna del código (ISO 5055)?
