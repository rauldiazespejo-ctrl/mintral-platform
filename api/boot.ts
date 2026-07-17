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

// Seed endpoint (production only) — MUST be before catch-all
if (env.isProduction) {
  app.get("/api/seed", async (c) => {
    try {
      const { getDb } = await import("./queries/connection");
      const db = getDb();
      const { sql } = await import("drizzle-orm");
      // Check if already seeded
      const check = await db.execute(sql`SELECT COUNT(*) as c FROM information_schema.tables WHERE table_name = 'projects'`);
      const hasTable = (check as any).rows?.[0]?.c > 0 || (check as any)?.[0]?.c > 0;
      if (!hasTable) {
        return c.json({ success: false, error: "Tables not created yet" }, 503);
      }
      const existing = await db.execute(sql`SELECT COUNT(*) as c FROM projects`);
      const count = (existing as any).rows?.[0]?.c || (existing as any)?.[0]?.c || 0;
      if (count > 0) {
        return c.json({ success: true, message: "Already seeded", projects: count });
      }
      // Insert seed data directly
      await db.execute(sql`INSERT INTO projects (name, client, type, status, region, turno, created_by, created_at) VALUES
        ('Proyecto Rajo Norte — Fase II', 'Codelco El Teniente', 'superficie', 'enviado', 'Región del Libertador Bernardo O''Higgins', '7x7', 'admin', NOW()),
        ('Expansión Andina 244', 'Codelco División Andina', 'subterranea', 'ganado', 'Región Metropolitana', '7x7', 'admin', NOW()),
        ('Construcción de Puerto Mineral', 'Antofagasta Minerals', 'industrial', 'en_revision', 'Región de Antofagasta', '14x14', 'admin', NOW()),
        ('Planta Desalinizadora', 'BHP Escondida', 'industrial', 'borrador', 'Región de Antofagasta', '5x2', 'admin', NOW())
      `);
      return c.json({ success: true, message: "Seed completed" });
    } catch (e) {
      return c.json({ success: false, error: e instanceof Error ? e.message : String(e) }, 500);
    }
  });
}

app.all("/api/*", (c) => c.json({ error: "Not Found" }, 404));

export default app;

if (env.isProduction) {
  const { serve } = await import("@hono/node-server");
  const { serveStaticFiles } = await import("./lib/vite");
  serveStaticFiles(app);

  // Auto-create tables on first start
  try {
    const { getDb } = await import("./queries/connection");
    const db = getDb();
    await db.execute(await import("drizzle-orm").then(m => m.sql`SELECT 1`));
    console.log("[db] Connection OK");
  } catch (e) {
    console.log("[db] Connection failed:", e instanceof Error ? e.message : String(e));
  }

  const port = parseInt(process.env.PORT || "3000");
  serve({ fetch: app.fetch, port }, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}
