import { Elysia } from "elysia";
import cors from "@elysiajs/cors";
import { rateLimit } from "elysia-rate-limit";
import { configure, getConsoleSink } from "@logtape/logtape";
import { elysiaLogger } from "@logtape/elysia";
import { chatRoutes } from "./routes/chat/index.post";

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
  .get("/health", () => ({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  }))
  .use(chatRoutes)
  .listen(3000);

console.log(`🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`);