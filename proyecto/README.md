# GovQuality-PE — Evaluación Automatizada y Continua de Portales Web Públicos del Perú

Plataforma desarrollada para el Trabajo Final de **Calidad de Software (UNSA - FIPS - EPIS)** que evalúa objetivamente portales web de gobiernos regionales y municipalidades (cohorte piloto: **Arequipa y Gobiernos Regionales del Perú**) bajo **ISO/IEC 25010:2023**, **ISO/IEC 25040**, **ISO/IEC 25023** y **WCAG 2.2** (RSGTD N.° 001-2025-PCM/SGTD).

## Integrantes y Roles
* **Paul Andree Cari Lipe:** Líder de Calidad y Procesos (NTP-ISO/IEC 12207:2016, Trazabilidad, Caso e Impacto C1/C2)
* **Alexandra Raquel Quispe Arratea:** Arquitectura Backend, Workers y Persistencia SQLite/JSON
* **Jorge Luis Mamani Huarsaya:** Accesibilidad WCAG 2.2 (`axe-core`), Normalización GQM y Reglas de Tope
* **Yordano Hernan Boza Portilla:** API REST y Tablero de Calidad Next.js
* **Jhonatan Arias Quispe:** Aseguramiento de Pruebas (ISO/IEC/IEEE 29119), Análisis Estático (ISO 5055) y Defectos

## Requisitos previos
* Node.js 22.19+ (probado en Node v24.16.0 / v24.19.0 con soporte nativo `node:sqlite`; el mínimo lo fija Lighthouse)
* Navegadores de Playwright (`npx playwright install chromium firefox webkit` para habilitar Chromium, Firefox y fallback controlado de WebKit según librerías del sistema operativo)

Para mostrar los resultados del artículo IEEE, sigue la [guía de ejecución y presentación](docs/07_Guia_Demostracion_Practica.md): arranca la aplicación directamente con el piloto guardado y te indica dónde comprobar cada cifra.

## Instalación y ejecución reproducible
```bash
cd proyecto
npm ci
# Opcional: export GOVQUALITY_DATA_DIR="$PWD/data-local" para usar otra carpeta de datos
```

### 1. Verificación estática, reglas ISO 5055 y pruebas unitarias/integración
```bash
npm run typecheck
npm run lint
npm run test:coverage
```

### 2. Ejecutar auditoría piloto real y análisis de sensibilidad
```bash
npm run probe:availability
npm run audit:pilot
npm run recalc:scores
npm run quality:snapshot
```
Opcionalmente, para monitoreo periódico programado (por defecto espera 300 s entre ciclos y realiza una auditoría completa cada 12 ciclos):
```bash
npm run monitor:daemon
```
Los resultados relacionales se guardan en `data/govquality.sqlite`, cada evidencia cruda en `data/raw/*.json`, el análisis de sensibilidad en `data/sensitivity-report.json` y el snapshot de aseguramiento interno en `data/quality-snapshot.json`.

### 3. Compilar y levantar el Tablero de Calidad
```bash
npm run build
npm run start
```
Abrir en el navegador: `http://127.0.0.1:3050` (y `/calidad-propia` para la trazabilidad viva, corridas E2E y análisis de sensibilidad). También es posible disparar una auditoría unitaria en vivo desde el botón **Auditar** (`POST /api/audits/run`).

### 4. Ejecutar las 3 corridas E2E reproducibles (ISO/IEC/IEEE 29119)
En Linux/macOS (bash):
```bash
PW_EVIDENCE_DIR=evidencias/corrida-01 npm run test:e2e
PW_EVIDENCE_DIR=evidencias/corrida-02 npm run test:e2e
PW_EVIDENCE_DIR=evidencias/corrida-03 npm run test:e2e
```
En Windows (PowerShell):
```powershell
$env:PW_EVIDENCE_DIR="evidencias/corrida-01"; npm run test:e2e
$env:PW_EVIDENCE_DIR="evidencias/corrida-02"; npm run test:e2e
$env:PW_EVIDENCE_DIR="evidencias/corrida-03"; npm run test:e2e
```
