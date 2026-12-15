import { AxeBuilder } from '@axe-core/playwright';
import { Browser, chromium } from 'playwright';
import {
  AccessibilityMetrics,
  AccessibilityViolationSummary,
  CompatibilityMetrics,
  ImpactLevel,
  PerformanceMetrics,
} from '../core/types';
import { IMPACT_WEIGHTS } from '../core/scoring';
import { PROJECT_USER_AGENT } from './tlsAndHeaders';

export interface BrowserAuditOutput {
  reachable: boolean;
  finalUrl: string;
  responseHeaders: Record<string, string>;
  hasMixedContent: boolean;
  accessibility: AccessibilityMetrics;
  performance: PerformanceMetrics;
  compatibility: CompatibilityMetrics;
  notes: string[];
}

function emptyAccessibility(): AccessibilityMetrics {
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

function emptyPerformance(): PerformanceMetrics {
  return { lcpSec: null, ttfbSec: null, cls: null, pageWeightMb: null };
}

function emptyCompatibility(): CompatibilityMetrics {
  return {
    loadedWithoutFatal: false,
    hasViewportMeta: false,
    noHorizontalOverflowMobile: false,
    severeConsoleErrors: 0,
    failedRequestsCount: 0,
  };
}

export async function runBrowserAudit(
  targetUrl: string,
  existingBrowser?: Browser,
  timeoutMs = 25000,
): Promise<BrowserAuditOutput> {
  const browser = existingBrowser ?? (await chromium.launch({ headless: true }));
  const ownsBrowser = !existingBrowser;
  const notes: string[] = [];

  try {
    // 1. Contexto móvil simulado (390x844) para medir rendimiento, compatibilidad móvil y accesibilidad
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent: PROJECT_USER_AGENT,
      ignoreHTTPSErrors: true,
    });

    const page = await context.newPage();
    let severeConsoleErrors = 0;
    let failedRequestsCount = 0;
    let hasMixedContent = false;

    page.on('console', (msg) => {
      if (msg.type() === 'error') severeConsoleErrors += 1;
    });
    page.on('pageerror', () => {
      severeConsoleErrors += 1;
    });
    page.on('requestfailed', () => {
      failedRequestsCount += 1;
    });
    page.on('request', (req) => {
      if (targetUrl.startsWith('https://') && req.url().startsWith('http://')) {
        hasMixedContent = true;
      }
    });

    // Inyectar observadores de LCP y CLS antes de la navegación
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
          for (const entry of list.getEntries() as Array<PerformanceEntry & { value?: number; hadRecentInput?: boolean }>) {
            if (!entry.hadRecentInput && typeof entry.value === 'number') {
              state.cls += entry.value;
            }
          }
        }).observe({ type: 'layout-shift', buffered: true });
      } catch {
        // PerformanceObserver CLS no soportado
      }
    });

    const response = await page.goto(targetUrl, {
      waitUntil: 'load',
      timeout: timeoutMs,
    });

    if (!response || response.status() >= 500) {
      notes.push(`Respuesta HTTP desfavorable (${response?.status() ?? 'sin respuesta'})`);
      await context.close();
      return {
        reachable: false,
        finalUrl: targetUrl,
        responseHeaders: response ? response.headers() : {},
        hasMixedContent,
        accessibility: emptyAccessibility(),
        performance: emptyPerformance(),
        compatibility: emptyCompatibility(),
        notes,
      };
    }

    // Esperar brevemente para estabilizar CLS y recursos diferidos
    await page.waitForTimeout(1500);

    const finalUrl = page.url();
    const responseHeaders = response.headers();

    // 2. Métricas de rendimiento (TTFB, LCP, CLS, Peso transferido)
    const perfData = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] as
        | PerformanceNavigationTiming
        | undefined;
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      const vitals = (window as unknown as { __govQualityVitals?: { lcpMs: number; cls: number } })
        .__govQualityVitals;

      const ttfbMs = nav ? Math.max(0, nav.responseStart - nav.requestStart) : null;
      const fallbackLoadMs = nav ? Math.max(0, nav.domContentLoadedEventEnd - nav.startTime) : null;
      const lcpMs = vitals && vitals.lcpMs > 0 ? vitals.lcpMs : fallbackLoadMs;
      const cls = vitals ? Math.round(vitals.cls * 1000) / 1000 : 0;

      const navBytes = nav?.transferSize ?? 0;
      const resBytes = resources.reduce((acc, r) => acc + (r.transferSize || r.encodedBodySize || 0), 0);
      const totalMb = Math.round(((navBytes + resBytes) / (1024 * 1024)) * 1000) / 1000;

      return {
        ttfbSec: ttfbMs !== null ? Math.round((ttfbMs / 1000) * 1000) / 1000 : null,
        lcpSec: lcpMs !== null ? Math.round((lcpMs / 1000) * 1000) / 1000 : null,
        cls,
        pageWeightMb: totalMb,
      };
    });

    // 3. Métricas de compatibilidad móvil y estructura básica
    const compatData = await page.evaluate(() => {
      const viewportMeta = document.querySelector('meta[name="viewport"]');
      const hasViewportMeta = Boolean(
        viewportMeta && viewportMeta.getAttribute('content')?.includes('width='),
      );
      const docEl = document.documentElement;
      const noHorizontalOverflowMobile = docEl.scrollWidth <= window.innerWidth + 2;
      return { hasViewportMeta, noHorizontalOverflowMobile };
    });

    // 4. Auditoría de Accesibilidad WCAG 2.2 niveles A y AA con axe-core
    let accessibility = emptyAccessibility();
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

      accessibility = {
        passesWeighted,
        violationsWeighted,
        passesCount: axeResults.passes.length,
        violationsCount: axeResults.violations.length,
        incompleteCount: axeResults.incomplete.length,
        inapplicableCount: axeResults.inapplicable.length,
        topViolations: topViolations.slice(0, 10),
      };
    } catch (err) {
      notes.push(`axe-core no pudo analizar completamente: ${err instanceof Error ? err.message : 'error'}`);
    }

    await context.close();

    return {
      reachable: true,
      finalUrl,
      responseHeaders,
      hasMixedContent,
      accessibility,
      performance: perfData,
      compatibility: {
        loadedWithoutFatal: response.status() < 400,
        hasViewportMeta: compatData.hasViewportMeta,
        noHorizontalOverflowMobile: compatData.noHorizontalOverflowMobile,
        severeConsoleErrors,
        failedRequestsCount,
      },
      notes,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error desconocido de navegación';
    notes.push(`Navegación fallida o bloqueada: ${msg}`);
    return {
      reachable: false,
      finalUrl: targetUrl,
      responseHeaders: {},
      hasMixedContent: false,
      accessibility: emptyAccessibility(),
      performance: emptyPerformance(),
      compatibility: emptyCompatibility(),
      notes,
    };
  } finally {
    if (ownsBrowser) {
      await browser.close();
    }
  }
}
