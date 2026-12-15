import fs from 'node:fs';
import path from 'node:path';
import { PILOT_ENTITIES } from '../../src/core/entities';
import { AuditResult } from '../../src/core/types';
import { QualityStore } from '../../src/db/store';

function buildFixtureAudit(entityId: string, globalScore: number, semaphore: 'VERDE' | 'AMBAR'): AuditResult {
  return {
    auditId: `e2e-${entityId}`,
    entityId,
    executedAt: '2026-12-15T12:00:00.000Z',
    reachable: true,
    finalUrl: entityId === 'mp-arequipa' ? 'https://www.muniarequipa.gob.pe/' : 'https://www.gob.pe/regionarequipa',
    cappedByT01: false,
    cappedByT02: false,
    globalScore,
    semaphore,
    dimensions: {
      interactionCapability: semaphore === 'VERDE' ? 92 : 63.37,
      performanceEfficiency: semaphore === 'VERDE' ? 90 : 43.27,
      reliability: 99.41,
      security: semaphore === 'VERDE' ? 85 : 30,
      compatibility: 100,
    },
    raw: {
      accessibility: {
        passesWeighted: 71,
        violationsWeighted: 20,
        passesCount: 32,
        violationsCount: 2,
        incompleteCount: 1,
        inapplicableCount: 31,
        topViolations: [
          {
            id: 'button-name',
            impact: 'critical',
            description: 'Buttons must have discernible text',
            helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/button-name',
            nodesCount: 2,
          },
          {
            id: 'color-contrast',
            impact: 'serious',
            description: 'Elements must meet minimum color contrast ratio thresholds',
            helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/color-contrast',
            nodesCount: 4,
          },
        ],
      },
      performance: {
        lcpSec: 2.1,
        ttfbSec: 0.4,
        cls: 0.02,
        pageWeightMb: 1.4,
        measurementSource: 'lighthouse',
        runsCount: 1,
      },
      reliability: {
        probesTotal: 3,
        probesOk: 3,
        availabilityPct: 100,
        medianLatencyMs: 320,
        lastStatusCode: 200,
        errorType: null,
      },
      security: {
        usesHttps: true,
        tlsValid: true,
        tlsProtocol: 'TLSv1.3',
        tlsDaysRemaining: 70,
        redirectsHttpToHttps: true,
        hasHsts: semaphore === 'VERDE',
        hasCsp: semaphore === 'VERDE',
        hasXContentTypeOptions: semaphore === 'VERDE',
        hasClickjackingProtection: semaphore === 'VERDE',
        hasReferrerPolicy: semaphore === 'VERDE',
        hasMixedContent: false,
      },
      compatibility: {
        loadedWithoutFatal: true,
        hasViewportMeta: true,
        noHorizontalOverflowMobile: true,
        severeConsoleErrors: 0,
        failedRequestsCount: 0,
      },
    },
    notes: [],
  };
}

export default async function globalSetup() {
  const e2eDataDir = path.resolve(process.cwd(), 'tests/e2e/.e2e-data');
  fs.rmSync(e2eDataDir, { recursive: true, force: true });
  fs.mkdirSync(e2eDataDir, { recursive: true });

  const store = new QualityStore(e2eDataDir);
  store.seedEntities(PILOT_ENTITIES);

  for (const [id, score, sem] of [
    ['gore-arequipa', 88.45, 'AMBAR'],
    ['mp-arequipa', 63.81, 'AMBAR'],
    ['gore-cusco', 93.01, 'VERDE'],
  ] as const) {
    store.saveProbe({
      entityId: id,
      checkedAt: '2026-12-15T11:55:00.000Z',
      ok: true,
      statusCode: 200,
      latencyMs: 320,
      errorMessage: null,
    });
    store.saveAudit(buildFixtureAudit(id, score, sem));
  }
  store.close();
}
