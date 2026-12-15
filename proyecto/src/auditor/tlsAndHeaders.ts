import tls from 'node:tls';
import { SecurityMetrics } from '../core/types';

export const PROJECT_USER_AGENT =
  'GovQuality-PE/1.0 (+UNSA-EPIS-CalidadSoftware; mailto:pcaril@unsa.edu.pe; passive-academic-audit)';

export interface CookieSecuritySummary {
  total: number;
  secureCount: number;
  httpOnlyCount: number;
  sameSiteCount: number;
}

export interface SecurityHeaderInspectionInput {
  finalUrl: string;
  headers: Record<string, string>;
  tlsValid: boolean;
  tlsProtocol: string | null;
  tlsDaysRemaining: number | null;
  redirectsHttpToHttps: boolean;
  hasMixedContent: boolean;
  setCookieHeaders?: string[];
  redirectCheckDetail?: string | null;
}

export function inspectSetCookieHeaders(setCookies: string[] = []): CookieSecuritySummary {
  let secureCount = 0;
  let httpOnlyCount = 0;
  let sameSiteCount = 0;

  for (const raw of setCookies) {
    const lower = raw.toLowerCase();
    if (/(?:^|;)\s*secure(?:\s*;|$)/.test(lower)) secureCount += 1;
    if (/(?:^|;)\s*httponly(?:\s*;|$)/.test(lower)) httpOnlyCount += 1;
    if (/(?:^|;)\s*samesite\s*=\s*(lax|strict|none)/.test(lower)) sameSiteCount += 1;
  }

  return {
    total: setCookies.length,
    secureCount,
    httpOnlyCount,
    sameSiteCount,
  };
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
  const cookieSummary = inspectSetCookieHeaders(input.setCookieHeaders);
  const tlsProtocolSecure = input.tlsProtocol
    ? input.tlsProtocol === 'TLSv1.2' || input.tlsProtocol === 'TLSv1.3'
    : undefined;
  const tlsExpiringSoon =
    input.tlsDaysRemaining !== null ? input.tlsDaysRemaining < 15 : undefined;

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
    tlsProtocolSecure,
    tlsExpiringSoon,
    cookiesTotal: cookieSummary.total,
    cookiesSecureCount: cookieSummary.secureCount,
    cookiesHttpOnlyCount: cookieSummary.httpOnlyCount,
    cookiesSameSiteCount: cookieSummary.sameSiteCount,
    redirectCheckDetail: input.redirectCheckDetail ?? null,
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

async function fetchManualRedirectHop(url: string): Promise<{ status: number; location: string | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: { 'User-Agent': PROJECT_USER_AGENT },
    });
    await res.body?.cancel().catch(() => undefined);
    return { status: res.status, location: res.headers.get('location') };
  } finally {
    clearTimeout(timer);
  }
}

export async function checkHttpRedirect(
  targetUrl: string,
): Promise<{ redirectsHttpToHttps: boolean; detail: string }> {
  try {
    const parsed = new URL(targetUrl);
    const portSuffix = parsed.protocol === 'http:' && parsed.port ? `:${parsed.port}` : '';
    let currentUrl = `http://${parsed.hostname}${portSuffix}${parsed.pathname}${parsed.search}`;

    for (let hop = 0; hop < 3; hop += 1) {
      const { status, location } = await fetchManualRedirectHop(currentUrl);
      if (status < 300 || status >= 400 || !location) {
        return { redirectsHttpToHttps: false, detail: `HTTP ${status} sin redirección` };
      }
      const nextUrl = new URL(location, currentUrl).toString();
      if (nextUrl.toLowerCase().startsWith('https://')) {
        return { redirectsHttpToHttps: true, detail: `HTTP ${status} -> HTTPS` };
      }
      currentUrl = nextUrl;
    }

    return { redirectsHttpToHttps: false, detail: 'Excedió 3 saltos HTTP sin HTTPS' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error de red en puerto 80';
    return { redirectsHttpToHttps: false, detail: msg };
  }
}

export async function inspectSecurityPassive(
  targetUrl: string,
  responseHeaders: Record<string, string>,
  hasMixedContent: boolean,
  options?: {
    redirectProbeUrl?: string;
    setCookieHeaders?: string[];
  },
): Promise<SecurityMetrics> {
  const parsed = new URL(targetUrl);
  const isHttps = parsed.protocol === 'https:';

  const tlsInfo = isHttps
    ? await inspectTlsSocket(parsed.hostname, Number(parsed.port || 443))
    : { valid: false, protocol: null, daysRemaining: null };

  const redirectRes = await checkHttpRedirect(options?.redirectProbeUrl ?? targetUrl);

  return evaluateSecurityHeaders({
    finalUrl: targetUrl,
    headers: responseHeaders,
    tlsValid: tlsInfo.valid,
    tlsProtocol: tlsInfo.protocol,
    tlsDaysRemaining: tlsInfo.daysRemaining,
    redirectsHttpToHttps: redirectRes.redirectsHttpToHttps,
    hasMixedContent,
    setCookieHeaders: options?.setCookieHeaders,
    redirectCheckDetail: redirectRes.detail,
  });
}
