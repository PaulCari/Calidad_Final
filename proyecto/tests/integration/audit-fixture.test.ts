import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { probeEntityAvailability } from '../../src/auditor/availability';
import { runBrowserAudit } from '../../src/auditor/browserAudit';
import { auditPublicEntity } from '../../src/auditor/runAudit';
import { computeGlobalQualityIndex } from '../../src/core/scoring';
import { PublicEntity } from '../../src/core/types';
import { QualityStore } from '../../src/db/store';

let server: http.Server;
let baseUrl: string;
let tempDir: string;

beforeAll(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'govquality-test-'));
  server = http.createServer((req, res) => {
    if (req.url === '/robots.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('User-agent: *\nDisallow: /bloqueado\n');
      return;
    }
    if (req.url === '/error500') {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Internal Error');
      return;
    }
    if (req.url === '/transparencia') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<html lang="es"><head><title>PTE</title></head><body><h1>PTE</h1></body></html>');
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Set-Cookie': 'gov=1; HttpOnly; SameSite=Lax',
    });
    res.end(`
      <html>
        <head><title>Portal de Prueba Defectuoso</title></head>
        <body>
          <a href="/transparencia">Portal de Transparencia</a>
          <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />
          <p style="color:#cccccc;background:#ffffff;">Texto con contraste insuficiente</p>
          <div style="width:2000px;height:40px;background:#0f3d75;">Desbordamiento horizontal</div>
        </body>
      </html>
    `);
  });

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr !== 'string') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('TC-01, TC-04, TC-05, TC-06: Integración sobre fixture HTML, Lighthouse y BD SQLite', () => {
  it('detecta violaciones WCAG 2.2 (TC-01), falla de viewport/overflow (TC-04), sondeo HTTP (TC-05) y persiste en SQLite (TC-06)', async () => {
    const testEntity: PublicEntity = {
      id: 'fixture-portal',
      name: 'Portal Fixture Prueba',
      url: `${baseUrl}/`,
      cohort: 'arequipa',
      region: 'Arequipa',
      level: 'provincial',
      hostingType: 'propio',
    };

    const probeOk = await probeEntityAvailability(testEntity);
    expect(probeOk.ok).toBe(true);
    expect(probeOk.statusCode).toBe(200);

    const probeFail = await probeEntityAvailability({
      ...testEntity,
      id: 'fixture-error',
      url: `${baseUrl}/error500`,
    });
    expect(probeFail.ok).toBe(false);
    expect(probeFail.statusCode).toBe(500);

    const browserOut = await runBrowserAudit(testEntity.url, undefined, {
      useLighthouse: true,
      perfRuns: 1,
      checkMultiEngine: true,
      checkDesktop: true,
    });
    expect(browserOut.reachable).toBe(true);
    expect(browserOut.accessibility.violationsCount).toBeGreaterThan(0);
    expect(browserOut.compatibility.hasViewportMeta).toBe(false);
    expect(browserOut.compatibility.noHorizontalOverflowMobile).toBe(false);
    expect(browserOut.performance.measurementSource).toBe('lighthouse');
    expect(browserOut.compatibility.enginesTested?.some((e) => e.engine === 'firefox')).toBe(true);

    const scored = computeGlobalQualityIndex({
      reachable: true,
      accessibility: browserOut.accessibility,
      performance: browserOut.performance,
      reliability: {
        probesTotal: 1,
        probesOk: 1,
        availabilityPct: 100,
        medianLatencyMs: probeOk.latencyMs,
        lastStatusCode: 200,
        errorType: null,
      },
      security: {
        usesHttps: false,
        tlsValid: false,
        tlsProtocol: null,
        tlsDaysRemaining: null,
        redirectsHttpToHttps: false,
        hasHsts: false,
        hasCsp: false,
        hasXContentTypeOptions: false,
        hasClickjackingProtection: false,
        hasReferrerPolicy: false,
        hasMixedContent: false,
      },
      compatibility: browserOut.compatibility,
    });

    const store = new QualityStore(tempDir);
    store.seedEntitiesIfEmpty([testEntity]);
    store.saveProbe(probeOk);
    store.saveAudit({
      auditId: 'audit-fixture-1',
      entityId: testEntity.id,
      executedAt: new Date().toISOString(),
      reachable: true,
      finalUrl: browserOut.finalUrl,
      cappedByT01: scored.cappedByT01,
      cappedByT02: scored.cappedByT02,
      globalScore: scored.globalScore,
      semaphore: scored.semaphore,
      dimensions: scored.dimensions,
      raw: {
        accessibility: browserOut.accessibility,
        performance: browserOut.performance,
        reliability: {
          probesTotal: 1,
          probesOk: 1,
          availabilityPct: 100,
          medianLatencyMs: probeOk.latencyMs,
          lastStatusCode: 200,
          errorType: null,
        },
        security: {
          usesHttps: false,
          tlsValid: false,
          tlsProtocol: null,
          tlsDaysRemaining: null,
          redirectsHttpToHttps: false,
          hasHsts: false,
          hasCsp: false,
          hasXContentTypeOptions: false,
          hasClickjackingProtection: false,
          hasReferrerPolicy: false,
          hasMixedContent: false,
        },
        compatibility: browserOut.compatibility,
      },
      notes: [],
    });

    const latest = store.getLatestAudits();
    expect(latest).toHaveLength(1);
    expect(latest[0].latestAudit?.auditId).toBe('audit-fixture-1');
    store.close();
  }, 60000);

  it('ejecuta auditPublicEntity con página secundaria y detiene auditoría si robots.txt bloquea', async () => {
    const blockedRes = await auditPublicEntity({
      id: 'fixture-blocked',
      name: 'Portal Bloqueado',
      url: `${baseUrl}/bloqueado`,
      cohort: 'arequipa',
      region: 'Arequipa',
      level: 'distrital',
      hostingType: 'propio',
    });
    expect(blockedRes.audit.reachable).toBe(false);
    expect(blockedRes.audit.notes[0]).toContain('robots.txt');

    const fullRes = await auditPublicEntity(
      {
        id: 'fixture-full',
        name: 'Portal Completo',
        url: `${baseUrl}/`,
        cohort: 'arequipa',
        region: 'Arequipa',
        level: 'distrital',
        hostingType: 'propio',
      },
      [],
      undefined,
      { useLighthouse: false, checkMultiEngine: false, includeSecondaryPage: true },
    );
    expect(fullRes.audit.reachable).toBe(true);
    expect(fullRes.audit.pagesAudited).toHaveLength(2);
    expect(fullRes.audit.raw.security.cookiesTotal).toBe(1);
  }, 45000);
});
