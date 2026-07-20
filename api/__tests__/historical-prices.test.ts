import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../../db/schema";
import type { TrpcContext } from "../context";

const dbState = vi.hoisted(() => ({ db: undefined as unknown }));
vi.mock("../queries/connection", () => ({ getDb: () => dbState.db }));
import { historicalPriceRouter } from "../price-router";

let database: PGlite;
const context = (role: TrpcContext["organizationRole"], organizationId = 1, userId = 1): TrpcContext => ({ req: new Request("https://example.test/api/trpc"), resHeaders: new Headers(), user: { id: userId, unionId: `user-${userId}`, name: "Usuario", email: null, avatar: null, role: "user" as const, createdAt: new Date(), updatedAt: new Date(), lastSignInAt: new Date() }, organizationId, organizationRole: role });

beforeAll(async () => {
  database = new PGlite();
  for (const file of (await readdir(path.resolve("db/migrations-v2"))).filter((name) => name.endsWith(".sql")).sort()) {
    await database.exec((await readFile(path.resolve("db/migrations-v2", file), "utf8")).replaceAll("--> statement-breakpoint", ""));
  }
  dbState.db = drizzle(database, { schema });
});

beforeEach(async () => {
  await database.exec(`
    TRUNCATE historical_prices, organizations, users RESTART IDENTITY CASCADE;
    INSERT INTO users (union_id, name) VALUES ('user-1', 'Estimador'), ('user-2', 'Revisor');
    INSERT INTO organizations (name, slug) VALUES ('Mintral', 'mintral'), ('Externa', 'externa');
    INSERT INTO historical_prices (organization_id, resource_name, category, unit, price, region, source, observed_at) VALUES
      (1, 'Acero A36', 'material', 'kg', 1250.50, 'Antofagasta', 'OC-15', '2026-07-01'),
      (2, 'Dato ajeno', 'material', 'kg', 999.00, 'Atacama', 'Externa', '2026-07-02');
  `);
});

afterAll(async () => database.close());

describe("historical price operations", () => {
  it("searches only organization-owned traceable records", async () => {
    const caller = historicalPriceRouter.createCaller(context("viewer"));
    const rows = await caller.list({ query: "OC-15", region: "Antofagasta", limit: 20, offset: 0 });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ resourceName: "Acero A36", source: "OC-15", organizationId: 1 });
  });

  it("creates and atomically imports validated prices", async () => {
    const caller = historicalPriceRouter.createCaller(context("estimator"));
    const created = await caller.create({ resourceName: "Petróleo", category: "combustible", unit: "l", price: "980.25", currency: "clp", source: "Factura 10", observedAt: "2026-07-03" });
    expect(created).toMatchObject({ currency: "CLP", price: "980.25", validationStatus: "pendiente_revision", createdBy: 1 });
    await expect(caller.import({ rows: [
      { resourceName: "Cemento", category: "material", unit: "kg", price: "150.00", currency: "CLP", source: "Proveedor A", observedAt: "2026-06-01" },
      { resourceName: "Operador", category: "mano_obra", unit: "hh", price: "15000.00", currency: "CLP", source: "Contrato colectivo", observedAt: "2026-06-15" },
    ] })).resolves.toEqual({ count: 2 });
    expect(await caller.list({ limit: 100, offset: 0 })).toHaveLength(4);
    await expect(caller.review({ id: created.id, status: "aprobado" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(historicalPriceRouter.createCaller(context("reviewer", 1, 2)).review({ id: created.id, status: "aprobado" })).resolves.toMatchObject({ validationStatus: "aprobado", reviewedBy: 2 });
  });

  it("restricts writes by role and prevents cross-organization deletion", async () => {
    const viewer = historicalPriceRouter.createCaller(context("viewer"));
    await expect(viewer.create({ resourceName: "Acero", category: "material", unit: "kg", price: "1.00", currency: "CLP", source: "Fuente", observedAt: "2026-07-01" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    const admin = historicalPriceRouter.createCaller(context("admin"));
    await expect(admin.delete({ id: 2 })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(admin.delete({ id: 1 })).resolves.toEqual({ id: 1 });
  });
});
