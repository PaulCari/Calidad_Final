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
  keyPagePath?: string;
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
  lighthouseScore?: number | null;
  measurementSource?: 'lighthouse' | 'playwright-cdp';
  runsCount?: number;
  usedLcpFallback?: boolean;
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
  tlsProtocolSecure?: boolean;
  tlsExpiringSoon?: boolean;
  cookiesTotal?: number;
  cookiesSecureCount?: number;
  cookiesHttpOnlyCount?: number;
  cookiesSameSiteCount?: number;
  redirectCheckDetail?: string | null;
}

export interface EngineCompatibilityCheck {
  engine: 'chromium' | 'firefox' | 'webkit';
  available: boolean;
  loaded: boolean;
  hasViewportMeta?: boolean;
  noHorizontalOverflowMobile?: boolean;
  error?: string;
}

export interface CompatibilityMetrics {
  loadedWithoutFatal: boolean;
  hasViewportMeta: boolean;
  noHorizontalOverflowMobile: boolean;
  severeConsoleErrors: number;
  failedRequestsCount: number;
  desktopLoadedWithoutFatal?: boolean;
  noHorizontalOverflowDesktop?: boolean;
  enginesTested?: EngineCompatibilityCheck[];
}

export interface DimensionScores {
  interactionCapability: number;
  performanceEfficiency: number;
  reliability: number;
  security: number;
  compatibility: number;
}

export interface KeyPageAuditSummary {
  url: string;
  label: string;
  violationsCount: number;
  accessibilityScore: number;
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
  pagesAudited?: KeyPageAuditSummary[];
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

export interface EntityRowItem {
  entity: PublicEntity;
  latestAudit: AuditResult | null;
}

export interface DashboardSummary {
  totalEntities: number;
  totalAudited: number;
  globalAverage: number;
  arequipaAverage: number;
  regionesAverage: number;
  gobPeAverage: number;
  propioAverage: number;
  effectiveGobPeAverage: number;
  effectivePropioAverage: number;
  effectiveGobPeCount: number;
  effectivePropioCount: number;
  semaphoreCounts: {
    VERDE: number;
    AMBAR: number;
    ROJO: number;
  };
}
