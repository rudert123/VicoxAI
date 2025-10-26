import {
  type Knowledge,
  type InsertKnowledge,
  type ScrapingJob,
  type InsertScrapingJob,
  type Setting,
  type InsertSetting,
  type ApiKey,
  type InsertApiKey,
  type ActivityLog,
  type InsertActivityLog,
} from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db/sqlite";

export interface IStorage {
  // Knowledge
  getKnowledge(filters?: { search?: string; source?: string }): Promise<Knowledge[]>;
  getKnowledgeById(id: string): Promise<Knowledge | undefined>;
  createKnowledge(knowledge: InsertKnowledge): Promise<Knowledge>;
  getKnowledgeCount(): Promise<number>;

  // Scraping Jobs
  getScrapingJobs(): Promise<ScrapingJob[]>;
  getScrapingJobById(id: string): Promise<ScrapingJob | undefined>;
  getScrapingJobBySource(source: string): Promise<ScrapingJob | undefined>;
  createScrapingJob(job: InsertScrapingJob): Promise<ScrapingJob>;
  updateScrapingJob(id: string, updates: Partial<ScrapingJob>): Promise<ScrapingJob | undefined>;

  // Settings
  getSettings(): Promise<Setting[]>;
  getSettingByKey(key: string): Promise<Setting | undefined>;
  upsertSetting(key: string, value: string): Promise<Setting>;

  // API Keys
  getApiKeys(): Promise<ApiKey[]>;
  getApiKeyByKey(key: string): Promise<ApiKey | undefined>;
  createApiKey(apiKey: InsertApiKey): Promise<ApiKey>;
  updateApiKeyLastUsed(id: string): Promise<void>;

  // Activity Logs
  getActivityLogs(filters?: { level?: string; limit?: number }): Promise<ActivityLog[]>;
  createActivityLog(log: InsertActivityLog): Promise<ActivityLog>;
}

export class SqliteStorage implements IStorage {
  constructor() {
    this.initializeDefaultJobs();
  }

  private initializeDefaultJobs() {
    const sources = ["bbc", "reuters", "techcrunch"];
    for (const source of sources) {
      const existing = db.prepare("SELECT id FROM scraping_jobs WHERE source = ?").get(source);
      if (!existing) {
        const id = randomUUID();
        db.prepare(`
          INSERT INTO scraping_jobs (id, source, status, interval, enabled, article_count, error_count)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(id, source, "idle", "5min", 1, 0, 0);
      }
    }
  }

  // Knowledge methods
  async getKnowledge(filters?: { search?: string; source?: string }): Promise<Knowledge[]> {
    let query = "SELECT * FROM knowledge";
    const params: any[] = [];
    const conditions: string[] = [];

    if (filters?.search) {
      conditions.push("(title LIKE ? OR content LIKE ?)");
      params.push(`%${filters.search}%`, `%${filters.search}%`);
    }

    if (filters?.source) {
      conditions.push("source = ?");
      params.push(filters.source);
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }

    query += " ORDER BY scraped_at DESC";

    const rows = db.prepare(query).all(...params) as any[];
    return rows.map(this.mapKnowledge);
  }

  async getKnowledgeById(id: string): Promise<Knowledge | undefined> {
    const row = db.prepare("SELECT * FROM knowledge WHERE id = ?").get(id) as any;
    return row ? this.mapKnowledge(row) : undefined;
  }

  async createKnowledge(insertKnowledge: InsertKnowledge): Promise<Knowledge> {
    const id = randomUUID();
    const scrapedAt = Date.now();

    db.prepare(`
      INSERT INTO knowledge (id, title, content, source, source_url, topic, summary, learning_data, scraped_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      insertKnowledge.title,
      insertKnowledge.content,
      insertKnowledge.source,
      insertKnowledge.sourceUrl || null,
      insertKnowledge.topic || null,
      insertKnowledge.summary || null,
      insertKnowledge.learningData || null,
      scrapedAt
    );

    return {
      id,
      ...insertKnowledge,
      scrapedAt: new Date(scrapedAt),
    };
  }

  async getKnowledgeCount(): Promise<number> {
    const result = db.prepare("SELECT COUNT(*) as count FROM knowledge").get() as any;
    return result.count;
  }

  private mapKnowledge(row: any): Knowledge {
    return {
      id: row.id,
      title: row.title,
      content: row.content,
      source: row.source,
      sourceUrl: row.source_url,
      topic: row.topic,
      summary: row.summary,
      learningData: row.learning_data,
      scrapedAt: new Date(row.scraped_at),
    };
  }

  // Scraping Jobs methods
  async getScrapingJobs(): Promise<ScrapingJob[]> {
    const rows = db.prepare("SELECT * FROM scraping_jobs").all() as any[];
    return rows.map(this.mapScrapingJob);
  }

  async getScrapingJobById(id: string): Promise<ScrapingJob | undefined> {
    const row = db.prepare("SELECT * FROM scraping_jobs WHERE id = ?").get(id) as any;
    return row ? this.mapScrapingJob(row) : undefined;
  }

  async getScrapingJobBySource(source: string): Promise<ScrapingJob | undefined> {
    const row = db.prepare("SELECT * FROM scraping_jobs WHERE source = ?").get(source) as any;
    return row ? this.mapScrapingJob(row) : undefined;
  }

  async createScrapingJob(insertJob: InsertScrapingJob): Promise<ScrapingJob> {
    const id = randomUUID();

    db.prepare(`
      INSERT INTO scraping_jobs (id, source, status, interval, enabled, article_count, error_count)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      insertJob.source,
      insertJob.status,
      insertJob.interval,
      insertJob.enabled ? 1 : 0,
      insertJob.articleCount || 0,
      insertJob.errorCount || 0
    );

    return {
      id,
      ...insertJob,
      lastRun: null,
      nextRun: null,
    };
  }

  async updateScrapingJob(id: string, updates: Partial<ScrapingJob>): Promise<ScrapingJob | undefined> {
    const job = await this.getScrapingJobById(id);
    if (!job) return undefined;

    const fields: string[] = [];
    const values: any[] = [];

    if (updates.status !== undefined) {
      fields.push("status = ?");
      values.push(updates.status);
    }
    if (updates.interval !== undefined) {
      fields.push("interval = ?");
      values.push(updates.interval);
    }
    if (updates.enabled !== undefined) {
      fields.push("enabled = ?");
      values.push(updates.enabled ? 1 : 0);
    }
    if (updates.lastRun !== undefined) {
      fields.push("last_run = ?");
      values.push(updates.lastRun ? new Date(updates.lastRun).getTime() : null);
    }
    if (updates.nextRun !== undefined) {
      fields.push("next_run = ?");
      values.push(updates.nextRun ? new Date(updates.nextRun).getTime() : null);
    }
    if (updates.articleCount !== undefined) {
      fields.push("article_count = ?");
      values.push(updates.articleCount);
    }
    if (updates.errorCount !== undefined) {
      fields.push("error_count = ?");
      values.push(updates.errorCount);
    }

    if (fields.length > 0) {
      values.push(id);
      db.prepare(`UPDATE scraping_jobs SET ${fields.join(", ")} WHERE id = ?`).run(...values);
    }

    return await this.getScrapingJobById(id);
  }

  private mapScrapingJob(row: any): ScrapingJob {
    return {
      id: row.id,
      source: row.source,
      status: row.status,
      lastRun: row.last_run ? new Date(row.last_run) : null,
      nextRun: row.next_run ? new Date(row.next_run) : null,
      interval: row.interval,
      enabled: row.enabled === 1,
      articleCount: row.article_count,
      errorCount: row.error_count,
    };
  }

  // Settings methods
  async getSettings(): Promise<Setting[]> {
    const rows = db.prepare("SELECT * FROM settings").all() as any[];
    return rows.map(this.mapSetting);
  }

  async getSettingByKey(key: string): Promise<Setting | undefined> {
    const row = db.prepare("SELECT * FROM settings WHERE key = ?").get(key) as any;
    return row ? this.mapSetting(row) : undefined;
  }

  async upsertSetting(key: string, value: string): Promise<Setting> {
    const existing = await this.getSettingByKey(key);
    const id = existing?.id || randomUUID();
    const updatedAt = Date.now();

    if (existing) {
      db.prepare("UPDATE settings SET value = ?, updated_at = ? WHERE key = ?").run(value, updatedAt, key);
    } else {
      db.prepare("INSERT INTO settings (id, key, value, updated_at) VALUES (?, ?, ?, ?)").run(id, key, value, updatedAt);
    }

    return {
      id,
      key,
      value,
      updatedAt: new Date(updatedAt),
    };
  }

  private mapSetting(row: any): Setting {
    return {
      id: row.id,
      key: row.key,
      value: row.value,
      updatedAt: new Date(row.updated_at),
    };
  }

  // API Keys methods
  async getApiKeys(): Promise<ApiKey[]> {
    const rows = db.prepare("SELECT * FROM api_keys").all() as any[];
    return rows.map(this.mapApiKey);
  }

  async getApiKeyByKey(key: string): Promise<ApiKey | undefined> {
    const row = db.prepare("SELECT * FROM api_keys WHERE key = ?").get(key) as any;
    return row ? this.mapApiKey(row) : undefined;
  }

  async createApiKey(insertApiKey: InsertApiKey): Promise<ApiKey> {
    const id = randomUUID();
    const createdAt = Date.now();

    db.prepare(`
      INSERT INTO api_keys (id, key, name, created_at)
      VALUES (?, ?, ?, ?)
    `).run(id, insertApiKey.key, insertApiKey.name, createdAt);

    return {
      id,
      ...insertApiKey,
      createdAt: new Date(createdAt),
      lastUsed: null,
    };
  }

  async updateApiKeyLastUsed(id: string): Promise<void> {
    const lastUsed = Date.now();
    db.prepare("UPDATE api_keys SET last_used = ? WHERE id = ?").run(lastUsed, id);
  }

  private mapApiKey(row: any): ApiKey {
    return {
      id: row.id,
      key: row.key,
      name: row.name,
      createdAt: new Date(row.created_at),
      lastUsed: row.last_used ? new Date(row.last_used) : null,
    };
  }

  // Activity Logs methods
  async getActivityLogs(filters?: { level?: string; limit?: number }): Promise<ActivityLog[]> {
    let query = "SELECT * FROM activity_logs";
    const params: any[] = [];

    if (filters?.level) {
      query += " WHERE level = ?";
      params.push(filters.level);
    }

    query += " ORDER BY timestamp DESC";

    if (filters?.limit) {
      query += " LIMIT ?";
      params.push(filters.limit);
    }

    const rows = db.prepare(query).all(...params) as any[];
    return rows.map(this.mapActivityLog);
  }

  async createActivityLog(insertLog: InsertActivityLog): Promise<ActivityLog> {
    const id = randomUUID();
    const timestamp = Date.now();

    db.prepare(`
      INSERT INTO activity_logs (id, level, message, source, metadata, timestamp)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      id,
      insertLog.level,
      insertLog.message,
      insertLog.source || null,
      insertLog.metadata || null,
      timestamp
    );

    // Keep only last 1000 logs
    const count = (db.prepare("SELECT COUNT(*) as count FROM activity_logs").get() as any).count;
    if (count > 1000) {
      db.prepare(`
        DELETE FROM activity_logs
        WHERE id NOT IN (
          SELECT id FROM activity_logs ORDER BY timestamp DESC LIMIT 1000
        )
      `).run();
    }

    return {
      id,
      ...insertLog,
      timestamp: new Date(timestamp),
    };
  }

  private mapActivityLog(row: any): ActivityLog {
    return {
      id: row.id,
      level: row.level,
      message: row.message,
      source: row.source,
      metadata: row.metadata,
      timestamp: new Date(row.timestamp),
    };
  }
}

export const storage = new SqliteStorage();
