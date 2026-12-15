import path from 'node:path';
import { defineConfig } from '@playwright/test';

const runDir = process.env.PW_EVIDENCE_DIR ?? 'evidencias/ultima-corrida';
const e2eDataDir = path.resolve(__dirname, 'tests/e2e/.e2e-data');

export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/e2e/global-setup.ts',
  workers: 1,
  retries: 0,
  timeout: 30000,
  outputDir: `${runDir}/test-results`,
  reporter: [
    ['list'],
    ['html', { outputFolder: `${runDir}/html-report`, open: 'never' }],
    ['junit', { outputFile: `${runDir}/resultados.xml` }],
  ],
  use: {
    baseURL: 'http://127.0.0.1:3051',
    browserName: 'chromium',
    trace: 'on',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npx next start -p 3051',
    url: 'http://127.0.0.1:3051/api/health',
    reuseExistingServer: false,
    timeout: 60000,
    env: {
      GOVQUALITY_DATA_DIR: e2eDataDir,
    },
  },
});
