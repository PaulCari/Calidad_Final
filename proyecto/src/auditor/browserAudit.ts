import { AxeBuilder } from '@axe-core/playwright';
import { Browser, BrowserContext, Page, chromium, firefox, webkit } from 'playwright';
import {
  AccessibilityMetrics,
  AccessibilityViolationSummary,
  CompatibilityMetrics,
  EngineCompatibilityCheck,
  ImpactLevel,
  PerformanceMetrics,
} from '../core/types';
import { IMPACT_WEIGHTS } from '../core/scoring';
import { runLighthouseMobile } from './lighthouseRunner';
import { PROJECT_USER_AGENT } from './tlsAndHeaders';

export interface BrowserAuditOptions {
  timeoutMs?: number;
  useLighthouse?: boolean;
  perfRuns?: number;
  checkMultiEngine?: boolean;
  checkDesktop?: boolean;
}

export interface BrowserAuditOutput {
  reachable: boolean;
  finalUrl: string;
  responseHeaders: Record<string, string>;
  setCookieHeaders: string[];
  hasMixedContent: boolean;
  accessibility: AccessibilityMetrics;
  performance: PerformanceMetrics;
  compatibility: CompatibilityMetrics;
  suggestedKeyPageUrl: string | null;
  notes: string[];
}

const unavailableEngines = new Set<string>();

export function emptyAccessibility(): AccessibilityMetrics {
  return {
    passesWeighted: 0,
    violationsWeighted: 0,
    passesCount: 0,
    violationsCount: 0,
    incompleteCount: 0,
    inapplicableCount: 0,
    topViolations: [],
  };
}

export function emptyPerformance(): PerformanceMetrics {
  return { lcpSec: null, ttfbSec: null, cls: null, pageWeightMb: null };
}

export function emptyCompatibility(): CompatibilityMetrics {
  return {
    loadedWithoutFatal: false,
    hasViewportMeta: false,
    noHorizontalOverflowMobile: false,
    severeConsoleErrors: 0,
    failedRequestsCount: 0,
  };
}

async function injectVitalsObserver(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const state = { lcpMs: 0, cls: 0 };
    (window as unknown as { __govQualityVitals?: typeof state }).__govQualityVitals = state;
    try {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) state.lcpMs = last.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {
      // PerformanceObserver LCP no soportado
    }
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & { value?: number; hadRecentInput?: boolean }
        >) {
          if (!entry.hadRecentInput && typeof entry.value === 'number') {
            state.cls += entry.value;
          }
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {
      // PerformanceObserver CLS no soportado
    }
  });
}

async function collectDomFallbackPerformance(page: Page): Promise<PerformanceMetrics> {
  return page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined;
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const vitals = (window as unknown as { __govQualityVitals?: { lcpMs: number; cls: number } })
      .__govQualityVitals;

    const ttfbMs = nav ? Math.max(0, nav.responseStart - nav.requestStart) : null;
    const fallbackLoadMs = nav ? Math.max(0, nav.domContentLoadedEventEnd - nav.startTime) : null;
    const usedLcpFallback = !(vitals && vitals.lcpMs > 0);
    const lcpMs = !usedLcpFallback && vitals ? vitals.lcpMs : fallbackLoadMs;
    const cls = vitals ? Math.round(vitals.cls * 1000) / 1000 : 0;

    const navBytes = nav?.transferSize ?? 0;
    const resBytes = resources.reduce((acc, r) => acc + (r.transferSize || r.encodedBodySize || 0), 0);
    const totalMb = Math.round(((navBytes + resBytes) / (1024 * 1024)) * 1000) / 1000;

    return {
      ttfbSec: ttfbMs !== null ? Math.round((ttfbMs / 1000) * 1000) / 1000 : null,
      lcpSec: lcpMs !== null ? Math.round((lcpMs / 1000) * 1000) / 1000 : null,
      cls,
      pageWeightMb: totalMb,
      lighthouseScore: null,
      measurementSource: 'playwright-cdp',
      runsCount: 1,
      usedLcpFallback,
    };
  });
}

export async function collectAxeAccessibility(
  page: Page,
  notes: string[],
): Promise<AccessibilityMetrics> {
  try {
    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();

    let passesWeighted = 0;
    for (const pass of axeResults.passes) {
      const impact = ((pass.impact as ImpactLevel | null) ?? 'moderate') as ImpactLevel;
      passesWeighted += IMPACT_WEIGHTS[impact] ?? 2;
    }

    let violationsWeighted = 0;
    const topViolations: AccessibilityViolationSummary[] = [];
    for (const violation of axeResults.violations) {
      const impact = ((violation.impact as ImpactLevel | null) ?? 'moderate') as ImpactLevel;
      violationsWeighted += IMPACT_WEIGHTS[impact] ?? 2;
      topViolations.push({
        id: violation.id,
        impact,
        description: violation.help,
        helpUrl: violation.helpUrl,
        nodesCount: violation.nodes.length,
      });
    }

    topViolations.sort((a, b) => IMPACT_WEIGHTS[b.impact] - IMPACT_WEIGHTS[a.impact]);

    return {
      passesWeighted,
      violationsWeighted,
      passesCount: axeResults.passes.length,
      violationsCount: axeResults.violations.length,
      incompleteCount: axeResults.incomplete.length,
      inapplicableCount: axeResults.inapplicable.length,
      topViolations: topViolations.slice(0, 10),
    };
  } catch (err) {
    notes.push(
      `axe-core no pudo analizar completamente: ${err instanceof Error ? err.message : 'error'}`,
    );
    return emptyAccessibility();
  }
}

async function checkViewportLayout(page: Page): Promise<{
  hasViewportMeta: boolean;
  noHorizontalOverflow: boolean;
}> {
  return page.evaluate(() => {
    const viewportMeta = document.querySelector('meta[name="viewport"]');
    const hasViewportMeta = Boolean(
      viewportMeta && viewportMeta.getAttribute('content')?.includes('width='),
    );
    const docEl = document.documentElement;
    const noHorizontalOverflow = docEl.scrollWidth <= window.innerWidth + 2;
    return { hasViewportMeta, noHorizontalOverflow };
  });
}

async function discoverKeyPageUrl(page: Page, baseUrl: string): Promise<string | null> {
  return page.evaluate((originUrl) => {
    const baseOrigin = new URL(originUrl).origin;
    const anchors = Array.from(document.querySelectorAll('a[href]')) as HTMLAnchorElement[];
    for (const a of anchors) {
      const text = (a.textContent ?? '').toLowerCase();
      const href = a.getAttribute('href') ?? '';
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        continue;
      }
      try {
        const resolved = new URL(href, originUrl);
        if (resolved.origin !== baseOrigin || resolved.href === originUrl) continue;
        if (
          /transparencia|tramite|trámite|servicios|normas/i.test(text) ||
          /transparencia|pte|tramite/i.test(resolved.pathname)
        ) {
          return resolved.href;
        }
      } catch {
        // Ignorar URLs inválidas
      }
    }
    return null;
  }, baseUrl);
}

async function checkDesktopViewport(
  browser: Browser,
  targetUrl: string,
  timeoutMs: number,
): Promise<{ loaded: boolean; noHorizontalOverflow: boolean }> {
  let context: BrowserContext | null = null;
  try {
    context = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      userAgent: PROJECT_USER_AGENT,
      ignoreHTTPSErrors: true,
    });
    const page = await context.newPage();
    const res = await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    if (!res || res.status() >= 400) {
      return { loaded: false, noHorizontalOverflow: false };
    }
    const layout = await checkViewportLayout(page);
    return { loaded: true, noHorizontalOverflow: layout.noHorizontalOverflow };
  } catch {
    return { loaded: false, noHorizontalOverflow: false };
  } finally {
    await context?.close().catch(() => undefined);
  }
}

async function checkEngineCompatibility(
  engineName: 'firefox' | 'webkit',
  targetUrl: string,
  timeoutMs: number,
): Promise<EngineCompatibilityCheck> {
  if (unavailableEngines.has(engineName)) {
    return {
      engine: engineName,
      available: false,
      loaded: false,
      error: 'Motor no disponible en este host',
    };
  }

  const engineType = engineName === 'firefox' ? firefox : webkit;
  let browser: Browser | null = null;
  try {
    browser = await engineType.launch({ headless: true });
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent: PROJECT_USER_AGENT,
      ignoreHTTPSErrors: true,
    });
    const page = await ctx.newPage();
    const res = await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    const layout = await checkViewportLayout(page);
    await ctx.close();
    return {
      engine: engineName,
      available: true,
      loaded: Boolean(res && res.status() < 400),
      hasViewportMeta: layout.hasViewportMeta,
      noHorizontalOverflowMobile: layout.noHorizontalOverflow,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message.split('\n')[0] : 'error';
    if (/Executable doesn't exist|Host system is missing|shared libraries|error while loading/i.test(message)) {
      unavailableEngines.add(engineName);
      return { engine: engineName, available: false, loaded: false, error: message };
    }
    return { engine: engineName, available: true, loaded: false, error: message };
  } finally {
    await browser?.close().catch(() => undefined);
  }
}

export async function runSecondaryPageAccessibility(
  targetUrl: string,
  existingBrowser?: Browser,
  timeoutMs = 20000,
): Promise<{ url: string; violationsCount: number; accessibility: AccessibilityMetrics } | null> {
  const browser = existingBrowser ?? (await chromium.launch({ headless: true }));
  const ownsBrowser = !existingBrowser;
  let context: BrowserContext | null = null;
  try {
    context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent: PROJECT_USER_AGENT,
      ignoreHTTPSErrors: true,
    });
    const page = await context.newPage();
    const res = await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    if (!res || res.status() >= 400) return null;
    const notes: string[] = [];
    const accessibility = await collectAxeAccessibility(page, notes);
    return { url: page.url(), violationsCount: accessibility.violationsCount, accessibility };
  } catch {
    return null;
  } finally {
    await context?.close().catch(() => undefined);
    if (ownsBrowser) await browser.close().catch(() => undefined);
  }
}

function attachPageTelemetry(page: Page) {
  const state = { severeConsoleErrors: 0, failedRequestsCount: 0, hasMixedContent: false };
  page.on('console', (msg) => {
    if (msg.type() === 'error') state.severeConsoleErrors += 1;
  });
  page.on('pageerror', () => {
    state.severeConsoleErrors += 1;
  });
  page.on('requestfailed', (req) => {
    const errText = req.failure()?.errorText ?? '';
    if (errText !== 'net::ERR_ABORTED') {
      state.failedRequestsCount += 1;
    }
  });
  page.on('request', (req) => {
    const currentUrl = page.url();
    if (currentUrl.startsWith('https://') && req.url().startsWith('http://')) {
      state.hasMixedContent = true;
    }
  });
  return state;
}

async function resolvePerformanceWithLighthouse(
  finalUrl: string,
  domPerf: PerformanceMetrics,
  options: BrowserAuditOptions | undefined,
  timeoutMs: number,
  notes: string[],
): Promise<PerformanceMetrics> {
  if (options?.useLighthouse === false) {
    return domPerf;
  }
  const lhRes = await runLighthouseMobile(finalUrl, {
    runs: options?.perfRuns ?? 1,
    timeoutMs,
    userAgent: PROJECT_USER_AGENT,
  });
  notes.push(...lhRes.notes);
  if (lhRes.metrics) {
    return lhRes.metrics;
  }
  notes.push('Se utilizó fallback PerformanceObserver en Chromium por indisponibilidad de Lighthouse.');
  return domPerf;
}

async function resolveCompatibilityMetrics(
  browser: Browser,
  finalUrl: string,
  loadedWithoutFatal: boolean,
  mobileLayout: { hasViewportMeta: boolean; noHorizontalOverflow: boolean },
  telemetry: { severeConsoleErrors: number; failedRequestsCount: number },
  options: BrowserAuditOptions | undefined,
  timeoutMs: number,
  notes: string[],
): Promise<CompatibilityMetrics> {
  const desktopCheck =
    options?.checkDesktop === false
      ? { loaded: true, noHorizontalOverflow: true }
      : await checkDesktopViewport(browser, finalUrl, Math.min(timeoutMs, 15000));

  const enginesTested: EngineCompatibilityCheck[] = [
    {
      engine: 'chromium',
      available: true,
      loaded: loadedWithoutFatal,
      hasViewportMeta: mobileLayout.hasViewportMeta,
      noHorizontalOverflowMobile: mobileLayout.noHorizontalOverflow,
    },
  ];

  if (options?.checkMultiEngine) {
    const [ffCheck, wkCheck] = await Promise.all([
      checkEngineCompatibility('firefox', finalUrl, Math.min(timeoutMs, 15000)),
      checkEngineCompatibility('webkit', finalUrl, Math.min(timeoutMs, 15000)),
    ]);
    enginesTested.push(ffCheck, wkCheck);
    if (!wkCheck.available) {
      notes.push(
        'WebKit no disponible en las librerías del host; compatibilidad multi-motor verificada en Chromium y Firefox.',
      );
    }
  }

  return {
    loadedWithoutFatal,
    hasViewportMeta: mobileLayout.hasViewportMeta,
    noHorizontalOverflowMobile: mobileLayout.noHorizontalOverflow,
    severeConsoleErrors: telemetry.severeConsoleErrors,
    failedRequestsCount: telemetry.failedRequestsCount,
    desktopLoadedWithoutFatal: desktopCheck.loaded,
    noHorizontalOverflowDesktop: desktopCheck.noHorizontalOverflow,
    enginesTested,
  };
}

export async function runBrowserAudit(
  targetUrl: string,
  existingBrowser?: Browser,
  options?: BrowserAuditOptions,
): Promise<BrowserAuditOutput> {
  const timeoutMs = options?.timeoutMs ?? 25000;
  const browser = existingBrowser ?? (await chromium.launch({ headless: true }));
  const ownsBrowser = !existingBrowser;
  const notes: string[] = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent: PROJECT_USER_AGENT,
      ignoreHTTPSErrors: true,
    });
    const page = await context.newPage();
    const telemetry = attachPageTelemetry(page);
    await injectVitalsObserver(page);

    const response = await page.goto(targetUrl, { waitUntil: 'load', timeout: timeoutMs });

    if (!response || response.status() >= 500) {
      notes.push(`Respuesta HTTP desfavorable (${response?.status() ?? 'sin respuesta'})`);
      await context.close();
      return {
        reachable: false,
        finalUrl: targetUrl,
        responseHeaders: response ? response.headers() : {},
        setCookieHeaders: [],
        hasMixedContent: telemetry.hasMixedContent,
        accessibility: emptyAccessibility(),
        performance: emptyPerformance(),
        compatibility: emptyCompatibility(),
        suggestedKeyPageUrl: null,
        notes,
      };
    }

    await page.waitForTimeout(1500);
    const finalUrl = page.url();
    const responseHeaders = response.headers();
    const rawHeaders = await response.headersArray();
    const setCookieHeaders = rawHeaders
      .filter((h) => h.name.toLowerCase() === 'set-cookie')
      .map((h) => h.value);

    const domPerf = await collectDomFallbackPerformance(page);
    const mobileLayout = await checkViewportLayout(page);
    const accessibility = await collectAxeAccessibility(page, notes);
    const suggestedKeyPageUrl = await discoverKeyPageUrl(page, finalUrl);
    await context.close();

    const performance = await resolvePerformanceWithLighthouse(
      finalUrl,
      domPerf,
      options,
      timeoutMs,
      notes,
    );
    const compatibility = await resolveCompatibilityMetrics(
      browser,
      finalUrl,
      response.status() < 400,
      mobileLayout,
      telemetry,
      options,
      timeoutMs,
      notes,
    );

    return {
      reachable: true,
      finalUrl,
      responseHeaders,
      setCookieHeaders,
      hasMixedContent: telemetry.hasMixedContent,
      accessibility,
      performance,
      compatibility,
      suggestedKeyPageUrl,
      notes,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error desconocido de navegación';
    notes.push(`Navegación fallida o bloqueada: ${msg}`);
    return {
      reachable: false,
      finalUrl: targetUrl,
      responseHeaders: {},
      setCookieHeaders: [],
      hasMixedContent: false,
      accessibility: emptyAccessibility(),
      performance: emptyPerformance(),
      compatibility: emptyCompatibility(),
      suggestedKeyPageUrl: null,
      notes,
    };
  } finally {
    if (ownsBrowser) {
      await browser.close();
    }
  }
}
