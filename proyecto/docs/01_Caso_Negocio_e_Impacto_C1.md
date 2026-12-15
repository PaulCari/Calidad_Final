# 01. Caso de Negocio, Impacto y Viabilidad de Emprendimiento (Criterio C1)

**Proyecto:** Plataforma de Evaluación Automatizada y Continua de la Calidad de Portales Web de Gobiernos Regionales y Locales del Perú (`GovQuality-PE`)  
**Asignatura:** Calidad de Software — UNSA (FIPS - EPIS)  
**Equipo:**
* Paul Andree Cari Lipe — Líder de Calidad y Procesos (ISO 12207, Trazabilidad, C1/C2)
* Alexandra Raquel Quispe Arratea — Arquitectura Backend y Workers de Auditoría
* Jorge Luis Mamani Huarsaya — Módulo de Accesibilidad (WCAG 2.2), Normalización y GQM (ISO 25010:2023 / 25040)
* Yordano Hernan Boza Portilla — Frontend / Tablero de Calidad y Reportes
* Jhonatan Arias Quispe — Aseguramiento de Pruebas y Calidad Interna (ISO 29119, ISO 5055, Defectos)

---

## 1. Definición del problema con evidencia

Los portales web de gobiernos regionales y municipalidades constituyen el canal oficial mediante el cual la ciudadanía consulta trámites, verifica presupuestos y contrataciones públicas, paga tributos locales y accede a avisos de emergencia. Sin embargo, en el Perú existe una brecha crítica entre la existencia formal de estos portales y su calidad técnica real de funcionamiento:

1. **Supervisión estatal centrada solo en contenido, manual y muestral:**
   * La Defensoría del Pueblo supervisa el cumplimiento del Portal de Transparencia Estándar (PTE) bajo la **Directiva N.° 001-2017-PCM/SGP**, evaluando si la información obligatoria está publicada (presupuesto, contrataciones, personal, actividades oficiales).
   * En sus supervisiones históricas, los niveles de cumplimiento de publicación han sido bajos y desiguales en gobiernos subnacionales (por ejemplo, en la supervisión de 2017 se reportó 85% en ministerios, 68% en gobiernos regionales y 46% en municipalidades provinciales capitales de departamento; y en 2020, sobre 36 gobiernos locales de Arequipa, las municipalidades provinciales alcanzaron apenas 28%).
   * Más allá de su antigüedad, esa supervisión mide **presencia documental**, no **calidad técnica del software** (disponibilidad continua, velocidad de carga en redes móviles, compatibilidad multidispositivo, higiene de seguridad o accesibilidad web), y abarca solo muestras pequeñas (alrededor de 25 municipalidades capitales por ronda) frente a un universo oficial del **INEI (RENAMU)** de aproximadamente **1,891 municipalidades** (196 provinciales y ~1,695 distritales) más **26 gobiernos regionales / niveles regionales**.
2. **Vacío en la evaluación de accesibilidad digital:**
   * La herramienta anterior de Conadis evaluaba únicamente la página principal y solo el nivel A de WCAG 2.0, y figura inhabilitada en `gob.pe` desde noviembre de 2021 a la espera de renovación de convenio.
   * Mientras tanto, la normativa peruana vigente exige cumplimiento actualizado mediante la **Resolución de Secretaría de Gobierno y Transformación Digital N.° 001-2025-PCM/SGTD** (publicada el 26/06/2025 en *El Peruano*), que aprueba el *Lineamiento para el diseño y desarrollo de servicios o plataformas digitales accesibles para personas con discapacidad en las entidades de la Administración Pública* y adopta las pautas **WCAG 2.2** y posteriores.
3. **Brecha entre normas de calidad del Estado y estándares vigentes:**
   * La Guía Técnica de Evaluación de Software para la Administración Pública (**RM N.° 139-2004-PCM**) se apoya en la norma obsoleta **ISO/IEC 9126**, reemplazada hace más de una década por la familia SQuaRE (**ISO/IEC 25010:2011** y actualmente **ISO/IEC 25010:2023**).

**Conclusión del problema:** Hoy ninguna plataforma pública o cívica mide de manera **automatizada, continua, objetiva y trazable** la calidad técnica de los portales regionales y locales peruanos bajo estándares vigentes.

---

## 2. Usuarios, partes interesadas y valor práctico

| Segmento de usuario / Actor | Necesidad concreta | Valor práctico que entrega la plataforma |
| :--- | :--- | :--- |
| **Ciudadanos (incluyendo personas con discapacidad y usuarios móviles)** | Acceder a trámites, servicios y transparencia sin caídas, bloqueos ni barreras visuales/de teclado. | Visibiliza qué entidades garantizan acceso real desde celular o tecnologías de asistencia. |
| **Oficinas de TI / Gobierno Digital de Municipalidades y GORE** | Detectar caídas, lentitud, certificados TLS próximos a vencer o errores WCAG 2.2 antes de ser sancionados (Ley N.° 29973). | Diagnóstico técnico accionable por característica ISO 25010:2023, semáforo 0–100 y lista priorizada de hallazgos. |
| **Órganos de control, academia y prensa de datos (Defensoría, Contraloría, UNSA)** | Contar con series temporales objetivas y comparables entre regiones y provincias. | Ranking transparente por región/tipo de entidad, histórico de disponibilidad y reportes descargables. |

---

## 3. Alcance realista del piloto inicial

Para garantizar evidencia empírica verificable, reproducible y pertinente al contexto regional sin sacrificar rigurosidad técnica, el alcance piloto del proyecto se organiza en dos capas:

1. **Capa 1 — Foco Profundo Regional (Arequipa):**
   * Gobierno Regional de Arequipa.
   * Las 8 Municipalidades Provinciales del departamento de Arequipa (Arequipa, Camaná, Caravelí, Castilla, Caylloma, Condesuyos, Islay y La Unión).
   * Muestra de municipalidades distritales clave de Arequipa Metropolitana.
2. **Capa 2 — Comparativa Nacional (Regiones del Perú):**
   * Portales web institucionales de los Gobiernos Regionales del Perú, permitiendo contrastar el desempeño técnico de Arequipa frente al resto de regiones del país.

---

## 4. Marco normativo peruano aplicable

| Norma / Disposición | Qué establece | Relación directa con el proyecto |
| :--- | :--- | :--- |
| **D.L. N.° 1412** (Ley de Gobierno Digital) | Marco de gobernanza digital en los tres niveles de gobierno. | Base legal general para la calidad de servicios digitales del Estado. |
| **RM N.° 139-2004-PCM** | Guía Técnica de Evaluación de Software basada en ISO/IEC 9126. | Antecedente estatal que evidencia la necesidad de actualizar el marco hacia ISO/IEC 25010:2023. |
| **RM N.° 041-2017-PCM** | Uso obligatorio de **NTP-ISO/IEC 12207:2016** en el Sistema Nacional de Informática. | Marco de procesos seguido para el ciclo de vida del sistema desarrollado. |
| **RM N.° 004-2016-PCM** y disp. SGTD 2023 | Uso obligatorio de **NTP-ISO/IEC 27001** (SGSI). | Contexto de seguridad; nuestras mediciones pasivas verifican higiene externa visible sin sustituir un SGSI. |
| **RM N.° 126-2009-PCM** | Primeros lineamientos de accesibilidad web (WCAG). | Antecedente normativo histórico de accesibilidad en el Perú. |
| **RSGTD N.° 001-2025-PCM/SGTD** (26/06/2025) | Lineamiento de accesibilidad digital obligatorio que adopta **WCAG 2.2** y posteriores. | Norma técnica vigente que respalda nuestras reglas automáticas de accesibilidad (`axe-core`). |
| **Ley N.° 29973** | Ley General de la Persona con Discapacidad (régimen sancionador). | Refuerza el incentivo legal y social de cumplimiento para entidades públicas. |
| **Directiva N.° 001-2017-PCM/SGP** | Lineamientos del Portal de Transparencia Estándar (PTE). | Contexto que complementamos: la Defensoría mide contenido; nuestro sistema mide calidad técnica. |

---

## 5. Viabilidad de emprendimiento y sostenibilidad (C1)

### 5.1 Modelo de negocio y propuesta de valor
El sistema nace como plataforma **CivicTech / GovTech** con un modelo híbrido de sostenibilidad (**Open Core + SaaS B2G / Institucional**):

1. **Capa abierta (Transparencia Cívica):** Índice público regional/provincial (ranking, estado de disponibilidad, semáforo 0–100) financiable mediante alianzas académicas, observatorios ciudadanos o cooperación técnica.
2. **Capa SaaS / B2G para Entidades Públicas y Consultoras (`GovQuality Pro`):**
   * Monitoreo continuo multi-página (no solo home, sino trámites clave y PTE) cada 5 minutos.
   * Alertas tempranas por correo/webhook ante caída del portal, vencimiento de certificado TLS o degradación de rendimiento.
   * Reportes técnicos detallados de remediación WCAG 2.2 (RSGTD N.° 001-2025-PCM/SGTD) y cabeceras HTTP para equipos de OTI municipales.
   * Exportación de evidencias históricas para auditorías internas o descargos ante órganos de control.

### 5.2 Estructura estimada de costos e infraestructura (MVP escalable)
* **Stack 100% Open Source sin licencias privativas:** Node.js/TypeScript, Playwright, Lighthouse, axe-core, PostgreSQL y Next.js (costo de licencias = S/ 0).
* **Infraestructura de operación:**
  * Para el piloto regional/nacional (30–40 portales): 1 servidor VPS estándar (2–4 vCPU, 4–8 GB RAM) es suficiente (~S/ 80–150/mes).
  * Para cobertura escalada (cientos de municipalidades): arquitectura de colas con workers horizontales (~S/ 400–800/mes), amortizable con suscripciones institucionales de bajo ticket (p. ej. S/ 150–300/mes por entidad o paquetes por mancomunidad/gobierno regional).

### 5.3 Evidencia de validación y piloto
* **Validación técnica empírica ejecutada (15/12/2026):** Auditoría real de **25 entidades públicas** (14 de Arequipa y 11 Gobiernos Regionales). Se obtuvo un promedio global de **84.95/100** (mediana **91.29**), con **14 portales en Verde (56%)**, **11 en Ámbar (44%)** y **0 en Rojo**. Se evidenció una brecha de **16.31 puntos** entre portales centralizados en `gob.pe` (**92.13**) frente a infraestructuras propias municipales/regionales (**75.82**), destacando páginas de hasta **27.48 MB** (MP Arequipa) y tiempos LCP de **21.89 s** (MP Caravelí) y **12.28 s** (GORE Junín).
* **Validación de necesidad:** Durante la verificación de catálogo se detectó además que el dominio institucional histórico de la MD de Cayma (`municayma.gob.pe`) arrojaba **HTTP 500 Database Error**, confirmando el valor práctico del monitoreo continuo de disponibilidad. *(Nota: la validación formal mediante encuesta/entrevista con responsables de OTI queda planteada como paso de adopción institucional).*
