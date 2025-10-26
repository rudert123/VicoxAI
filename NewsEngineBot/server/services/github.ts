import { Octokit } from "@octokit/rest";
import { storage } from "../storage";
import { log } from "./logger";

export class GitHubService {
  private async getClient(): Promise<Octokit | null> {
    const token = await storage.getSettingByKey("github_token");
    if (!token || !token.value) {
      return null;
    }
    return new Octokit({ auth: token.value });
  }

  async backupKnowledge(): Promise<void> {
    const client = await this.getClient();
    if (!client) {
      throw new Error("GitHub token not configured");
    }

    const owner = await storage.getSettingByKey("github_owner");
    const repo = await storage.getSettingByKey("github_repo");

    if (!owner || !repo) {
      throw new Error("GitHub repository not configured");
    }

    try {
      const knowledge = await storage.getKnowledge();
      const content = JSON.stringify(knowledge, null, 2);
      const base64Content = Buffer.from(content).toString("base64");

      const filename = `knowledge-backup-${new Date().toISOString().split("T")[0]}.json`;
      const path = `backups/${filename}`;

      // Try to get existing file to update it
      let sha: string | undefined;
      try {
        const { data } = await client.repos.getContent({
          owner: owner.value,
          repo: repo.value,
          path,
        });
        if ("sha" in data) {
          sha = data.sha;
        }
      } catch (error) {
        // File doesn't exist, will create new
      }

      await client.repos.createOrUpdateFileContents({
        owner: owner.value,
        repo: repo.value,
        path,
        message: `Backup knowledge base - ${new Date().toISOString()}`,
        content: base64Content,
        sha,
      });

      await log.success(`Knowledge backed up to GitHub: ${path}`, "github");
    } catch (error: any) {
      await log.error(`GitHub backup failed: ${error.message}`, "github");
      throw error;
    }
  }
}

export const githubService = new GitHubService();
