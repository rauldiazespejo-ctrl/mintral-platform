import { getDb } from "../api/queries/connection.js";
import { projects, wbsNodes, budgetItems, apuResources, priceAlerts, activities } from "../db/schema.js";

async function seed() {
  const db = getDb();

  console.log("[seed] Inserting sample projects...");
  const [p1] = await db.insert(projects).values([
    {
      name: "Proyecto Rajo Norte — Fase II",
      client: "Codelco División El Teniente",
      description: "Ampliación de rajo abierto para extracción de cobre.",
      type: "superficie",
      status: "enviado",
      region: "Región del Libertador Bernardo O'Higgins",
      comuna: "Rancagua",
      altitud: "1.800 msnm",
      distanciaSantiago: "120 km",
      turno: "7x7",
      montoTotal: "4250000000",
      fechaLimite: new Date("2025-07-10"),
      fechaInicio: new Date("2025-08-15"),
      createdBy: "admin",
    },
  ]).returning({ id: projects.id });

  console.log(`[seed] Project created: id=${p1.id}`);
  console.log("[seed] Done!");
}

seed().catch((e) => {
  console.error("[seed] Failed:", e);
  process.exit(1);
});
