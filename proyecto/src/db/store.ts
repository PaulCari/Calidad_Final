import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { PILOT_ENTITIES } from '../core/entities';
import { AuditResult, AvailabilityProbe, PublicEntity } from '../core/types';

export function resolveDataDir(customBaseDir?: string): string {
  return customBaseDir ?? process.env.GOVQUALITY_DATA_DIR ?? path.join(process.cwd(), 'data');
}

export class QualityStore {
  private db: DatabaseSync;
  private rawDir: string;

  constructor(baseDir?: string) {
    const dataDir = resolveDataDir(baseDir);
    this.rawDir = path.join(dataDir, 'raw');
    fs.mkdirSync(this.rawDir, { recursive: true });
    const dbPath = path.join(dataDir, 'govquality.sqlite');
    this.db = new DatabaseSync(dbPath);
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS entities (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        cohort TEXT NOT NULL,
        region TEXT NOT NULL,
        province TEXT,
        level TEXT NOT NULL,
        hosting_type TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS availability_probes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entity_id TEXT NOT NULL,
        checked_at TEXT NOT NULL,
        ok INTEGER NOT NULL,
        status_code INTEGER,
        latency_ms INTEGER,
        error_message TEXT
      );

      CREATE TABLE IF NOT EXISTS audits (
        audit_id TEXT PRIMARY KEY,
        entity_id TEXT NOT NULL,
        executed_at TEXT NOT NULL,
        reachable INTEGER NOT NULL,
        final_url TEXT NOT NULL,
        capped_by_t01 INTEGER NOT NULL,
        capped_by_t02 INTEGER NOT NULL,
        global_score REAL NOT NULL,
        semaphore TEXT NOT NULL,
        dim_interaction REAL NOT NULL,
        dim_performance REAL NOT NULL,
        dim_reliability REAL NOT NULL,
        dim_security REAL NOT NULL,
        dim_compatibility REAL NOT NULL,
        raw_json TEXT NOT NULL
      );
    `);
  }

  seedEntities(entities: PublicEntity[] = PILOT_ENTITIES): void {
    const stmt = this.db.prepare(`
      INSERT INTO entities (id, name, url, cohort, region, province, level, hosting_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        url = excluded.url,
        cohort = excluded.cohort,
        region = excluded.region,
        province = excluded.province,
        level = excluded.level,
        hosting_type = excluded.hosting_type
    `);

    for (const e of entities) {
      stmt.run(
        e.id,
        e.name,
        e.url,
        e.cohort,
        e.region,
        e.province ?? null,
        e.level,
        e.hostingType,
      );
    }
  }

  seedEntitiesIfEmpty(entities: PublicEntity[] = PILOT_ENTITIES): void {
    const row = this.db.prepare('SELECT COUNT(*) as total FROM entities').get() as {
      total: number;
    };
    if (row.total === 0) {
      this.seedEntities(entities);
    }
  }

  getEntities(): PublicEntity[] {
    const rows = this.db
      .prepare(
        'SELECT id, name, url, cohort, region, province, level, hosting_type FROM entities ORDER BY cohort, region, name',
      )
      .all() as Array<{
      id: string;
      name: string;
      url: string;
      cohort: PublicEntity['cohort'];
      region: string;
      province: string | null;
      level: PublicEntity['level'];
      hosting_type: PublicEntity['hostingType'];
    }>;

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      url: r.url,
      cohort: r.cohort,
      region: r.region,
      province: r.province ?? undefined,
      level: r.level,
      hostingType: r.hosting_type,
    }));
  }

  saveProbe(probe: AvailabilityProbe): void {
    this.db
      .prepare(
        `INSERT INTO availability_probes (entity_id, checked_at, ok, status_code, latency_ms, error_message)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        probe.entityId,
        probe.checkedAt,
        probe.ok ? 1 : 0,
        probe.statusCode,
        probe.latencyMs,
        probe.errorMessage,
      );
  }

  getProbesForEntity(entityId: string): AvailabilityProbe[] {
    const rows = this.db
      .prepare(
        `SELECT id, entity_id, checked_at, ok, status_code, latency_ms, error_message
         FROM availability_probes WHERE entity_id = ? ORDER BY checked_at ASC`,
      )
      .all(entityId) as Array<{
      id: number;
      entity_id: string;
      checked_at: string;
      ok: number;
      status_code: number | null;
      latency_ms: number | null;
      error_message: string | null;
    }>;

    return rows.map((r) => ({
      id: r.id,
      entityId: r.entity_id,
      checkedAt: r.checked_at,
      ok: r.ok === 1,
      statusCode: r.status_code,
      latencyMs: r.latency_ms,
      errorMessage: r.error_message,
    }));
  }

  saveAudit(audit: AuditResult): void {
    const rawJson = JSON.stringify(audit, null, 2);
    this.db
      .prepare(
        `INSERT INTO audits (
          audit_id, entity_id, executed_at, reachable, final_url,
          capped_by_t01, capped_by_t02, global_score, semaphore,
          dim_interaction, dim_performance, dim_reliability, dim_security, dim_compatibility,
          raw_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        audit.auditId,
        audit.entityId,
        audit.executedAt,
        audit.reachable ? 1 : 0,
        audit.finalUrl,
        audit.cappedByT01 ? 1 : 0,
        audit.cappedByT02 ? 1 : 0,
        audit.globalScore,
        audit.semaphore,
        audit.dimensions.interactionCapability,
        audit.dimensions.performanceEfficiency,
        audit.dimensions.reliability,
        audit.dimensions.security,
        audit.dimensions.compatibility,
        rawJson,
      );

    // Respaldo JSON crudo por entidad y ejecución para trazabilidad y recálculo
    const safeTs = audit.executedAt.replace(/[:.]/g, '-');
    fs.writeFileSync(path.join(this.rawDir, `${audit.entityId}_${safeTs}.json`), rawJson, 'utf-8');
  }

  getLatestAudits(): Array<{ entity: PublicEntity; latestAudit: AuditResult | null }> {
    const entities = this.getEntities();
    const stmt = this.db.prepare(
      `SELECT raw_json FROM audits WHERE entity_id = ? ORDER BY executed_at DESC LIMIT 1`,
    );

    return entities.map((entity) => {
      const row = stmt.get(entity.id) as { raw_json: string } | undefined;
      return {
        entity,
        latestAudit: row ? (JSON.parse(row.raw_json) as AuditResult) : null,
      };
    });
  }

  getAuditHistoryForEntity(entityId: string): AuditResult[] {
    const rows = this.db
      .prepare(`SELECT raw_json FROM audits WHERE entity_id = ? ORDER BY executed_at DESC LIMIT 20`)
      .all(entityId) as Array<{ raw_json: string }>;
    return rows.map((r) => JSON.parse(r.raw_json) as AuditResult);
  }

  removeAuditsByTimestampPrefixes(prefixes: string[]): { dbDeleted: number; filesDeleted: number } {
    let dbDeleted = 0;
    let filesDeleted = 0;

    for (const prefix of prefixes) {
      const rows = this.db
        .prepare(`SELECT audit_id, entity_id, executed_at FROM audits WHERE executed_at LIKE ?`)
        .all(`${prefix}%`) as Array<{ audit_id: string; entity_id: string; executed_at: string }>;

      const delStmt = this.db.prepare(`DELETE FROM audits WHERE audit_id = ?`);
      for (const row of rows) {
        delStmt.run(row.audit_id);
        dbDeleted += 1;
        const safeTs = row.executed_at.replace(/[:.]/g, '-');
        const jsonPath = path.join(this.rawDir, `${row.entity_id}_${safeTs}.json`);
        if (fs.existsSync(jsonPath)) {
          fs.unlinkSync(jsonPath);
          filesDeleted += 1;
        }
      }
    }

    return { dbDeleted, filesDeleted };
  }

  close(): void {
    this.db.close();
  }
}
