import { randomUUID } from 'node:crypto';
import { Browser } from 'playwright';
import { computeAccessibilityScore, computeGlobalQualityIndex } from '../core/scoring';
import { AuditResult, AvailabilityProbe, KeyPageAuditSummary, PublicEntity } from '../core/types';
import { probeEntityAvailability, summarizeReliability } from './availability';
import {
  BrowserAuditOptions,
  emptyAccessibility,
  emptyCompatibility,
  emptyPerformance,
  runBrowserAudit,
  runSecondaryPageAccessibility,
} from './browserAudit';
import { inspectSecurityPassive, PROJECT_USER_AGENT } from './tlsAndHeaders';

export function parseRobotsDisallow(robotsTxt: string, targetPath: string): boolean {
  const lines = robotsTxt.split(/\r?\n/);
  let appliesToUs = false;

  for (const rawLine of lines) {
    const clean = rawLine.split('#')[0].trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();

    if (lower.startsWith('user-agent:')) {
      const agent = lower.slice('user-agent:'.length).trim();
      appliesToUs = agent === '*' || agent.includes('govquality-pe');
    } else if (appliesToUs && lower.startsWith('disallow:')) {
      const rule = clean.slice('disallow:'.length).trim();
      if (rule === '/') return false;
      if (rule.length > 0 && targetPath.startsWith(rule)) return false;
    }
  }
  return true;
}

export async function checkRobotsAllowsRoot(targetUrl: string): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const parsed = new URL(targetUrl);
    const res = await fetch(`${parsed.origin}/robots.txt`, {
      signal: controller.signal,
      headers: { 'User-Agent': PROJECT_USER_AGENT },
    });
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      return true;
    }
    const text = await res.text();
    return parseRobotsDisallow(text, parsed.pathname || '/');
  } catch {
    return true;
  } finally {
    clearTimeout(timer);
  }
}

export interface AuditRunOptions extends BrowserAuditOptions {
  includeSecondaryPage?: boolean;
}

function buildEmptySecurity(targetUrl: string) {
  return {
    usesHttps: targetUrl.startsWith('https://'),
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
  };
}

async function buildRobotsBlockedAudit(
  entity: PublicEntity,
  previousProbes: AvailabilityProbe[],
  auditId: string,
  executedAt: string,
): Promise<{ audit: AuditResult; probe: AvailabilityProbe }> {
  const probe = await probeEntityAvailability(entity);
  const reliability = summarizeReliability([...previousProbes, probe]);
  const securityEmpty = buildEmptySecurity(entity.url);
  const scoredBlocked = computeGlobalQualityIndex({
    reachable: false,
    accessibility: emptyAccessibility(),
    performance: emptyPerformance(),
    reliability,
    security: securityEmpty,
    compatibility: emptyCompatibility(),
  });
  return {
    probe,
    audit: {
      auditId,
      entityId: entity.id,
      executedAt,
      reachable: false,
      finalUrl: entity.url,
      cappedByT01: scoredBlocked.cappedByT01,
      cappedByT02: scoredBlocked.cappedByT02,
      globalScore: scoredBlocked.globalScore,
      semaphore: scoredBlocked.semaphore,
      dimensions: scoredBlocked.dimensions,
      raw: {
        accessibility: emptyAccessibility(),
        performance: emptyPerformance(),
        reliability,
        security: securityEmpty,
        compatibility: emptyCompatibility(),
      },
      notes: [
        'Auditoría detenida por cortesía ética: robots.txt prohíbe acceso automatizado para esta ruta.',
      ],
    },
  };
}

export async function auditPublicEntity(
  entity: PublicEntity,
  previousProbes: AvailabilityProbe[] = [],
  browser?: Browser,
  options?: AuditRunOptions,
): Promise<{ audit: AuditResult; probe: AvailabilityProbe }> {
  const executedAt = new Date().toISOString();
  const auditId = randomUUID();

  const robotsAllowed = await checkRobotsAllowsRoot(entity.url);
  if (!robotsAllowed) {
    return buildRobotsBlockedAudit(entity, previousProbes, auditId, executedAt);
  }

  const probe = await probeEntityAvailability(entity);
  const reliability = summarizeReliability([...previousProbes, probe]);

  const browserRes = await runBrowserAudit(entity.url, browser, options);
  const notes = [...browserRes.notes];

  const pagesAudited: KeyPageAuditSummary[] = [
    {
      url: browserRes.finalUrl,
      label: 'Página principal',
      violationsCount: browserRes.accessibility.violationsCount,
      accessibilityScore: computeAccessibilityScore(browserRes.accessibility),
    },
  ];

  const secondaryCandidate = entity.keyPagePath
    ? new URL(entity.keyPagePath, browserRes.finalUrl).toString()
    : browserRes.suggestedKeyPageUrl;

  if (options?.includeSecondaryPage && browserRes.reachable && secondaryCandidate) {
    const secPageRes = await runSecondaryPageAccessibility(
      secondaryCandidate,
      browser,
      options.timeoutMs,
    );
    if (secPageRes) {
      pagesAudited.push({
        url: secPageRes.url,
        label: 'Sección clave (Transparencia/Trámites)',
        violationsCount: secPageRes.violationsCount,
        accessibilityScore: computeAccessibilityScore(secPageRes.accessibility),
      });
    }
  }

  const security = browserRes.reachable
    ? await inspectSecurityPassive(
        browserRes.finalUrl,
        browserRes.responseHeaders,
        browserRes.hasMixedContent,
        {
          redirectProbeUrl: entity.url,
          setCookieHeaders: browserRes.setCookieHeaders,
        },
      )
    : buildEmptySecurity(entity.url);

  const scored = computeGlobalQualityIndex({
    reachable: browserRes.reachable,
    accessibility: browserRes.accessibility,
    performance: browserRes.performance,
    reliability,
    security,
    compatibility: browserRes.compatibility,
  });

  return {
    probe,
    audit: {
      auditId,
      entityId: entity.id,
      executedAt,
      reachable: browserRes.reachable,
      finalUrl: browserRes.finalUrl,
      cappedByT01: scored.cappedByT01,
      cappedByT02: scored.cappedByT02,
      globalScore: scored.globalScore,
      semaphore: scored.semaphore,
      dimensions: scored.dimensions,
      raw: {
        accessibility: browserRes.accessibility,
        performance: browserRes.performance,
        reliability,
        security,
        compatibility: browserRes.compatibility,
      },
      pagesAudited,
      notes,
    },
  };
}
