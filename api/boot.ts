import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { HttpBindings } from "@hono/node-server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "./router";
import { createContext } from "./context";
import { env } from "./lib/env";
import { createOAuthCallbackHandler, createOAuthStartHandler } from "./kimi/auth";
import { createAuthConfigHandler, createLocalLoginHandler } from "./local-auth";
import { Paths } from "@contracts/constants";
import health from "./routes/health";
import { securityHeaders, corsMiddleware, correlationId, requestLogger, validateContentType, generalRateLimit, aiRateLimit, authRateLimit, globalErrorHandler } from "./lib/security";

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
// Also expose health probes under /api so they are reachable in local
// development, where the Vite dev server only forwards /api/* to Hono.
app.route("/api", health);

// OAuth callback
app.get(Paths.authConfig, createAuthConfigHandler());
app.use(Paths.localLogin, authRateLimit);
app.post(Paths.localLogin, createLocalLoginHandler());
app.get(Paths.oauthStart, createOAuthStartHandler());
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
  const { migrate } = await import("drizzle-orm/postgres-js/migrator");
  const { getDb } = await import("./queries/connection");
  const { serveStaticFiles } = await import("./lib/vite");
  serveStaticFiles(app);

  // Migrations on boot are convenient for single-instance deploys but race
  // when multiple instances start together. Set MIGRATE_ON_BOOT=false and run
  // `npm run db:migrate` as a release/pre-deploy step instead.
  if (process.env.MIGRATE_ON_BOOT !== "false") {
    const migrationsFolder = process.env.MIGRATIONS_FOLDER ?? "db/migrations-v2";
    await migrate(getDb(), { migrationsFolder });
    console.log(`[db] Migrations applied from ${migrationsFolder}`);
  }
  const { processDueReportJobs, purgeOldReportJobs } = await import("./report-router");
  const processReports = () => processDueReportJobs().then(result => {
    if (result.claimed) console.log(`[reports] processed=${result.completed} failed=${result.failed}`);
  }).catch(error => console.error("[reports] queue error", error));
  void processReports();
  const reportWorker = setInterval(processReports, 30_000);
  reportWorker.unref();
  // Daily housekeeping: drop finished report jobs older than 30 days so the
  // base64 payloads do not bloat the database.
  const purgeReports = () => purgeOldReportJobs().then(result => {
    if (result.removed) console.log(`[reports] purged=${result.removed}`);
  }).catch(error => console.error("[reports] purge error", error));
  void purgeReports();
  const purgeWorker = setInterval(purgeReports, 24 * 60 * 60 * 1000);
  purgeWorker.unref();

  const port = parseInt(process.env.PORT || "3000");
  const server = serve({ fetch: app.fetch, port }, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
  const shutdown = (signal: string) => {
    console.log(`[server] ${signal} received, shutting down`);
    clearInterval(reportWorker);
    clearInterval(purgeWorker);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
}
