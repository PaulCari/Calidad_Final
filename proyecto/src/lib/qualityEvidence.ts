import fs from 'node:fs';
import path from 'node:path';
import { computeSensitivityAnalysis, SensitivitySummary } from '@/core/scoring';
import { QualityStore, resolveDataDir } from '@/db/store';

export interface ParsedJUnitRun {
  runName: string;
  available: boolean;
  timestamp: string | null;
  totalTimeSec: number | null;
  tests: number;
  failures: number;
  errors: number;
  cases: Array<{ name: string; timeSec: number }>;
}

export interface CoverageSummaryData {
  available: boolean;
  linesPct: number | null;
  statementsPct: number | null;
  functionsPct: number | null;
  branchesPct: number | null;
}

export interface QualitySnapshotData {
  generatedAt: string | null;
  typecheckOk: boolean | null;
  eslintOk: boolean | null;
  vulnerabilitiesHighOrCritical: number | null;
  unitTestsPassed: number | null;
  unitTestsTotal: number | null;
}

function parseXmlAttr(tag: string, attr: string): string | null {
  const m = tag.match(new RegExp(`${attr}="([^"]*)"`));
  return m ? m[1] : null;
}

export function loadE2ERunSummaries(baseDir = process.cwd()): ParsedJUnitRun[] {
  const runs = ['corrida-01', 'corrida-02', 'corrida-03'];
  return runs.map((runName) => {
    const xmlPath = path.join(baseDir, 'evidencias', runName, 'resultados.xml');
    if (!fs.existsSync(xmlPath)) {
      return {
        runName,
        available: false,
        timestamp: null,
        totalTimeSec: null,
        tests: 0,
        failures: 0,
        errors: 0,
        cases: [],
      };
    }

    const xml = fs.readFileSync(xmlPath, 'utf-8');
    const rootTag = xml.match(/<testsuites[^>]*>/)?.[0] ?? '';
    const suiteTag = xml.match(/<testsuite[^>]*>/)?.[0] ?? '';
    const caseTags = xml.match(/<testcase\b[^>]*>/g) ?? [];

    return {
      runName,
      available: true,
      timestamp: parseXmlAttr(suiteTag, 'timestamp'),
      totalTimeSec: Number(parseXmlAttr(rootTag, 'time') ?? parseXmlAttr(suiteTag, 'time') ?? 0),
      tests: Number(parseXmlAttr(suiteTag, 'tests') ?? 0),
      failures: Number(parseXmlAttr(suiteTag, 'failures') ?? 0),
      errors: Number(parseXmlAttr(suiteTag, 'errors') ?? 0),
      cases: caseTags.map((tag) => ({
        name: parseXmlAttr(tag, 'name') ?? 'testcase',
        timeSec: Number(parseXmlAttr(tag, 'time') ?? 0),
      })),
    };
  });
}

interface RawCoverageTotal {
  lines?: { pct?: number };
  statements?: { pct?: number };
  functions?: { pct?: number };
  branches?: { pct?: number };
}

function emptyCoverage(): CoverageSummaryData {
  return {
    available: false,
    linesPct: null,
    statementsPct: null,
    functionsPct: null,
    branchesPct: null,
  };
}

export function loadCoverageSummary(baseDir = process.cwd()): CoverageSummaryData {
  const covPath = path.join(baseDir, 'coverage', 'coverage-summary.json');
  if (!fs.existsSync(covPath)) {
    return emptyCoverage();
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(covPath, 'utf-8')) as { total?: RawCoverageTotal };
    const t = parsed.total;
    if (!t) return emptyCoverage();
    return {
      available: true,
      linesPct: t.lines?.pct ?? null,
      statementsPct: t.statements?.pct ?? null,
      functionsPct: t.functions?.pct ?? null,
      branchesPct: t.branches?.pct ?? null,
    };
  } catch {
    return emptyCoverage();
  }
}

export function loadQualitySnapshot(baseDir = process.cwd()): QualitySnapshotData {
  const snapPath = path.join(resolveDataDir(), 'quality-snapshot.json');
  const fallbackPath = path.join(baseDir, 'data', 'quality-snapshot.json');
  const target = fs.existsSync(snapPath) ? snapPath : fallbackPath;
  if (!fs.existsSync(target)) {
    return {
      generatedAt: null,
      typecheckOk: null,
      eslintOk: null,
      vulnerabilitiesHighOrCritical: null,
      unitTestsPassed: null,
      unitTestsTotal: null,
    };
  }

  try {
    return JSON.parse(fs.readFileSync(target, 'utf-8')) as QualitySnapshotData;
  } catch {
    return {
      generatedAt: null,
      typecheckOk: null,
      eslintOk: null,
      vulnerabilitiesHighOrCritical: null,
      unitTestsPassed: null,
      unitTestsTotal: null,
    };
  }
}

export function loadLiveSensitivity(): SensitivitySummary {
  const store = new QualityStore();
  try {
    const audited = store
      .getLatestAudits()
      .filter((x) => x.latestAudit !== null)
      .map((x) => ({ entityId: x.entity.id, audit: x.latestAudit! }));
    return computeSensitivityAnalysis(audited);
  } finally {
    store.close();
  }
}
