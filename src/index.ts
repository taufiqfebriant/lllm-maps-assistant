import { Elysia, t } from "elysia";
import cors from "@elysiajs/cors";
import { llmService } from "./services/llm.service";
import { mapsService } from "./services/maps.service";

const app = new Elysia()
  .use(cors({
    origin: true,
    methods: ["GET", "POST", "OPTIONS", "HEAD"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept"],
    credentials: true,
  }))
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
      const llmResult = await llmService.parseLocationQuery(body.prompt);

      if (!llmResult.success) {
        return {
          success: false,
          error: llmResult.error,
          code: llmResult.code,
        };
      }

      const mapsResult = await mapsService.searchPlaces(
        llmResult.data.query,
        llmResult.data.location
      );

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
          parsed: llmResult.data,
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

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);
