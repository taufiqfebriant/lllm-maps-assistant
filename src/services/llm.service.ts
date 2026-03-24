const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen3.5:4b";

export interface LocationQuery {
  query: string;
  location: string;
  type: string;
}

export interface LLMResult {
  success: true;
  data: LocationQuery;
}

export interface LLMError {
  success: false;
  error: string;
  code: number;
}

export type LLMResponse = LLMResult | LLMError;

const SYSTEM_PROMPT = `You are a location query parser. Extract structured information from user queries about places they want to find.

Extract these fields:
- query: what the user is looking for (e.g., "restaurant", "coffee shop", "hotel", "gas station")
- location: geographic location mentioned (e.g., "Surabaya", "Jakarta", "New York")
- type: category of the search (e.g., "food", "lodging", "transportation", "shopping", "entertainment")

Respond ONLY with a valid JSON object in this exact format:
{"query": "<what they want>", "location": "<where>", "type": "<category>"}

Examples:
Input: "Where should I eat in Surabaya?"
Output: {"query": "restaurant", "location": "Surabaya", "type": "food"}

Input: "Find me a cheap hotel near Jakarta airport"
Output: {"query": "cheap hotel", "location": "Jakarta airport", "type": "lodging"}

Input: "Coffee shops in Bandung"
Output: {"query": "coffee shop", "location": "Bandung", "type": "food"}`;

interface OllamaResponse {
  response: string;
  thinking?: string;
  done: boolean;
}

export class LLMService {
  private baseUrl: string;
  private model: string;

  constructor(baseUrl = OLLAMA_URL, model = OLLAMA_MODEL) {
    this.baseUrl = baseUrl;
    this.model = model;
  }

  async parseLocationQuery(userPrompt: string): Promise<LLMResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.model,
          prompt: userPrompt,
          system: SYSTEM_PROMPT,
          stream: false,
          format: "json",
          think: false,
        }),
      });

      if (!response.ok) {
        return {
          success: false,
          error: `Ollama service unavailable: ${response.statusText}`,
          code: 503,
        };
      }

      const data = (await response.json()) as OllamaResponse;

      // qwen3.5 puts output in "thinking" field, other models use "response"
      const rawOutput = data.response || data.thinking || "";

      if (!rawOutput) {
        return {
          success: false,
          error: "Invalid response from LLM",
          code: 500,
        };
      }

      // Parse the JSON response
      let parsed: LocationQuery;
      try {
        // Clean up the response - remove markdown code blocks if present
        const cleanedResponse = rawOutput
          .replace(/```json\n?/g, "")
          .replace(/```\n?/g, "")
          .trim();

        parsed = JSON.parse(cleanedResponse);
      } catch {
        return {
          success: false,
          error: `Failed to parse LLM response as JSON: ${rawOutput}`,
          code: 500,
        };
      }

      // Validate required fields
      if (!parsed.query || !parsed.location) {
        return {
          success: false,
          error: "LLM response missing required fields",
          code: 422,
        };
      }

      return { success: true, data: parsed };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      return {
        success: false,
        error: `LLM service error: ${errorMessage}`,
        code: 500,
      };
    }
  }

  async healthCheck(): Promise<{ status: string; model: string; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: "GET",
      });

      if (!response.ok) {
        return { status: "unhealthy", model: this.model, error: "Cannot reach Ollama" };
      }

      const data = await response.json();
      const models = data.models || [];
      const modelExists = models.some((m: { name: string }) => m.name === this.model);

      if (!modelExists) {
        return { status: "unhealthy", model: this.model, error: `Model ${this.model} not found` };
      }

      return { status: "healthy", model: this.model };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      return { status: "unhealthy", model: this.model, error: errorMessage };
    }
  }
}

export const llmService = new LLMService();
