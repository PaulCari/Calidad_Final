import { AvailabilityProbe, PublicEntity, ReliabilityMetrics } from '../core/types';
import { PROJECT_USER_AGENT } from './tlsAndHeaders';

export async function probeEntityAvailability(
  entity: PublicEntity,
  timeoutMs = 10000,
): Promise<AvailabilityProbe> {
  const checkedAt = new Date().toISOString();
  const start = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(entity.url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': PROJECT_USER_AGENT,
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    const latencyMs = Math.round(performance.now() - start);
    const ok = res.status >= 200 && res.status < 400;
    await res.body?.cancel().catch(() => undefined);
    return {
      entityId: entity.id,
      checkedAt,
      ok,
      statusCode: res.status,
      latencyMs,
      errorMessage: ok ? null : `HTTP ${res.status}`,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    const msg = err instanceof Error ? err.message : 'Unknown network error';
    return {
      entityId: entity.id,
      checkedAt,
      ok: false,
      statusCode: null,
      latencyMs,
      errorMessage: msg,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function summarizeReliability(probes: AvailabilityProbe[]): ReliabilityMetrics {
  if (probes.length === 0) {
    return {
      probesTotal: 0,
      probesOk: 0,
      availabilityPct: 0,
      medianLatencyMs: null,
      lastStatusCode: null,
      errorType: 'No probes recorded',
    };
  }

  const probesOk = probes.filter((p) => p.ok).length;
  const availabilityPct = Math.round((probesOk / probes.length) * 10000) / 100;
  const okLatencies = probes
    .filter((p) => p.ok && p.latencyMs !== null)
    .map((p) => p.latencyMs as number)
    .sort((a, b) => a - b);

  let medianLatencyMs: number | null = null;
  if (okLatencies.length > 0) {
    const mid = Math.floor(okLatencies.length / 2);
    medianLatencyMs =
      okLatencies.length % 2 !== 0
        ? okLatencies[mid]
        : Math.round((okLatencies[mid - 1] + okLatencies[mid]) / 2);
  }

  const latest = probes[probes.length - 1];
  return {
    probesTotal: probes.length,
    probesOk,
    availabilityPct,
    medianLatencyMs,
    lastStatusCode: latest.statusCode,
    errorType: latest.errorMessage,
  };
}
