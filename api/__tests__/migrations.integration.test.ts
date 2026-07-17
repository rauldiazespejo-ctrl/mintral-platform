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
    expect(names).toEqual(expect.arrayContaining(["users", "organizations", "organization_members", "projects", "budget_items", "apu_resources", "cronograma_items", "documents", "organization_parameters"]));
    await database.close();
  });
});
