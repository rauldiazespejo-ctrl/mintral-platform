import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";

describe("PostgreSQL migrations", () => {
  it("create the complete schema from an empty database", async () => {
    const database = new PGlite();
    const directory = path.resolve("db/migrations-v2");
    const files = (await readdir(directory)).filter((file) => file.endsWith(".sql")).sort();
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const sql = await readFile(path.join(directory, file), "utf8");
      await database.exec(sql.replaceAll("--> statement-breakpoint", ""));
    }
    const tables = await database.query<{ table_name: string }>("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
    const names = tables.rows.map((row) => row.table_name);
    expect(names).toEqual(expect.arrayContaining(["users", "organizations", "organization_members", "projects", "budget_items", "apu_resources", "cronograma_items", "documents", "organization_parameters", "historical_prices"]));

    await database.exec(`
      INSERT INTO organizations (id, name, slug) VALUES (1, 'Test', 'test');
      INSERT INTO projects (id, organization_id, name, monto_total, costo_real) VALUES (1, 1, 'Cascade test', 1000.00, 1125.50);
      INSERT INTO wbs_nodes (id, project_id, code, name) VALUES (1, 1, 'GENERAL', 'General');
      INSERT INTO budget_items (id, wbs_node_id, project_id, description) VALUES (1, 1, 1, 'Partida');
      INSERT INTO apu_resources (budget_item_id, type, description) VALUES (1, 'material', 'Acero');
      INSERT INTO activities (project_id, action) VALUES (1, 'created');
      INSERT INTO price_alerts (project_id, resource_name) VALUES (1, 'Acero');
      INSERT INTO cronograma_items (id, project_id, tipo_documento, nombre) VALUES (1, 1, 'calidad', 'Plan');
      INSERT INTO cronograma_actividad_log (item_id, accion) VALUES (1, 'creo');
      INSERT INTO cronograma_alertas (item_id, tipo) VALUES (1, 'cambio_estado');
      INSERT INTO documents (organization_id, project_id, name, content, status, source_type, source_size, page_count) VALUES (1, 1, 'Pliego', 'Contenido', 'extracted', 'application/pdf', 2048, 3);
      INSERT INTO historical_prices (organization_id, resource_name, category, unit, price, source, observed_at) VALUES (1, 'Acero', 'material', 'kg', 1250.50, 'OC-15', '2026-07-01');
    `);
    const [cost] = (await database.query<{ monto_total: string; costo_real: string }>("SELECT monto_total, costo_real FROM projects WHERE id = 1")).rows;
    expect(cost).toMatchObject({ monto_total: "1000.00", costo_real: "1125.50" });
    const [documentMetadata] = (await database.query<{ source_type: string; source_size: number; page_count: number }>("SELECT source_type, source_size, page_count FROM documents WHERE project_id = 1")).rows;
    expect(documentMetadata).toMatchObject({ source_type: "application/pdf", source_size: 2048, page_count: 3 });
    await database.exec(`
      DELETE FROM projects WHERE id = 1;
    `);
    for (const table of ["projects", "wbs_nodes", "budget_items", "apu_resources", "activities", "price_alerts", "cronograma_items", "cronograma_actividad_log", "cronograma_alertas", "documents"]) {
      const count = await database.query<{ count: number }>(`SELECT COUNT(*)::int AS count FROM ${table}`);
      expect(count.rows[0].count, table).toBe(0);
    }
    const historicalBeforeOrganizationDelete = await database.query<{ count: number }>("SELECT COUNT(*)::int AS count FROM historical_prices");
    expect(historicalBeforeOrganizationDelete.rows[0].count).toBe(1);
    await database.exec("DELETE FROM organizations WHERE id = 1");
    const historicalAfterOrganizationDelete = await database.query<{ count: number }>("SELECT COUNT(*)::int AS count FROM historical_prices");
    expect(historicalAfterOrganizationDelete.rows[0].count).toBe(0);
    await database.close();
  });
});
