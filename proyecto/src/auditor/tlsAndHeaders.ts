import tls from 'node:tls';
import { SecurityMetrics } from '../core/types';

export const PROJECT_USER_AGENT =
  'GovQuality-PE/1.0 (+UNSA-CalidadSoftware; passive-academic-audit)';

export interface SecurityHeaderInspectionInput {
  finalUrl: string;
  headers: Record<string, string>;
  tlsValid: boolean;
  tlsProtocol: string | null;
  tlsDaysRemaining: number | null;
  redirectsHttpToHttps: boolean;
  hasMixedContent: boolean;
}

/**
 * Evalúa puramente las cabeceras y flags de seguridad pasiva (fácil de probar unitariamente en TC-03).
 */
export function evaluateSecurityHeaders(input: SecurityHeaderInspectionInput): SecurityMetrics {
  const normalized: Record<string, string> = {};
  for (const [key, val] of Object.entries(input.headers)) {
    normalized[key.toLowerCase()] = val;
  }

  const usesHttps = input.finalUrl.startsWith('https://');
  const csp = normalized['content-security-policy'] ?? '';
  const xFrame = normalized['x-frame-options'] ?? '';

  return {
    usesHttps,
    tlsValid: input.tlsValid,
    tlsProtocol: input.tlsProtocol,
    tlsDaysRemaining: input.tlsDaysRemaining,
    redirectsHttpToHttps: input.redirectsHttpToHttps,
    hasHsts: Boolean(normalized['strict-transport-security']),
    hasCsp: Boolean(csp),
    hasXContentTypeOptions:
      (normalized['x-content-type-options'] ?? '').toLowerCase().includes('nosniff'),
    hasClickjackingProtection:
      Boolean(xFrame) || csp.toLowerCase().includes('frame-ancestors'),
    hasReferrerPolicy: Boolean(normalized['referrer-policy']),
    hasMixedContent: input.hasMixedContent,
  };
}

function inspectTlsSocket(
  hostname: string,
  port = 443,
  timeoutMs = 8000,
): Promise<{ valid: boolean; protocol: string | null; daysRemaining: number | null }> {
  return new Promise((resolve) => {
    const socket = tls.connect(
      {
        host: hostname,
        port,
        servername: hostname,
        rejectUnauthorized: true,
        timeout: timeoutMs,
      },
      () => {
        const cert = socket.getPeerCertificate();
        const protocol = socket.getProtocol() ?? null;
        let daysRemaining: number | null = null;
        if (cert && cert.valid_to) {
          const expiresMs = Date.parse(cert.valid_to);
          if (!Number.isNaN(expiresMs)) {
            daysRemaining = Math.floor((expiresMs - Date.now()) / (1000 * 60 * 60 * 24));
          }
        }
        const valid = socket.authorized && (daysRemaining === null || daysRemaining >= 0);
        socket.end();
        resolve({ valid, protocol, daysRemaining });
      },
    );

    socket.on('error', () => {
      socket.destroy();
      resolve({ valid: false, protocol: null, daysRemaining: null });
    });

    socket.on('timeout', () => {
      socket.destroy();
      resolve({ valid: false, protocol: null, daysRemaining: null });
    });
  });
}

async function checkHttpRedirect(targetUrl: string): Promise<boolean> {
  try {
    const parsed = new URL(targetUrl);
    const httpUrl = `http://${parsed.hostname}${parsed.pathname}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(httpUrl, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: { 'User-Agent': PROJECT_USER_AGENT },
    });
    clearTimeout(timer);
    await res.body?.cancel().catch(() => undefined);
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location') ?? '';
      return location.startsWith('https://');
    }
    return false;
  } catch {
    return false;
  }
}

export async function inspectSecurityPassive(
  targetUrl: string,
  responseHeaders: Record<string, string>,
  hasMixedContent: boolean,
): Promise<SecurityMetrics> {
  const parsed = new URL(targetUrl);
  const isHttps = parsed.protocol === 'https:';

  const tlsInfo = isHttps
    ? await inspectTlsSocket(parsed.hostname, Number(parsed.port || 443))
    : { valid: false, protocol: null, daysRemaining: null };

  const redirectsHttpToHttps = await checkHttpRedirect(targetUrl);

  return evaluateSecurityHeaders({
    finalUrl: targetUrl,
    headers: responseHeaders,
    tlsValid: tlsInfo.valid,
    tlsProtocol: tlsInfo.protocol,
    tlsDaysRemaining: tlsInfo.daysRemaining,
    redirectsHttpToHttps,
    hasMixedContent,
  });
}
