import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../lib/env";
import * as schema from "../../db/schema";
import * as relations from "../../db/relations";

const fullSchema = { ...schema, ...relations };

let instance: ReturnType<typeof drizzle<typeof fullSchema>>;

function poolSize(): number {
  const parsed = Number.parseInt(process.env.DB_POOL_MAX ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
}

export function getDb() {
  if (!instance) {
    const client = postgres(env.databaseUrl, {
      prepare: false,
      // Explicit pool tuning for a long-lived server (defaults are conservative).
      max: poolSize(),
      idle_timeout: 30,
      connect_timeout: 10,
    });
    instance = drizzle(client, { schema: fullSchema });
  }
  return instance;
}
