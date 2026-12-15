import { randomUUID } from 'node:crypto';
import { Browser } from 'playwright';
import { computeGlobalQualityIndex } from '../core/scoring';
import { AuditResult, AvailabilityProbe, PublicEntity } from '../core/types';
import { probeEntityAvailability, summarizeReliability } from './availability';
import { runBrowserAudit } from './browserAudit';
import { inspectSecurityPassive, PROJECT_USER_AGENT } from './tlsAndHeaders';

async function checkRobotsAllowsRoot(targetUrl: string): Promise<boolean> {
  try {
    const parsed = new URL(targetUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${parsed.origin}/robots.txt`, {
      signal: controller.signal,
      headers: { 'User-Agent': PROJECT_USER_AGENT },
    });
    clearTimeout(timer);
    if (!res.ok) return true;
    const text = await res.text();
    const lines = text.split(/\r?\n/).map((l) => l.trim().toLowerCase());
    let inWildcard = false;
    for (const line of lines) {
      if (line.startsWith('user-agent:')) {
        inWildcard = line.includes('*');
      } else if (inWildcard && line === 'disallow: /') {
        return false;
      }
    }
    return true;
  } catch {
    return true;
  }
}

export async function auditPublicEntity(
  entity: PublicEntity,
  previousProbes: AvailabilityProbe[] = [],
  browser?: Browser,
): Promise<{ audit: AuditResult; probe: AvailabilityProbe }> {
  const executedAt = new Date().toISOString();
  const auditId = randomUUID();
  const notes: string[] = [];

  const robotsAllowed = await checkRobotsAllowsRoot(entity.url);
  if (!robotsAllowed) {
    notes.push('robots.txt contiene Disallow: / para User-agent *; se registra como observación ética.');
  }

  // 1. Sondeo liviano de disponibilidad
  const probe = await probeEntityAvailability(entity);
  const allProbes = [...previousProbes, probe];
  const reliability = summarizeReliability(allProbes);

  // 2. Auditoría en navegador headless (WCAG 2.2 + Rendimiento + Compatibilidad)
  const browserRes = await runBrowserAudit(entity.url, browser);
  notes.push(...browserRes.notes);

  // 3. Inspección pasiva TLS / Cabeceras HTTP
  const security = browserRes.reachable
    ? await inspectSecurityPassive(
        browserRes.finalUrl,
        browserRes.responseHeaders,
        browserRes.hasMixedContent,
      )
    : {
        usesHttps: entity.url.startsWith('https://'),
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

  // 4. Cálculo GQM y Reglas de Tope (T-01 y T-02)
  const scored = computeGlobalQualityIndex({
    reachable: browserRes.reachable,
    accessibility: browserRes.accessibility,
    performance: browserRes.performance,
    reliability,
    security,
    compatibility: browserRes.compatibility,
  });

  const audit: AuditResult = {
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
    notes,
  };

  return { audit, probe };
}
