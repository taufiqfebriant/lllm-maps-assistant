import { Elysia, t } from "elysia";
import { llmService } from "./services/llm.service";

const app = new Elysia()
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
  .listen(3000);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);
