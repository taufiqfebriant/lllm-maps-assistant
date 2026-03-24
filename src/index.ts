import { Elysia, t, status } from "elysia";
import cors from "@elysiajs/cors";
import { rateLimit } from "elysia-rate-limit";
import { configure, getConsoleSink } from "@logtape/logtape";
import { elysiaLogger } from "@logtape/elysia";
import { llmService } from "./services/llm.service";
import { mapsService } from "./services/maps.service";

await configure({
  sinks: { console: getConsoleSink() },
  loggers: [
    { category: ["app"], sinks: ["console"], lowestLevel: "info" },
    { category: ["elysia"], sinks: ["console"], lowestLevel: "info" },
  ],
});

const app = new Elysia()
  .use(
    elysiaLogger({
      category: ["elysia"],
      format: "dev",
    })
  )
  .use(
    rateLimit({
      max: 100,
      duration: 60000,
    })
  )
  .use(cors({
    origin: true,
    methods: ["GET", "POST", "OPTIONS", "HEAD"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept"],
    credentials: true,
  }))
  .onError(({ error, code }) => {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[Error] ${code}: ${errorMessage}`);
    return {
      success: false,
      error: errorMessage,
      code: 500,
    };
  })
  .get("/", () => "Hello Elysia")
  .get("/health", () => ({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  }))
  .get("/health/llm", async () => {
    const health = await llmService.healthCheck();
    return health;
  })
  .post(
    "/test/llm",
    async ({ body }) => {
      const result = await llmService.parseLocationQuery(body.prompt);

      if (!result.success) {
        return {
          success: false,
          error: result.error,
          code: result.code,
        };
      }

      return {
        success: true,
        data: result.data,
      };
    },
    {
      body: t.Object({
        prompt: t.String(),
      }),
    }
  )
  .get("/health/maps", async () => {
    const health = await mapsService.healthCheck();
    return health;
  })
  .post(
    "/test/maps",
    async ({ body }) => {
      const result = await mapsService.searchPlaces(body.query, body.location, body.maxResults);

      if (!result.success) {
        return {
          success: false,
          error: result.error,
          code: result.code,
        };
      }

      return {
        success: true,
        data: result.data,
      };
    },
    {
      body: t.Object({
        query: t.String(),
        location: t.String(),
        maxResults: t.Optional(t.Number()),
      }),
    }
  )
  .post(
    "/chat",
    async ({ body }) => {
      const prompt = body.prompt;

      let query: string;
      let location: string;

      const inMatch = prompt.match(/\s+in\s+(.+)$/i);
      if (inMatch) {
        const parts = prompt.split(/\s+in\s+/i);
        query = parts[0].replace(/^(find|search|show|get|where|best)\s+/i, "").trim();
        location = inMatch[1].trim();
      } else {
        const words = prompt.split(" ");
        location = words.pop() || "";
        query = words.join(" ") || prompt;
      }

      if (!query || !location) {
        return {
          success: false,
          error: "Could not parse query and location. Try format: 'restaurants in Surabaya'",
          code: 400,
        };
      }

      const mapsResult = await mapsService.searchPlaces(query, location);

      if (!mapsResult.success) {
        return {
          success: false,
          error: mapsResult.error,
          code: mapsResult.code,
        };
      }

      return {
        success: true,
        data: {
          parsed: { query, location, type: "general" },
          places: mapsResult.data,
        },
      };
    },
    {
      body: t.Object({
        prompt: t.String(),
      }),
    }
  )
  .listen(3000);

console.log(`🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`);