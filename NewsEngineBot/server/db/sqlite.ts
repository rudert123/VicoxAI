import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "ai-bot.db");
const db = new Database(dbPath);

// Enable WAL mode for better concurrency
db.pragma("journal_mode = WAL");

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS knowledge (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    source TEXT NOT NULL,
    source_url TEXT,
    topic TEXT,
    summary TEXT,
    learning_data TEXT,
    scraped_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS scraping_jobs (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    status TEXT NOT NULL,
    last_run INTEGER,
    next_run INTEGER,
    interval TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    article_count INTEGER NOT NULL DEFAULT 0,
    error_count INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS settings (
    id TEXT PRIMARY KEY,
    key TEXT NOT NULL UNIQUE,
    value TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY,
    key TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    last_used INTEGER
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id TEXT PRIMARY KEY,
    level TEXT NOT NULL,
    message TEXT NOT NULL,
    source TEXT,
    metadata TEXT,
    timestamp INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_knowledge_source ON knowledge(source);
  CREATE INDEX IF NOT EXISTS idx_knowledge_scraped_at ON knowledge(scraped_at);
  CREATE INDEX IF NOT EXISTS idx_scraping_jobs_source ON scraping_jobs(source);
  CREATE INDEX IF NOT EXISTS idx_activity_logs_level ON activity_logs(level);
  CREATE INDEX IF NOT EXISTS idx_activity_logs_timestamp ON activity_logs(timestamp);
`);

console.log(`SQLite database initialized at ${dbPath}`);

export { db };
