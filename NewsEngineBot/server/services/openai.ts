import OpenAI from "openai";
import { storage } from "../storage";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
export class OpenAIService {
  private openai: OpenAI | null = null;

  private async getClient(): Promise<OpenAI | null> {
    const apiKeySetting = await storage.getSettingByKey("openai_api_key");
    if (!apiKeySetting || !apiKeySetting.value) {
      return null;
    }
    
    if (!this.openai) {
      this.openai = new OpenAI({ apiKey: apiKeySetting.value });
    }
    
    return this.openai;
  }

  async analyzeAndLearn(text: string, source: string): Promise<{
    summary: string;
    topic: string;
    insights: any;
  } | null> {
    const client = await this.getClient();
    if (!client) {
      throw new Error("OpenAI API key not configured");
    }

    try {
      const response = await client.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: `You are an AI learning assistant. Analyze the following article and extract:
1. A concise summary (2-3 sentences)
2. The main topic/category
3. Key insights and learnings

Respond with JSON in this format: { "summary": string, "topic": string, "insights": { "key_points": string[], "entities": string[], "sentiment": string } }`,
          },
          {
            role: "user",
            content: text,
          },
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 1000,
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      return result;
    } catch (error: any) {
      throw new Error(`OpenAI analysis failed: ${error.message}`);
    }
  }

  async chat(question: string): Promise<string> {
    const client = await this.getClient();
    if (!client) {
      throw new Error("OpenAI API key not configured");
    }

    // Get recent knowledge for context
    const knowledge = await storage.getKnowledge({ limit: 10 } as any);
    const context = knowledge
      .map((k) => `[${k.source}] ${k.title}: ${k.summary || k.content.substring(0, 200)}`)
      .join("\n");

    try {
      const response = await client.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: `You are an AI learning bot assistant. You have access to knowledge scraped from BBC News, Reuters, and TechCrunch. Answer questions based on this knowledge or general information. Be helpful and concise.

Recent Knowledge:
${context}`,
          },
          {
            role: "user",
            content: question,
          },
        ],
        max_completion_tokens: 500,
      });

      return response.choices[0].message.content || "I couldn't generate a response.";
    } catch (error: any) {
      throw new Error(`Chat failed: ${error.message}`);
    }
  }
}

export const openaiService = new OpenAIService();
