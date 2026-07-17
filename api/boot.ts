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
    const { getDb } = await import("./queries/connection");
    const { drizzle } = await import("drizzle-orm/neon-serverless");
    const db = getDb();
    // Create tables via drizzle push (no file dependencies)
    const { sql } = await import("drizzle-orm");
    // Check if migrations already applied
    const result = await db.execute(sql`SELECT EXISTS (
      SELECT FROM information_schema.tables WHERE table_name = 'users'
    ) as has_users`);
    // @ts-ignore
    const hasUsers = result.rows?.[0]?.has_users === true || result?.[0]?.has_users === true;
    if (!hasUsers) {
      console.log("[db] Running push migration...");
      const { migrate } = await import("drizzle-orm/neon-serverless/migrator");
      await migrate(db, { migrationsFolder: "./db/migrations" });
      console.log("[db] Migrations applied successfully");
    } else {
      console.log("[db] Schema already exists, skipping migration");
    }
  } catch (e) {
    console.log("[db] Migration skipped:", e instanceof Error ? e.message : String(e));
  }

  const port = parseInt(process.env.PORT || "3000");
  serve({ fetch: app.fetch, port }, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}
