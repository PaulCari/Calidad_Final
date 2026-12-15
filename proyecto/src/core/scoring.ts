import {
  AccessibilityMetrics,
  CompatibilityMetrics,
  DimensionScores,
  ImpactLevel,
  PerformanceMetrics,
  ReliabilityMetrics,
  SecurityMetrics,
  SemaphoreLevel,
} from './types';

export const GLOBAL_WEIGHTS = {
  interactionCapability: 0.25,
  performanceEfficiency: 0.20,
  reliability: 0.20,
  security: 0.20,
  compatibility: 0.15,
} as const;

export const IMPACT_WEIGHTS: Record<ImpactLevel, number> = {
  critical: 4,
  serious: 3,
  moderate: 2,
  minor: 1,
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Normaliza una métrica donde valores menores son mejores (ej. LCP, TTFB, CLS, Peso, Latencia).
 */
export function normalizeLowerBetter(value: number | null, good: number, bad: number): number {
  if (value === null || Number.isNaN(value)) return 0;
  if (value <= good) return 100;
  if (value >= bad) return 0;
  return round2(100 * ((bad - value) / (bad - good)));
}

/**
 * Normaliza una métrica donde valores mayores son mejores (ej. Disponibilidad %, Accesibilidad %).
 */
export function normalizeHigherBetter(value: number | null, good: number, bad: number): number {
  if (value === null || Number.isNaN(value)) return 0;
  if (value >= good) return 100;
  if (value <= bad) return 0;
  return round2(100 * ((value - bad) / (good - bad)));
}

/**
 * Calcula Interaction Capability (centrada en Accesibilidad WCAG 2.2 A/AA vía axe-core).
 * Umbral bueno: 100%, umbral malo: <= 40%.
 */
export function computeAccessibilityScore(acc: AccessibilityMetrics): number {
  const denominator = acc.passesWeighted + acc.violationsWeighted;
  if (denominator <= 0) return 0;
  const rawPct = (acc.passesWeighted / denominator) * 100;
  return normalizeHigherBetter(rawPct, 100, 40);
}

/**
 * Calcula Performance Efficiency (LCP 35%, TTFB 25%, CLS 20%, Peso 20%).
 */
export function computePerformanceScore(perf: PerformanceMetrics): number {
  const lcpScore = normalizeLowerBetter(perf.lcpSec, 2.5, 6.0);
  const ttfbScore = normalizeLowerBetter(perf.ttfbSec, 0.8, 3.0);
  const clsScore = normalizeLowerBetter(perf.cls, 0.1, 0.4);
  const weightScore = normalizeLowerBetter(perf.pageWeightMb, 1.5, 6.0);

  return round2(
    lcpScore * 0.35 +
      ttfbScore * 0.25 +
      clsScore * 0.20 +
      weightScore * 0.20,
  );
}

/**
 * Calcula Reliability (Disponibilidad 70%, Latencia mediana 30%).
 */
export function computeReliabilityScore(rel: ReliabilityMetrics): number {
  const dispScore = normalizeHigherBetter(rel.availabilityPct, 99.5, 80.0);
  const latScore =
    rel.availabilityPct > 0 ? normalizeLowerBetter(rel.medianLatencyMs, 500, 4000) : 0;
  return round2(dispScore * 0.70 + latScore * 0.30);
}

/**
 * Calcula Security (higiene pasiva observable) y aplica la Regla de Tope T-01:
 * Si no usa HTTPS o el certificado TLS es inválido, el puntaje máximo de seguridad es 25.
 */
export function computeSecurityScore(sec: SecurityMetrics): { score: number; cappedByT01: boolean } {
  let raw = 0;
  if (sec.usesHttps && sec.tlsValid) raw += 30;
  if (sec.redirectsHttpToHttps) raw += 15;
  if (sec.hasHsts) raw += 15;
  if (sec.hasCsp) raw += 15;
  if (sec.hasXContentTypeOptions) raw += 10;
  if (sec.hasClickjackingProtection) raw += 10;
  if (sec.hasReferrerPolicy && !sec.hasMixedContent) raw += 5;

  const cappedByT01 = !sec.usesHttps || !sec.tlsValid;
  const finalScore = cappedByT01 ? Math.min(raw, 25) : raw;
  return { score: round2(finalScore), cappedByT01 };
}

/**
 * Calcula Compatibility (carga sin error fatal 40, viewport 20, sin overflow móvil 25, sin errores consola 15).
 */
export function computeCompatibilityScore(comp: CompatibilityMetrics): number {
  let score = 0;
  if (comp.loadedWithoutFatal) score += 40;
  if (comp.hasViewportMeta) score += 20;
  if (comp.noHorizontalOverflowMobile) score += 25;
  if (comp.severeConsoleErrors === 0) score += 15;
  return round2(score);
}

export function classifySemaphore(score: number): SemaphoreLevel {
  if (score >= 90) return 'VERDE';
  if (score >= 50) return 'AMBAR';
  return 'ROJO';
}

/**
 * Integra las 5 dimensiones ISO/IEC 25010:2023 en el índice global 0-100 y aplica Regla de Tope T-02.
 */
export function computeGlobalQualityIndex(params: {
  reachable: boolean;
  accessibility: AccessibilityMetrics;
  performance: PerformanceMetrics;
  reliability: ReliabilityMetrics;
  security: SecurityMetrics;
  compatibility: CompatibilityMetrics;
}): {
  dimensions: DimensionScores;
  globalScore: number;
  semaphore: SemaphoreLevel;
  cappedByT01: boolean;
  cappedByT02: boolean;
} {
  if (!params.reachable) {
    return {
      dimensions: {
        interactionCapability: 0,
        performanceEfficiency: 0,
        reliability: computeReliabilityScore(params.reliability),
        security: 0,
        compatibility: 0,
      },
      globalScore: 0,
      semaphore: 'ROJO',
      cappedByT01: false,
      cappedByT02: true,
    };
  }

  const interactionCapability = computeAccessibilityScore(params.accessibility);
  const performanceEfficiency = computePerformanceScore(params.performance);
  const reliability = computeReliabilityScore(params.reliability);
  const { score: security, cappedByT01 } = computeSecurityScore(params.security);
  const compatibility = computeCompatibilityScore(params.compatibility);

  const globalScore = round2(
    interactionCapability * GLOBAL_WEIGHTS.interactionCapability +
      performanceEfficiency * GLOBAL_WEIGHTS.performanceEfficiency +
      reliability * GLOBAL_WEIGHTS.reliability +
      security * GLOBAL_WEIGHTS.security +
      compatibility * GLOBAL_WEIGHTS.compatibility,
  );

  return {
    dimensions: {
      interactionCapability,
      performanceEfficiency,
      reliability,
      security,
      compatibility,
    },
    globalScore,
    semaphore: classifySemaphore(globalScore),
    cappedByT01,
    cappedByT02: false,
  };
}
