# GovQuality-PE — Evaluación Automatizada y Continua de Portales Web Públicos del Perú

Plataforma desarrollada para el Trabajo Final de **Calidad de Software (UNSA - FIPS - EPIS)** que evalúa objetivamente portales web de gobiernos regionales y municipalidades (cohorte piloto: **Arequipa y Gobiernos Regionales del Perú**) bajo **ISO/IEC 25010:2023**, **ISO/IEC 25040**, **ISO/IEC 25023** y **WCAG 2.2** (RSGTD N.° 001-2025-PCM/SGTD).

## Integrantes y Roles
* **Paul Andree Cari Lipe:** Líder de Calidad y Procesos (NTP-ISO/IEC 12207:2016, Trazabilidad, Caso e Impacto C1/C2)
* **Alexandra Raquel Quispe Arratea:** Arquitectura Backend, Workers y Persistencia SQLite/JSON
* **Jorge Luis Mamani Huarsaya:** Accesibilidad WCAG 2.2 (`axe-core`), Normalización GQM y Reglas de Tope
* **Yordano Hernan Boza Portilla:** API REST y Tablero de Calidad Next.js
* **Jhonatan Arias Quispe:** Aseguramiento de Pruebas (ISO/IEC/IEEE 29119), Análisis Estático (ISO 5055) y Defectos

## Requisitos previos
* Node.js 22+ (probado en Node v24.19.0 con soporte nativo `node:sqlite`)
* Navegador Chromium de Playwright (`npx playwright install chromium` si no existe en caché)

## Instalación y ejecución reproducible
```bash
cd C:\ProyectoFinal\proyecto
npm install
```

### 1. Verificación estática y pruebas unitarias/integración
```bash
npm run typecheck
npm run lint
npm run test:unit
```

### 2. Ejecutar auditoría piloto real (Arequipa + Gobiernos Regionales)
```bash
npm run probe:availability
npm run audit:pilot
```
Los resultados relacionales se guardan en `data/govquality.sqlite` y cada evidencia cruda en `data/raw/*.json`.

### 3. Compilar y levantar el Tablero de Calidad
```bash
npm run build
npm run start
```
Abrir en el navegador: `http://127.0.0.1:3050` (y `/calidad-propia` para la trazabilidad del sistema).

### 4. Ejecutar las 3 corridas E2E reproducibles (ISO/IEC/IEEE 29119)
```powershell
$env:PW_EVIDENCE_DIR="evidencias/corrida-01"; npm run test:e2e
$env:PW_EVIDENCE_DIR="evidencias/corrida-02"; npm run test:e2e
$env:PW_EVIDENCE_DIR="evidencias/corrida-03"; npm run test:e2e
```
