import {
  AccessibilityMetrics,
  AuditResult,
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
  performanceEfficiency: 0.2,
  reliability: 0.2,
  security: 0.2,
  compatibility: 0.15,
} as const;

export const IMPACT_WEIGHTS: Record<ImpactLevel, number> = {
  critical: 4,
  serious: 3,
  moderate: 2,
  minor: 1,
};

const SECURE_TLS_PROTOCOLS = new Set(['TLSv1.2', 'TLSv1.3']);

export function round2(value: number): number {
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

  return round2(lcpScore * 0.35 + ttfbScore * 0.25 + clsScore * 0.2 + weightScore * 0.2);
}

/**
 * Calcula Reliability (Disponibilidad 70%, Latencia mediana 30%).
 */
export function computeReliabilityScore(rel: ReliabilityMetrics): number {
  const dispScore = normalizeHigherBetter(rel.availabilityPct, 99.5, 80.0);
  const latScore =
    rel.availabilityPct > 0 ? normalizeLowerBetter(rel.medianLatencyMs, 500, 4000) : 0;
  return round2(dispScore * 0.7 + latScore * 0.3);
}

export function isTlsProtocolAllowed(protocol: string | null): boolean {
  if (!protocol) return true; // Solo penalizar explícitamente cuando se detecta protocolo legado conocido
  return SECURE_TLS_PROTOCOLS.has(protocol);
}

/**
 * Calcula Security (higiene pasiva observable) y aplica Regla de Tope T-01:
 * Si no usa HTTPS, el certificado TLS es inválido o usa protocolo TLS legado (< 1.2), el puntaje máximo es 25.
 */
export function computeSecurityScore(sec: SecurityMetrics): { score: number; cappedByT01: boolean } {
  const protocolOk = isTlsProtocolAllowed(sec.tlsProtocol);
  let raw = 0;
  if (sec.usesHttps && sec.tlsValid && protocolOk) raw += 30;
  if (sec.redirectsHttpToHttps) raw += 15;
  if (sec.hasHsts) raw += 15;
  if (sec.hasCsp) raw += 15;
  if (sec.hasXContentTypeOptions) raw += 10;
  if (sec.hasClickjackingProtection) raw += 10;
  if (sec.hasReferrerPolicy) raw += 5;
  if (sec.hasMixedContent) raw = Math.max(0, raw - 10);

  const cappedByT01 = !sec.usesHttps || !sec.tlsValid || !protocolOk;
  const finalScore = cappedByT01 ? Math.min(raw, 25) : raw;
  return { score: round2(finalScore), cappedByT01 };
}

function computeConsoleAndResourcePoints(comp: CompatibilityMetrics): number {
  if (comp.severeConsoleErrors > 0) return 0;
  if (comp.failedRequestsCount === 0) return 15;
  if (comp.failedRequestsCount < 5) return 8;
  return 0;
}

/**
 * Calcula Compatibility: carga sin error fatal (40), viewport (20), sin overflow móvil/escritorio (25)
 * y ausencia de errores graves de consola JS o recursos fallidos (15).
 */
export function computeCompatibilityScore(comp: CompatibilityMetrics): number {
  let score = 0;
  if (comp.loadedWithoutFatal) {
    score += comp.desktopLoadedWithoutFatal === false ? 30 : 40;
  }
  if (comp.hasViewportMeta) score += 20;
  if (comp.noHorizontalOverflowMobile) {
    score += comp.noHorizontalOverflowDesktop === false ? 20 : 25;
  }
  score += computeConsoleAndResourcePoints(comp);
  return round2(score);
}

export function classifySemaphore(score: number): SemaphoreLevel {
  if (score >= 90) return 'VERDE';
  if (score >= 50) return 'AMBAR';
  return 'ROJO';
}

export function computeWeightedAverage(
  dims: DimensionScores,
  weights: Record<keyof DimensionScores, number> = GLOBAL_WEIGHTS,
): number {
  return round2(
    dims.interactionCapability * weights.interactionCapability +
      dims.performanceEfficiency * weights.performanceEfficiency +
      dims.reliability * weights.reliability +
      dims.security * weights.security +
      dims.compatibility * weights.compatibility,
  );
}

/**
 * Alternativa metodológica no compensatoria (promedio geométrico ponderado) recomendada en la guía.
 */
export function computeWeightedGeometricMean(
  dims: DimensionScores,
  weights: Record<keyof DimensionScores, number> = GLOBAL_WEIGHTS,
): number {
  const keys: Array<keyof DimensionScores> = [
    'interactionCapability',
    'performanceEfficiency',
    'reliability',
    'security',
    'compatibility',
  ];
  let logSum = 0;
  for (const key of keys) {
    const val = Math.max(1, dims[key]); // Piso 1 para evitar log(0) y castigar severamente debilidades
    logSum += weights[key] * Math.log(val);
  }
  return round2(Math.exp(logSum));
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

  const dimensions: DimensionScores = {
    interactionCapability,
    performanceEfficiency,
    reliability,
    security,
    compatibility,
  };

  const globalScore = computeWeightedAverage(dimensions);

  return {
    dimensions,
    globalScore,
    semaphore: classifySemaphore(globalScore),
    cappedByT01,
    cappedByT02: false,
  };
}

export interface SensitivityScenarioRow {
  entityId: string;
  baselineScore: number;
  equalWeightsScore: number;
  accessibilityPriorityScore: number;
  geometricMeanScore: number;
  maxDelta: number;
}

export interface SensitivitySummary {
  entitiesCount: number;
  baselineAvg: number;
  equalWeightsAvg: number;
  accessibilityPriorityAvg: number;
  geometricMeanAvg: number;
  meanAbsDeltaEqual: number;
  meanAbsDeltaGeometric: number;
  rows: SensitivityScenarioRow[];
}

export function computeSensitivityAnalysis(
  audits: Array<{ entityId: string; audit: AuditResult }>,
): SensitivitySummary {
  const equalWeights: Record<keyof DimensionScores, number> = {
    interactionCapability: 0.2,
    performanceEfficiency: 0.2,
    reliability: 0.2,
    security: 0.2,
    compatibility: 0.2,
  };
  const accPriorityWeights: Record<keyof DimensionScores, number> = {
    interactionCapability: 0.35,
    performanceEfficiency: 0.2,
    reliability: 0.15,
    security: 0.15,
    compatibility: 0.15,
  };

  const rows: SensitivityScenarioRow[] = audits.map(({ entityId, audit }) => {
    if (!audit.reachable) {
      return {
        entityId,
        baselineScore: 0,
        equalWeightsScore: 0,
        accessibilityPriorityScore: 0,
        geometricMeanScore: 0,
        maxDelta: 0,
      };
    }
    const baselineScore = computeWeightedAverage(audit.dimensions);
    const equalWeightsScore = computeWeightedAverage(audit.dimensions, equalWeights);
    const accessibilityPriorityScore = computeWeightedAverage(audit.dimensions, accPriorityWeights);
    const geometricMeanScore = computeWeightedGeometricMean(audit.dimensions);
    const maxDelta = round2(
      Math.max(
        Math.abs(baselineScore - equalWeightsScore),
        Math.abs(baselineScore - accessibilityPriorityScore),
        Math.abs(baselineScore - geometricMeanScore),
      ),
    );
    return {
      entityId,
      baselineScore,
      equalWeightsScore,
      accessibilityPriorityScore,
      geometricMeanScore,
      maxDelta,
    };
  });

  const mean = (vals: number[]) =>
    vals.length === 0 ? 0 : round2(vals.reduce((a, b) => a + b, 0) / vals.length);

  return {
    entitiesCount: rows.length,
    baselineAvg: mean(rows.map((r) => r.baselineScore)),
    equalWeightsAvg: mean(rows.map((r) => r.equalWeightsScore)),
    accessibilityPriorityAvg: mean(rows.map((r) => r.accessibilityPriorityScore)),
    geometricMeanAvg: mean(rows.map((r) => r.geometricMeanScore)),
    meanAbsDeltaEqual: mean(rows.map((r) => Math.abs(r.baselineScore - r.equalWeightsScore))),
    meanAbsDeltaGeometric: mean(rows.map((r) => Math.abs(r.baselineScore - r.geometricMeanScore))),
    rows,
  };
}
