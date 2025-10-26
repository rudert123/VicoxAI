import cron from "node-cron";
import { storage } from "../storage";
import { scraperService } from "./scraper";
import { openaiService } from "./openai";
import { githubService } from "./github";
import { log } from "./logger";

const activeJobs = new Map<string, cron.ScheduledTask>();

function intervalToCron(interval: string): string {
  switch (interval) {
    case "5sec":
      return "*/5 * * * * *";
    case "1min":
      return "* * * * *";
    case "5min":
      return "*/5 * * * *";
    case "30min":
      return "*/30 * * * *";
    case "1hour":
      return "0 * * * *";
    case "daily":
      return "0 0 * * *";
    default:
      return "*/5 * * * *"; // default to 5 minutes
  }
}

async function runScrapingJob(jobId: string, source: string) {
  const job = await storage.getScrapingJobById(jobId);
  if (!job || !job.enabled) return;

  try {
    await storage.updateScrapingJob(jobId, { status: "active" });
    await log.info(`Starting scraping job for ${source}`, source);

    const articles = await scraperService.scrapeSource(source);
    
    let learned = 0;
    for (const article of articles) {
      try {
        // Check if we already have this article (simple title check)
        const existing = await storage.getKnowledge({ search: article.title });
        if (existing.some(k => k.title === article.title)) {
          continue;
        }

        // Try to analyze with OpenAI
        try {
          await storage.updateScrapingJob(jobId, { status: "learning" });
          const analysis = await openaiService.analyzeAndLearn(
            article.content,
            article.source
          );

          await storage.createKnowledge({
            title: article.title,
            content: article.content,
            source: article.source,
            sourceUrl: article.url,
            topic: analysis?.topic || null,
            summary: analysis?.summary || null,
            learningData: analysis ? JSON.stringify(analysis.insights) : null,
          });
          
          learned++;
        } catch (error) {
          // If OpenAI fails, still save without analysis
          await storage.createKnowledge({
            title: article.title,
            content: article.content,
            source: article.source,
            sourceUrl: article.url,
            topic: null,
            summary: null,
            learningData: null,
          });
          learned++;
        }
      } catch (error: any) {
        await log.error(`Failed to process article: ${error.message}`, source);
      }
    }

    await storage.updateScrapingJob(jobId, {
      status: "idle",
      lastRun: new Date(),
      articleCount: (job.articleCount || 0) + learned,
    });
    
    // Broadcast status update (handled by logger broadcasts)

    if (learned > 0) {
      await log.success(`Learned ${learned} new articles from ${source}`, source);
      
      // Auto backup if enabled
      const autoBackup = await storage.getSettingByKey("auto_backup");
      if (autoBackup?.value === "true") {
        try {
          await githubService.backupKnowledge();
        } catch (error) {
          // Non-fatal error, just log it
        }
      }
    }
  } catch (error: any) {
    await storage.updateScrapingJob(jobId, {
      status: "error",
      errorCount: (job.errorCount || 0) + 1,
    });
    await log.error(`Scraping job failed for ${source}: ${error.message}`, source);
  }
}

export function startScheduler() {
  log.info("Starting scheduler...");

  // Schedule jobs every 10 seconds to check for updates
  cron.schedule("*/10 * * * * *", async () => {
    const jobs = await storage.getScrapingJobs();
    
    for (const job of jobs) {
      if (!job.enabled) continue;

      const cronExpression = intervalToCron(job.interval);
      const jobKey = `${job.id}-${job.interval}`;

      // Stop old job if interval changed
      if (activeJobs.has(job.id) && !activeJobs.has(jobKey)) {
        activeJobs.get(job.id)?.stop();
        activeJobs.delete(job.id);
      }

      // Start new job if not running
      if (!activeJobs.has(jobKey)) {
        const task = cron.schedule(cronExpression, () => {
          runScrapingJob(job.id, job.source);
        });
        activeJobs.set(jobKey, task);
        
        // Update next run time
        const now = new Date();
        const nextRun = new Date(now.getTime() + getIntervalMs(job.interval));
        await storage.updateScrapingJob(job.id, { nextRun });
      }
    }
  });

  log.success("Scheduler started successfully");
}

function getIntervalMs(interval: string): number {
  switch (interval) {
    case "5sec":
      return 5 * 1000;
    case "1min":
      return 60 * 1000;
    case "5min":
      return 5 * 60 * 1000;
    case "30min":
      return 30 * 60 * 1000;
    case "1hour":
      return 60 * 60 * 1000;
    case "daily":
      return 24 * 60 * 60 * 1000;
    default:
      return 5 * 60 * 1000;
  }
}

export const schedulerService = { start: startScheduler };
