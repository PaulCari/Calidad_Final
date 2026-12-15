import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { summarizeReliability } from '../../src/auditor/availability';
import { medianOf } from '../../src/auditor/lighthouseRunner';
import { checkRobotsAllowsRoot, parseRobotsDisallow } from '../../src/auditor/runAudit';
import { checkHttpRedirect, inspectSetCookieHeaders } from '../../src/auditor/tlsAndHeaders';

let server: http.Server;
let baseUrl: string;

beforeAll(async () => {
  server = http.createServer((req, res) => {
    if (req.url === '/robots.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('User-agent: *\nDisallow: /privado\n');
      return;
    }
    if (req.url === '/redir') {
      res.writeHead(301, { Location: 'https://www.gob.pe/' });
      res.end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
  });

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr !== 'string') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('TC-03 / TC-05: Cookies, robots.txt, redirección HTTP y medianas', () => {
  it('analiza flags Secure, HttpOnly y SameSite en Set-Cookie', () => {
    const res = inspectSetCookieHeaders([
      'session=xyz; Path=/; Secure; HttpOnly; SameSite=Strict',
      'prefs=1; Path=/',
    ]);
    expect(res.total).toBe(2);
    expect(res.secureCount).toBe(1);
    expect(res.httpOnlyCount).toBe(1);
    expect(res.sameSiteCount).toBe(1);
  });

  it('evalúa reglas Disallow de robots.txt con ética', async () => {
    expect(parseRobotsDisallow('User-agent: *\nDisallow: /\n', '/')).toBe(false);
    expect(parseRobotsDisallow('User-agent: *\nDisallow: /admin\n', '/inicio')).toBe(true);
    expect(await checkRobotsAllowsRoot(`${baseUrl}/inicio`)).toBe(true);
    expect(await checkRobotsAllowsRoot(`${baseUrl}/privado`)).toBe(false);
  });

  it('detecta redirección HTTP a HTTPS y no-redirección', async () => {
    const okRedir = await checkHttpRedirect(`${baseUrl}/redir`);
    expect(okRedir.redirectsHttpToHttps).toBe(true);
    const noRedir = await checkHttpRedirect(`${baseUrl}/inicio`);
    expect(noRedir.redirectsHttpToHttps).toBe(false);
  });

  it('calcula medianas y resumen de fiabilidad correctamente', () => {
    expect(medianOf([])).toBeNull();
    expect(medianOf([1.2, 3.4, 2.1])).toBe(2.1);
    expect(medianOf([1.0, 2.0, 3.0, 4.0])).toBe(2.5);

    expect(summarizeReliability([]).errorType).toBe('No probes recorded');
    const summary = summarizeReliability([
      { entityId: 'e', checkedAt: 't1', ok: true, statusCode: 200, latencyMs: 100, errorMessage: null },
      { entityId: 'e', checkedAt: 't2', ok: true, statusCode: 200, latencyMs: 300, errorMessage: null },
    ]);
    expect(summary.availabilityPct).toBe(100);
    expect(summary.medianLatencyMs).toBe(200);
  });
});
