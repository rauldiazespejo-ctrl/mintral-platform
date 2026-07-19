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

// Development-only seed endpoint. Production data is managed exclusively by migrations.
if (!env.isProduction && process.env.ENABLE_DEV_SEED === "true") {
  app.get("/api/seed", async (c) => {
    try {
      const { getDb } = await import("./queries/connection");
      const db = getDb();
      const { sql } = await import("drizzle-orm");
      // Create tables if not exist
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS projects (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          client VARCHAR(255),
          description TEXT,
          type VARCHAR(50) DEFAULT 'superficie',
          status VARCHAR(50) DEFAULT 'borrador',
          region VARCHAR(100),
          comuna VARCHAR(100),
          altitud VARCHAR(20),
          distancia_santiago VARCHAR(50),
          turno VARCHAR(10) DEFAULT '7x7',
          monto_total DECIMAL(18,2),
          fecha_limite TIMESTAMP,
          fecha_inicio TIMESTAMP,
          fecha_termino TIMESTAMP,
          created_by VARCHAR(255),
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          union_id VARCHAR(255) NOT NULL UNIQUE,
          name VARCHAR(255),
          email VARCHAR(320),
          avatar TEXT,
          role VARCHAR(10) DEFAULT 'user',
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW(),
          last_sign_in_at TIMESTAMP DEFAULT NOW()
        );
      `);
      // Check if already seeded
      const [row] = await db.execute(sql<{ c: number | string }>`SELECT COUNT(*) as c FROM projects`);
      const count = Number(row?.c ?? 0);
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
    } catch {
      return c.json({ success: false, error: "Seed operation failed" }, 500);
    }
  });
}

app.all("/api/*", (c) => c.json({ error: "Not Found" }, 404));

export default app;

if (env.isProduction) {
  const { serve } = await import("@hono/node-server");
  const { migrate } = await import("drizzle-orm/postgres-js/migrator");
  const { getDb } = await import("./queries/connection");
  const { serveStaticFiles } = await import("./lib/vite");
  serveStaticFiles(app);

  const migrationsFolder = process.env.MIGRATIONS_FOLDER ?? "db/migrations-v2";
  await migrate(getDb(), { migrationsFolder });
  console.log(`[db] Migrations applied from ${migrationsFolder}`);

  const port = parseInt(process.env.PORT || "3000");
  const server = serve({ fetch: app.fetch, port }, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
  const shutdown = (signal: string) => {
    console.log(`[server] ${signal} received, shutting down`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
}
