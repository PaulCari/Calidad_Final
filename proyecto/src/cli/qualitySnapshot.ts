import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { resolveDataDir } from '../db/store';

function runBooleanCmd(cmd: string): boolean {
  try {
    execSync(cmd, { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

function parseVulnJson(raw: string): number | null {
  try {
    const parsed = JSON.parse(raw) as {
      metadata?: { vulnerabilities?: { high?: number; critical?: number } };
    };
    const v = parsed.metadata?.vulnerabilities;
    if (!v) return null;
    return (v.high ?? 0) + (v.critical ?? 0);
  } catch {
    return null;
  }
}

function readAuditVulns(): number | null {
  try {
    const raw = execSync('npm audit --json', { stdio: 'pipe' }).toString();
    return parseVulnJson(raw);
  } catch (err) {
    const stdout = (err as { stdout?: Buffer })?.stdout?.toString() ?? '';
    return parseVulnJson(stdout);
  }
}

function readVitestCounts(): { passed: number | null; total: number | null } {
  try {
    const raw = execSync('npx vitest run tests/unit tests/integration --reporter=json', {
      stdio: 'pipe',
    }).toString();
    const parsed = JSON.parse(raw) as {
      numPassedTests?: number;
      numTotalTests?: number;
    };
    return {
      passed: parsed.numPassedTests ?? null,
      total: parsed.numTotalTests ?? null,
    };
  } catch {
    return { passed: null, total: null };
  }
}

function main() {
  const typecheckOk = runBooleanCmd('npm run typecheck');
  const eslintOk = runBooleanCmd('npm run lint');
  const vulnerabilitiesHighOrCritical = readAuditVulns();
  const unitRes = readVitestCounts();

  const snapshot = {
    generatedAt: new Date().toISOString(),
    typecheckOk,
    eslintOk,
    vulnerabilitiesHighOrCritical,
    unitTestsPassed: unitRes.passed,
    unitTestsTotal: unitRes.total,
  };

  const outPath = path.join(resolveDataDir(), 'quality-snapshot.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(snapshot, null, 2), 'utf-8');
  console.log('Snapshot de calidad generado en:', outPath, snapshot);
}

main();
