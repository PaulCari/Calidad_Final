export type EntityCohort = 'arequipa' | 'regiones';
export type EntityLevel = 'gore' | 'provincial' | 'distrital';
export type HostingType = 'propio' | 'gob.pe';
export type SemaphoreLevel = 'VERDE' | 'AMBAR' | 'ROJO';
export type ImpactLevel = 'critical' | 'serious' | 'moderate' | 'minor';

export interface PublicEntity {
  id: string;
  name: string;
  url: string;
  cohort: EntityCohort;
  region: string;
  province?: string;
  level: EntityLevel;
  hostingType: HostingType;
}

export interface AccessibilityViolationSummary {
  id: string;
  impact: ImpactLevel;
  description: string;
  helpUrl: string;
  nodesCount: number;
}

export interface AccessibilityMetrics {
  passesWeighted: number;
  violationsWeighted: number;
  passesCount: number;
  violationsCount: number;
  incompleteCount: number;
  inapplicableCount: number;
  topViolations: AccessibilityViolationSummary[];
}

export interface PerformanceMetrics {
  lcpSec: number | null;
  ttfbSec: number | null;
  cls: number | null;
  pageWeightMb: number | null;
}

export interface ReliabilityMetrics {
  probesTotal: number;
  probesOk: number;
  availabilityPct: number;
  medianLatencyMs: number | null;
  lastStatusCode: number | null;
  errorType: string | null;
}

export interface SecurityMetrics {
  usesHttps: boolean;
  tlsValid: boolean;
  tlsProtocol: string | null;
  tlsDaysRemaining: number | null;
  redirectsHttpToHttps: boolean;
  hasHsts: boolean;
  hasCsp: boolean;
  hasXContentTypeOptions: boolean;
  hasClickjackingProtection: boolean;
  hasReferrerPolicy: boolean;
  hasMixedContent: boolean;
}

export interface CompatibilityMetrics {
  loadedWithoutFatal: boolean;
  hasViewportMeta: boolean;
  noHorizontalOverflowMobile: boolean;
  severeConsoleErrors: number;
  failedRequestsCount: number;
}

export interface DimensionScores {
  interactionCapability: number;
  performanceEfficiency: number;
  reliability: number;
  security: number;
  compatibility: number;
}

export interface AuditResult {
  auditId: string;
  entityId: string;
  executedAt: string;
  reachable: boolean;
  finalUrl: string;
  cappedByT01: boolean;
  cappedByT02: boolean;
  globalScore: number;
  semaphore: SemaphoreLevel;
  dimensions: DimensionScores;
  raw: {
    accessibility: AccessibilityMetrics;
    performance: PerformanceMetrics;
    reliability: ReliabilityMetrics;
    security: SecurityMetrics;
    compatibility: CompatibilityMetrics;
  };
  notes: string[];
}

export interface AvailabilityProbe {
  id?: number;
  entityId: string;
  checkedAt: string;
  ok: boolean;
  statusCode: number | null;
  latencyMs: number | null;
  errorMessage: string | null;
}
