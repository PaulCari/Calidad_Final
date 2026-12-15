import { describe, expect, it } from 'vitest';
import { evaluateSecurityHeaders } from '../../src/auditor/tlsAndHeaders';
import {
  classifySemaphore,
  computeAccessibilityScore,
  computeGlobalQualityIndex,
  computePerformanceScore,
  computeSecurityScore,
  normalizeLowerBetter,
} from '../../src/core/scoring';

describe('TC-02: Normalización GQM, índice global y reglas de tope', () => {
  it('normaliza métricas menor-es-mejor respetando los límites [0, 100]', () => {
    expect(normalizeLowerBetter(1.8, 2.5, 6.0)).toBe(100);
    expect(normalizeLowerBetter(2.5, 2.5, 6.0)).toBe(100);
    expect(normalizeLowerBetter(6.0, 2.5, 6.0)).toBe(0);
    expect(normalizeLowerBetter(9.2, 2.5, 6.0)).toBe(0);
    expect(normalizeLowerBetter(4.25, 2.5, 6.0)).toBe(50);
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
      violationsWeighted: 20, // 33.3% <= 40%
      passesCount: 4,
      violationsCount: 6,
      incompleteCount: 0,
      inapplicableCount: 5,
      topViolations: [],
    });
    expect(low).toBe(0);
  });

  it('aplica Regla de Tope T-01 si no hay HTTPS o TLS válido', () => {
    const sec = computeSecurityScore({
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
    expect(sec.cappedByT01).toBe(true);
    expect(sec.score).toBeLessThanOrEqual(25);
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

  it('clasifica el semáforo y calcula desempeño correctamente', () => {
    expect(classifySemaphore(92)).toBe('VERDE');
    expect(classifySemaphore(70)).toBe('AMBAR');
    expect(classifySemaphore(42)).toBe('ROJO');
    expect(
      computePerformanceScore({ lcpSec: 2.0, ttfbSec: 0.5, cls: 0.02, pageWeightMb: 1.0 }),
    ).toBe(100);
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
    });
    const res = computeSecurityScore(metrics);
    expect(res.cappedByT01).toBe(false);
    expect(res.score).toBe(100);
  });
});
