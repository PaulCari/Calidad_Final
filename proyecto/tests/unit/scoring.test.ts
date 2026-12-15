import { describe, expect, it } from 'vitest';
import { evaluateSecurityHeaders } from '../../src/auditor/tlsAndHeaders';
import {
  classifySemaphore,
  computeAccessibilityScore,
  computeCompatibilityScore,
  computeGlobalQualityIndex,
  computePerformanceScore,
  computeReliabilityScore,
  computeSecurityScore,
  computeSensitivityAnalysis,
  computeWeightedGeometricMean,
  normalizeHigherBetter,
  normalizeLowerBetter,
} from '../../src/core/scoring';
import { buildDashboardSummary, isEffectiveGobPeUrl } from '../../src/core/summary';
import { AuditResult, PublicEntity } from '../../src/core/types';

function makeMockAudit(): AuditResult {
  return {
    auditId: 'a1',
    entityId: 'e1',
    executedAt: '2026-12-15T00:00:00Z',
    reachable: true,
    finalUrl: 'https://www.gob.pe/regionarequipa',
    cappedByT01: false,
    cappedByT02: false,
    globalScore: 88,
    semaphore: 'AMBAR',
    dimensions: {
      interactionCapability: 80,
      performanceEfficiency: 90,
      reliability: 100,
      security: 85,
      compatibility: 90,
    },
    raw: {
      accessibility: {
        passesWeighted: 10,
        violationsWeighted: 2,
        passesCount: 5,
        violationsCount: 1,
        incompleteCount: 0,
        inapplicableCount: 5,
        topViolations: [],
      },
      performance: { lcpSec: 1.5, ttfbSec: 0.3, cls: 0.01, pageWeightMb: 1.2 },
      reliability: {
        probesTotal: 3,
        probesOk: 3,
        availabilityPct: 100,
        medianLatencyMs: 250,
        lastStatusCode: 200,
        errorType: null,
      },
      security: {
        usesHttps: true,
        tlsValid: true,
        tlsProtocol: 'TLSv1.3',
        tlsDaysRemaining: 60,
        redirectsHttpToHttps: false,
        hasHsts: true,
        hasCsp: true,
        hasXContentTypeOptions: true,
        hasClickjackingProtection: true,
        hasReferrerPolicy: true,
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

describe('TC-02A: Normalización GQM y métricas por característica', () => {
  it('normaliza métricas menor-es-mejor y mayor-es-mejor respetando límites [0, 100]', () => {
    expect(normalizeLowerBetter(1.8, 2.5, 6.0)).toBe(100);
    expect(normalizeLowerBetter(2.5, 2.5, 6.0)).toBe(100);
    expect(normalizeLowerBetter(6.0, 2.5, 6.0)).toBe(0);
    expect(normalizeLowerBetter(9.2, 2.5, 6.0)).toBe(0);
    expect(normalizeLowerBetter(4.25, 2.5, 6.0)).toBe(50);

    expect(normalizeHigherBetter(100, 100, 40)).toBe(100);
    expect(normalizeHigherBetter(70, 100, 40)).toBe(50);
    expect(normalizeHigherBetter(30, 100, 40)).toBe(0);
    expect(normalizeHigherBetter(null, 100, 40)).toBe(0);
  });

  it('calcula accesibilidad ponderada por impacto', () => {
    const perfect = computeAccessibilityScore({
      passesWeighted: 30,
      violationsWeighted: 0,
      passesCount: 10,
      violationsCount: 0,
      incompleteCount: 0,
      inapplicableCount: 5,
      topViolations: [],
    });
    expect(perfect).toBe(100);

    const low = computeAccessibilityScore({
      passesWeighted: 10,
      violationsWeighted: 20,
      passesCount: 4,
      violationsCount: 6,
      incompleteCount: 0,
      inapplicableCount: 5,
      topViolations: [],
    });
    expect(low).toBe(0);
  });

  it('calcula fiabilidad y compatibilidad considerando fallos de red y escritorio', () => {
    expect(
      computeReliabilityScore({
        probesTotal: 10,
        probesOk: 10,
        availabilityPct: 100,
        medianLatencyMs: 300,
        lastStatusCode: 200,
        errorType: null,
      }),
    ).toBe(100);

    expect(
      computeReliabilityScore({
        probesTotal: 5,
        probesOk: 0,
        availabilityPct: 0,
        medianLatencyMs: null,
        lastStatusCode: 503,
        errorType: 'HTTP 503',
      }),
    ).toBe(0);

    expect(
      computeCompatibilityScore({
        loadedWithoutFatal: true,
        hasViewportMeta: true,
        noHorizontalOverflowMobile: true,
        severeConsoleErrors: 0,
        failedRequestsCount: 0,
        desktopLoadedWithoutFatal: true,
        noHorizontalOverflowDesktop: true,
      }),
    ).toBe(100);

    expect(
      computeCompatibilityScore({
        loadedWithoutFatal: true,
        hasViewportMeta: true,
        noHorizontalOverflowMobile: true,
        severeConsoleErrors: 0,
        failedRequestsCount: 2,
        desktopLoadedWithoutFatal: false,
        noHorizontalOverflowDesktop: false,
      }),
    ).toBe(78);
  });
});

describe('TC-02B: Reglas de tope, sensibilidad y resumen', () => {
  it('aplica Regla de Tope T-01 si no hay HTTPS, TLS inválido o protocolo TLS legado', () => {
    const noHttps = computeSecurityScore({
      usesHttps: false,
      tlsValid: false,
      tlsProtocol: null,
      tlsDaysRemaining: null,
      redirectsHttpToHttps: false,
      hasHsts: true,
      hasCsp: true,
      hasXContentTypeOptions: true,
      hasClickjackingProtection: true,
      hasReferrerPolicy: true,
      hasMixedContent: false,
    });
    expect(noHttps.cappedByT01).toBe(true);
    expect(noHttps.score).toBeLessThanOrEqual(25);

    const legacyTls = computeSecurityScore({
      usesHttps: true,
      tlsValid: true,
      tlsProtocol: 'TLSv1',
      tlsDaysRemaining: 90,
      redirectsHttpToHttps: true,
      hasHsts: true,
      hasCsp: true,
      hasXContentTypeOptions: true,
      hasClickjackingProtection: true,
      hasReferrerPolicy: true,
      hasMixedContent: true,
    });
    expect(legacyTls.cappedByT01).toBe(true);
    expect(legacyTls.score).toBeLessThanOrEqual(25);
  });

  it('aplica Regla de Tope T-02 cuando el portal no es alcanzable', () => {
    const res = computeGlobalQualityIndex({
      reachable: false,
      accessibility: {
        passesWeighted: 0,
        violationsWeighted: 0,
        passesCount: 0,
        violationsCount: 0,
        incompleteCount: 0,
        inapplicableCount: 0,
        topViolations: [],
      },
      performance: { lcpSec: null, ttfbSec: null, cls: null, pageWeightMb: null },
      reliability: {
        probesTotal: 1,
        probesOk: 0,
        availabilityPct: 0,
        medianLatencyMs: null,
        lastStatusCode: 503,
        errorType: 'HTTP 503',
      },
      security: {
        usesHttps: true,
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
      compatibility: {
        loadedWithoutFatal: false,
        hasViewportMeta: false,
        noHorizontalOverflowMobile: false,
        severeConsoleErrors: 0,
        failedRequestsCount: 0,
      },
    });
    expect(res.cappedByT02).toBe(true);
    expect(res.globalScore).toBe(0);
    expect(res.semaphore).toBe('ROJO');
  });

  it('clasifica semáforo, promedio geométrico, sensibilidad y resumen de dashboard', () => {
    expect(classifySemaphore(92)).toBe('VERDE');
    expect(classifySemaphore(70)).toBe('AMBAR');
    expect(classifySemaphore(42)).toBe('ROJO');
    expect(
      computePerformanceScore({ lcpSec: 2.0, ttfbSec: 0.5, cls: 0.02, pageWeightMb: 1.0 }),
    ).toBe(100);

    const geom = computeWeightedGeometricMean({
      interactionCapability: 90,
      performanceEfficiency: 90,
      reliability: 90,
      security: 20,
      compatibility: 90,
    });
    expect(geom).toBeLessThan(76);

    const mockAudit = makeMockAudit();
    const sens = computeSensitivityAnalysis([{ entityId: 'e1', audit: mockAudit }]);
    expect(sens.entitiesCount).toBe(1);
    expect(sens.baselineAvg).toBe(88.5);

    const entity: PublicEntity = {
      id: 'e1',
      name: 'Entidad Test',
      url: 'https://propio.gob.pe',
      cohort: 'arequipa',
      region: 'Arequipa',
      level: 'provincial',
      hostingType: 'propio',
    };
    const summary = buildDashboardSummary([{ entity, latestAudit: mockAudit }]);
    expect(isEffectiveGobPeUrl(mockAudit.finalUrl)).toBe(true);
    expect(summary.effectiveGobPeCount).toBe(1);
    expect(summary.propioAverage).toBe(88);
  });
});

describe('TC-03: Evaluación pasiva de cabeceras HTTP', () => {
  it('otorga 100 puntos cuando TLS y cabeceras clave están presentes', () => {
    const metrics = evaluateSecurityHeaders({
      finalUrl: 'https://www.gob.pe/regionarequipa',
      headers: {
        'strict-transport-security': 'max-age=31536000',
        'content-security-policy': "default-src 'self'; frame-ancestors 'self'",
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'strict-origin-when-cross-origin',
      },
      tlsValid: true,
      tlsProtocol: 'TLSv1.3',
      tlsDaysRemaining: 90,
      redirectsHttpToHttps: true,
      hasMixedContent: false,
      setCookieHeaders: ['sid=abc; Secure; HttpOnly; SameSite=Lax'],
    });
    const res = computeSecurityScore(metrics);
    expect(res.cappedByT01).toBe(false);
    expect(res.score).toBe(100);
    expect(metrics.cookiesSecureCount).toBe(1);
    expect(metrics.cookiesHttpOnlyCount).toBe(1);
    expect(metrics.cookiesSameSiteCount).toBe(1);
  });
});
