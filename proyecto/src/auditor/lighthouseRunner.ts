import net from 'node:net';
import { chromium } from 'playwright';
import { PerformanceMetrics } from '../core/types';

export function medianOf(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 !== 0) {
    return Math.round(sorted[mid] * 1000) / 1000;
  }
  return Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 1000) / 1000;
}

function allocateDebugPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        server.close();
        reject(new Error('No se pudo asignar puerto CDP'));
        return;
      }
      const { port } = addr;
      server.close(() => resolve(port));
    });
  });
}

interface SingleRunPerf {
  lcpSec: number | null;
  ttfbSec: number | null;
  cls: number | null;
  pageWeightMb: number | null;
  lighthouseScore: number | null;
}

async function runSingleLighthouse(
  targetUrl: string,
  port: number,
  userAgent: string,
  timeoutMs: number,
): Promise<SingleRunPerf | null> {
  const { default: lighthouse } = await import('lighthouse');
  const result = await lighthouse(targetUrl, {
    port,
    output: 'json',
    logLevel: 'error',
    onlyCategories: ['performance'],
    formFactor: 'mobile',
    emulatedUserAgent: userAgent,
    disableFullPageScreenshot: true,
    maxWaitForLoad: timeoutMs,
  });

  if (!result?.lhr) return null;
  const audits = result.lhr.audits;
  const lcpMs = audits['largest-contentful-paint']?.numericValue;
  const ttfbMs = audits['server-response-time']?.numericValue;
  const clsVal = audits['cumulative-layout-shift']?.numericValue;
  const totalBytes = audits['total-byte-weight']?.numericValue;
  const score = result.lhr.categories.performance?.score;

  return {
    lcpSec: typeof lcpMs === 'number' ? Math.round((lcpMs / 1000) * 1000) / 1000 : null,
    ttfbSec: typeof ttfbMs === 'number' ? Math.round((ttfbMs / 1000) * 1000) / 1000 : null,
    cls: typeof clsVal === 'number' ? Math.round(clsVal * 1000) / 1000 : null,
    pageWeightMb:
      typeof totalBytes === 'number'
        ? Math.round((totalBytes / (1024 * 1024)) * 1000) / 1000
        : null,
    lighthouseScore: typeof score === 'number' ? Math.round(score * 10000) / 100 : null,
  };
}

function aggregateRuns(runs: SingleRunPerf[]): PerformanceMetrics {
  const pick = (selector: (r: SingleRunPerf) => number | null) =>
    runs.map(selector).filter((v): v is number => v !== null && !Number.isNaN(v));

  return {
    lcpSec: medianOf(pick((r) => r.lcpSec)),
    ttfbSec: medianOf(pick((r) => r.ttfbSec)),
    cls: medianOf(pick((r) => r.cls)),
    pageWeightMb: medianOf(pick((r) => r.pageWeightMb)),
    lighthouseScore: medianOf(pick((r) => r.lighthouseScore)),
    measurementSource: 'lighthouse',
    runsCount: runs.length,
    usedLcpFallback: false,
  };
}

export async function runLighthouseMobile(
  targetUrl: string,
  options: { runs?: number; timeoutMs?: number; userAgent: string },
): Promise<{ metrics: PerformanceMetrics | null; notes: string[] }> {
  const runsTarget = Math.max(1, options.runs ?? 1);
  const timeoutMs = options.timeoutMs ?? 30000;
  const notes: string[] = [];
  const collected: SingleRunPerf[] = [];

  let port: number;
  try {
    port = await allocateDebugPort();
  } catch (err) {
    notes.push(`Lighthouse omitido: ${err instanceof Error ? err.message : 'error CDP'}`);
    return { metrics: null, notes };
  }

  const browser = await chromium.launch({
    headless: true,
    args: [`--remote-debugging-port=${port}`, '--no-sandbox'],
  });

  try {
    for (let i = 0; i < runsTarget; i += 1) {
      try {
        const sample = await runSingleLighthouse(targetUrl, port, options.userAgent, timeoutMs);
        if (sample && sample.lcpSec !== null) {
          collected.push(sample);
        }
      } catch (err) {
        notes.push(
          `Corrida Lighthouse ${i + 1}/${runsTarget} falló: ${err instanceof Error ? err.message : 'error'}`,
        );
      }
    }
  } finally {
    await browser.close().catch(() => undefined);
  }

  if (collected.length === 0) {
    return { metrics: null, notes };
  }

  return { metrics: aggregateRuns(collected), notes };
}
