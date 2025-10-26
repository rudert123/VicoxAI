import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Knowledge base - stores learned information from scraping
export const knowledge = pgTable("knowledge", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  content: text("content").notNull(),
  source: text("source").notNull(), // BBC, Reuters, TechCrunch
  sourceUrl: text("source_url"),
  topic: text("topic"),
  summary: text("summary"),
  learningData: text("learning_data"), // JSON string of AI extracted insights
  scrapedAt: timestamp("scraped_at").notNull().defaultNow(),
});

// Scraping jobs and schedules
export const scrapingJobs = pgTable("scraping_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  source: text("source").notNull(),
  status: text("status").notNull(), // active, idle, error, learning
  lastRun: timestamp("last_run"),
  nextRun: timestamp("next_run"),
  interval: text("interval").notNull(), // 5sec, 1min, 5min, 30min, 1hour, daily
  enabled: boolean("enabled").notNull().default(true),
  articleCount: integer("article_count").notNull().default(0),
  errorCount: integer("error_count").notNull().default(0),
});

// System settings and configurations
export const settings = pgTable("settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// API keys for authentication
export const apiKeys = pgTable("api_keys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  lastUsed: timestamp("last_used"),
});

// Activity logs
export const activityLogs = pgTable("activity_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  level: text("level").notNull(), // INFO, WARNING, ERROR, SUCCESS
  message: text("message").notNull(),
  source: text("source"),
  metadata: text("metadata"), // JSON string
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

// Insert schemas
export const insertKnowledgeSchema = createInsertSchema(knowledge).omit({
  id: true,
  scrapedAt: true,
});

export const insertScrapingJobSchema = createInsertSchema(scrapingJobs).omit({
  id: true,
  lastRun: true,
  nextRun: true,
});

export const insertSettingSchema = createInsertSchema(settings).omit({
  id: true,
  updatedAt: true,
});

export const insertApiKeySchema = createInsertSchema(apiKeys).omit({
  id: true,
  createdAt: true,
  lastUsed: true,
});

export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({
  id: true,
  timestamp: true,
});

// Types
export type Knowledge = typeof knowledge.$inferSelect;
export type InsertKnowledge = z.infer<typeof insertKnowledgeSchema>;

export type ScrapingJob = typeof scrapingJobs.$inferSelect;
export type InsertScrapingJob = z.infer<typeof insertScrapingJobSchema>;

export type Setting = typeof settings.$inferSelect;
export type InsertSetting = z.infer<typeof insertSettingSchema>;

export type ApiKey = typeof apiKeys.$inferSelect;
export type InsertApiKey = z.infer<typeof insertApiKeySchema>;

export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;

// Frontend-only types for real-time stats
export type Stats = {
  totalKnowledge: number;
  apiRequestsToday: number;
  activeScraping: number;
  knowledgeGrowth: number; // percentage change
  scrapingStatus: {
    bbc: { status: string; lastUpdate: string; count: number };
    reuters: { status: string; lastUpdate: string; count: number };
    techcrunch: { status: string; lastUpdate: string; count: number };
  };
  recentActivity: Array<{
    timestamp: string;
    event: string;
    source?: string;
  }>;
};

// Chat message type
export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
};

// WebSocket message types
export type WSMessage = {
  type: "stats" | "log" | "status" | "scraping_update";
  data: any;
};
