import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { HttpBindings } from "@hono/node-server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "./router";
import { createContext } from "./context";
import { env } from "./lib/env";
import { createOAuthCallbackHandler } from "./kimi/auth";
import { Paths } from "@contracts/constants";
import health from "./routes/health";
import { securityHeaders, corsMiddleware, correlationId, requestLogger, validateContentType, generalRateLimit, aiRateLimit, globalErrorHandler } from "./lib/security";

const app = new Hono<{ Bindings: HttpBindings }>();

// Global error handler
app.onError(globalErrorHandler);

// Security middlewares (applied globally)
app.use(correlationId());
app.use(requestLogger());
app.use(securityHeaders());
app.use(corsMiddleware());
app.use(validateContentType());
app.use(bodyLimit({ maxSize: 50 * 1024 * 1024 }));

// Health checks (no rate limiting)
app.route("/", health);

// OAuth callback
app.get(Paths.oauthCallback, createOAuthCallbackHandler());

// Rate limiting for AI endpoints
app.use("/api/trpc/ai.parseDocument", aiRateLimit);
app.use("/api/trpc/ai.generateAPU", aiRateLimit);
app.use("/api/trpc/ai.predictCost", aiRateLimit);

// General rate limiting for all tRPC endpoints
app.use("/api/trpc/*", generalRateLimit);

// tRPC handler
app.use("/api/trpc/*", async (c) => {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: c.req.raw,
    router: appRouter,
    createContext,
  });
});

app.all("/api/*", (c) => c.json({ error: "Not Found" }, 404));

export default app;

if (env.isProduction) {
  const { serve } = await import("@hono/node-server");
  const { serveStaticFiles } = await import("./lib/vite");
  serveStaticFiles(app);

  // Auto-run DB migrations on first start
  try {
    const { migrate } = await import("drizzle-orm/neon-serverless/migrator");
    const { getDb } = await import("./queries/connection");
    const path = await import("node:path");
    const fs = await import("node:fs");
    const migDir = path.default.resolve(process.cwd(), "db", "migrations");
    const altDir = path.default.resolve(process.cwd(), "dist", "db", "migrations");
    const dir = fs.existsSync(migDir) ? migDir : fs.existsSync(altDir) ? altDir : "./db/migrations";
    console.log("[db] Migration folder:", dir);
    await migrate(getDb(), { migrationsFolder: dir });
    console.log("[db] Migrations applied successfully");
  } catch (e) {
    console.log("[db] Migration skipped:", e instanceof Error ? e.message : String(e));
  }

  const port = parseInt(process.env.PORT || "3000");
  serve({ fetch: app.fetch, port }, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}
