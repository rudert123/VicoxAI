import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { openaiService } from "./services/openai";
import { scraperService } from "./services/scraper";
import { githubService } from "./services/github";
import { schedulerService } from "./services/scheduler";
import { log, setWebSocketBroadcast } from "./services/logger";
import type { Stats, WSMessage } from "@shared/schema";

// WebSocket clients
const wsClients = new Set<WebSocket>();

// Broadcast to all connected clients
function broadcast(message: WSMessage) {
  wsClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  });
}

// Stats helper
async function getStats(): Promise<Stats> {
  const jobs = await storage.getScrapingJobs();
  const totalKnowledge = await storage.getKnowledgeCount();
  const logs = await storage.getActivityLogs({ limit: 10 });

  const activeScraping = jobs.filter((j) => j.status === "active").length;
  
  // Calculate growth (simplified)
  const knowledgeGrowth = 12; // Placeholder percentage

  const scrapingStatus = {
    bbc: {
      status: jobs.find((j) => j.source === "bbc")?.status || "idle",
      lastUpdate: jobs.find((j) => j.source === "bbc")?.lastRun
        ? new Date(jobs.find((j) => j.source === "bbc")!.lastRun!).toLocaleString()
        : "Never",
      count: jobs.find((j) => j.source === "bbc")?.articleCount || 0,
    },
    reuters: {
      status: jobs.find((j) => j.source === "reuters")?.status || "idle",
      lastUpdate: jobs.find((j) => j.source === "reuters")?.lastRun
        ? new Date(jobs.find((j) => j.source === "reuters")!.lastRun!).toLocaleString()
        : "Never",
      count: jobs.find((j) => j.source === "reuters")?.articleCount || 0,
    },
    techcrunch: {
      status: jobs.find((j) => j.source === "techcrunch")?.status || "idle",
      lastUpdate: jobs.find((j) => j.source === "techcrunch")?.lastRun
        ? new Date(jobs.find((j) => j.source === "techcrunch")!.lastRun!).toLocaleString()
        : "Never",
      count: jobs.find((j) => j.source === "techcrunch")?.articleCount || 0,
    },
  };

  const recentActivity = logs.map((l) => ({
    timestamp: new Date(l.timestamp).toLocaleTimeString(),
    event: l.message,
    source: l.source || undefined,
  }));

  return {
    totalKnowledge,
    apiRequestsToday: 0, // Simplified
    activeScraping,
    knowledgeGrowth,
    scrapingStatus,
    recentActivity,
  };
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server on /ws path
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (ws) => {
    wsClients.add(ws);
    log.info("WebSocket client connected");

    ws.on("close", () => {
      wsClients.delete(ws);
      log.info("WebSocket client disconnected");
    });

    // Send initial stats
    getStats().then((stats) => {
      ws.send(JSON.stringify({ type: "stats", data: stats }));
    });
  });

  // Set WebSocket broadcast callback for logger
  setWebSocketBroadcast(broadcast);

  // Broadcast stats every 5 seconds
  setInterval(async () => {
    const stats = await getStats();
    broadcast({ type: "stats", data: stats });
  }, 5000);

  // API Routes

  // GET /api/stats - Get system statistics
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await getStats();
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/ask - Ask bot a question
  app.post("/api/ask", async (req, res) => {
    try {
      const { question } = req.body;
      
      if (!question) {
        return res.status(400).json({ error: "Question is required" });
      }

      await log.info(`Question asked: ${question}`, "api");
      
      // Special case for "hai"
      if (question.toLowerCase().trim() === "hai") {
        return res.json({
          answer: "Hai! I'm your AI learning bot. I'm continuously scraping news from BBC, Reuters, and TechCrunch to build my knowledge. Ask me anything!",
        });
      }

      const answer = await openaiService.chat(question);
      res.json({ answer });
    } catch (error: any) {
      await log.error(`Chat error: ${error.message}`, "api");
      res.status(500).json({ error: error.message });
    }
  });

  // GET /api/knowledge - Get knowledge base
  app.get("/api/knowledge", async (req, res) => {
    try {
      const { search, source } = req.query;
      const knowledge = await storage.getKnowledge({
        search: search as string,
        source: source as string,
      });
      res.json(knowledge);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET /api/schedule - Get scraping jobs
  app.get("/api/schedule", async (req, res) => {
    try {
      const jobs = await storage.getScrapingJobs();
      res.json(jobs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // PATCH /api/schedule/:id - Update scraping job
  app.patch("/api/schedule/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const updated = await storage.updateScrapingJob(id, updates);
      
      if (!updated) {
        return res.status(404).json({ error: "Job not found" });
      }

      await log.info(`Scraping job updated: ${updated.source}`, "api");
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET /api/settings - Get all settings
  app.get("/api/settings", async (req, res) => {
    try {
      const settings = await storage.getSettings();
      res.json(settings);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/settings - Save settings
  app.post("/api/settings", async (req, res) => {
    try {
      const { settings } = req.body;
      
      if (!Array.isArray(settings)) {
        return res.status(400).json({ error: "Settings must be an array" });
      }

      for (const setting of settings) {
        await storage.upsertSetting(setting.key, setting.value);
      }

      await log.success("Settings updated", "api");
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET /api/logs - Get activity logs
  app.get("/api/logs", async (req, res) => {
    try {
      const { level } = req.query;
      const logs = await storage.getActivityLogs({
        level: level as string,
        limit: 100,
      });
      res.json(logs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/backup - Manual backup to GitHub
  app.post("/api/backup", async (req, res) => {
    try {
      await githubService.backupKnowledge();
      res.json({ success: true, message: "Backup completed" });
    } catch (error: any) {
      await log.error(`Manual backup failed: ${error.message}`, "api");
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/scrape/:source - Manual scrape trigger
  app.post("/api/scrape/:source", async (req, res) => {
    try {
      const { source } = req.params;
      const articles = await scraperService.scrapeSource(source);
      res.json({ success: true, count: articles.length, articles });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Start the scheduler
  schedulerService.start();
  log.success("AI Learning Bot started - 24/7 operation active");

  return httpServer;
}
