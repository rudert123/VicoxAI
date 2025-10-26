import axios from "axios";
import * as cheerio from "cheerio";
import { log } from "./logger";

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15",
];

function getRandomUserAgent(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

export interface ScrapedArticle {
  title: string;
  content: string;
  url: string;
  source: string;
}

export class ScraperService {
  private async fetchWithRetry(url: string, retries = 3): Promise<string> {
    for (let i = 0; i < retries; i++) {
      try {
        const response = await axios.get(url, {
          headers: {
            "User-Agent": getRandomUserAgent(),
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
          },
          timeout: 15000,
        });
        return response.data;
      } catch (error: any) {
        if (i === retries - 1) throw error;
        await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
      }
    }
    throw new Error("Max retries reached");
  }

  async scrapeBBC(): Promise<ScrapedArticle[]> {
    try {
      const html = await this.fetchWithRetry("https://www.bbc.com/news");
      const $ = cheerio.load(html);
      const articles: ScrapedArticle[] = [];

      $("article").slice(0, 5).each((_, element) => {
        const title = $(element).find("h2, h3").first().text().trim();
        const link = $(element).find("a").first().attr("href");
        const description = $(element).find("p").first().text().trim();

        if (title && link) {
          articles.push({
            title,
            content: description || title,
            url: link.startsWith("http") ? link : `https://www.bbc.com${link}`,
            source: "bbc",
          });
        }
      });

      await log.success(`Scraped ${articles.length} articles from BBC News`, "bbc");
      return articles;
    } catch (error: any) {
      await log.error(`BBC scraping failed: ${error.message}`, "bbc");
      return await this.fallbackRSS("bbc");
    }
  }

  async scrapeReuters(): Promise<ScrapedArticle[]> {
    try {
      const html = await this.fetchWithRetry("https://www.reuters.com/world/");
      const $ = cheerio.load(html);
      const articles: ScrapedArticle[] = [];

      $("article, [data-testid*='story']").slice(0, 5).each((_, element) => {
        const title = $(element).find("h2, h3, h4").first().text().trim();
        const link = $(element).find("a").first().attr("href");
        const description = $(element).find("p").first().text().trim();

        if (title && link) {
          articles.push({
            title,
            content: description || title,
            url: link.startsWith("http") ? link : `https://www.reuters.com${link}`,
            source: "reuters",
          });
        }
      });

      await log.success(`Scraped ${articles.length} articles from Reuters`, "reuters");
      return articles;
    } catch (error: any) {
      await log.error(`Reuters scraping failed: ${error.message}`, "reuters");
      return await this.fallbackRSS("reuters");
    }
  }

  async scrapeTechCrunch(): Promise<ScrapedArticle[]> {
    try {
      const html = await this.fetchWithRetry("https://techcrunch.com/");
      const $ = cheerio.load(html);
      const articles: ScrapedArticle[] = [];

      $("article, .post-block").slice(0, 5).each((_, element) => {
        const title = $(element).find("h2, h3").first().text().trim();
        const link = $(element).find("a").first().attr("href");
        const description = $(element).find("p").first().text().trim();

        if (title && link) {
          articles.push({
            title,
            content: description || title,
            url: link,
            source: "techcrunch",
          });
        }
      });

      await log.success(`Scraped ${articles.length} articles from TechCrunch`, "techcrunch");
      return articles;
    } catch (error: any) {
      await log.error(`TechCrunch scraping failed: ${error.message}`, "techcrunch");
      return await this.fallbackRSS("techcrunch");
    }
  }

  private async fallbackRSS(source: string): Promise<ScrapedArticle[]> {
    await log.info(`Attempting RSS fallback for ${source}`, source);
    
    // Fallback to static sample data
    const sampleArticles: ScrapedArticle[] = [
      {
        title: `Sample ${source} article (fallback)`,
        content: `This is a fallback article from ${source}. Web scraping may be blocked or the site structure may have changed.`,
        url: `https://${source}.com`,
        source,
      },
    ];
    
    return sampleArticles;
  }

  async scrapeSource(source: string): Promise<ScrapedArticle[]> {
    switch (source.toLowerCase()) {
      case "bbc":
        return await this.scrapeBBC();
      case "reuters":
        return await this.scrapeReuters();
      case "techcrunch":
        return await this.scrapeTechCrunch();
      default:
        throw new Error(`Unknown source: ${source}`);
    }
  }
}

export const scraperService = new ScraperService();
