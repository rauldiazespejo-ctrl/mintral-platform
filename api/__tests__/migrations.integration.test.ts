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
    expect(names).toEqual(expect.arrayContaining(["users", "organizations", "organization_members", "projects", "budget_items", "apu_resources", "cronograma_items", "documents", "document_pages", "extracted_facts", "data_quality_issues", "organization_parameters", "historical_prices"]));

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
      INSERT INTO documents (organization_id, project_id, name, content, status, classification, checksum_sha256, source_type, source_size, page_count) VALUES (1, 1, 'Pliego', 'Contenido', 'borrador_validacion', 'interno', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'application/pdf', 2048, 3);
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

  it("upgrades the legacy production schema without deleting existing data", async () => {
    const database = new PGlite();
    await database.exec(`
      CREATE TABLE projects (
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
      CREATE TABLE users (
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
      INSERT INTO projects (name, type, status, turno)
      VALUES ('Proyecto existente', 'industrial', 'ganado', '14x14');
    `);

    const directory = path.resolve("db/migrations-v2");
    const files = (await readdir(directory)).filter((file) => file.endsWith(".sql")).sort();
    for (const file of files) {
      const sql = await readFile(path.join(directory, file), "utf8");
      await database.exec(sql.replaceAll("--> statement-breakpoint", ""));
    }

    const [project] = (await database.query<{ name: string; costo_real: string | null; organization_id: number | null }>(
      "SELECT name, costo_real, organization_id FROM projects WHERE name = 'Proyecto existente'",
    )).rows;
    expect(project).toEqual({ name: "Proyecto existente", costo_real: null, organization_id: null });

    const tables = await database.query<{ table_name: string }>("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
    expect(tables.rows.map((row) => row.table_name)).toEqual(expect.arrayContaining(["organizations", "budget_items", "documents", "historical_prices"]));
    await database.close();
  });
});
