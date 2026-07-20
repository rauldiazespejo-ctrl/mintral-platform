/**
 * Seed de desarrollo para datos transaccionales — Mintral
 *
 * Inserta 5 registros en historical_prices con datos mineros chilenos
 * realistas usando la conexión existente de la aplicación.
 * Usa organizationId fijo = 1 (asumiendo que es la organización del admin
 * local creada por scripts/seed.ts).
 *
 * Uso:
 *   npx tsx db/seed-dev.ts
 *
 * Requiere DATABASE_URL en .env
 */

import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { getDb } from "../api/queries/connection";
import { historicalPrices } from "./schema";

const stats = { created: 0, skipped: 0 };
function logCreated(what: string) {
  stats.created++;
  console.log(`[seed-dev] creado:   ${what}`);
}
function logSkipped(what: string) {
  stats.skipped++;
  console.log(`[seed-dev] omitido:  ${what} (ya existe)`);
}

const ORGANIZATION_ID = 1;

type PriceSeed = {
  resourceName: string;
  category: string;
  unit: string;
  price: string;
  region: string;
  source: string;
  observedAt: string;
};

const PRICE_SEEDS: PriceSeed[] = [
  {
    resourceName: "Cobre Grado A 99,99 % LME",
    category: "commodities",
    unit: "lb",
    price: "4.12",
    region: "Internacional — LME London",
    source: "London Metal Exchange — Settlement Price (USD/lb), enero 2026",
    observedAt: "2026-01-15",
  },
  {
    resourceName: "Acero estructural A36",
    category: "materiales",
    unit: "kg",
    price: "1350.00",
    region: "Región Metropolitana",
    source: "Boletín INE — Índice de Precios de Materiales de la Construcción, diciembre 2025",
    observedAt: "2025-12-01",
  },
  {
    resourceName: "Jornal ayudante minería — turno 7x7",
    category: "mano_obra",
    unit: "hh",
    price: "12800.00",
    region: "Región de Antofagasta",
    source: "Sueldos mercado minería — Reporte HayGroup Faenas Mineras 2025 (anexo turno 7x7)",
    observedAt: "2025-11-15",
  },
  {
    resourceName: "Arriendo camión grúa todo terreno 25 ton",
    category: "equipos",
    unit: "hr",
    price: "62000.00",
    region: "Región de Valparaíso",
    source: "Cotización Empresa de Arriendo de Equipos EAE S.A. — N° COT-2025-88412, diciembre 2025",
    observedAt: "2025-12-20",
  },
  {
    resourceName: "Hormigón H-30 (incluye bombeo)",
    category: "materiales",
    unit: "m3",
    price: "235000.00",
    region: "Región de Valparaíso",
    source: "Tarifario Hormigonera del Pacífico 2025 — vigente desde octubre 2025",
    observedAt: "2025-10-01",
  },
];

async function main() {
  const db = getDb();

  console.log("[seed-dev] Insertando 5 precios históricos para datos de prueba…\n");

  for (const seed of PRICE_SEEDS) {
    const observedAt = new Date(`${seed.observedAt}T12:00:00Z`);

    // Verificar si ya existe (mismo resourceName + fecha)
    const existing = await db
      .select({ id: historicalPrices.id })
      .from(historicalPrices)
      .where(
        and(
          eq(historicalPrices.organizationId, ORGANIZATION_ID),
          eq(historicalPrices.resourceName, seed.resourceName),
          eq(historicalPrices.observedAt, observedAt),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      logSkipped(`"${seed.resourceName}" (${seed.observedAt})`);
      continue;
    }

    await db.insert(historicalPrices).values({
      organizationId: ORGANIZATION_ID,
      resourceName: seed.resourceName,
      category: seed.category,
      unit: seed.unit,
      price: seed.price,
      currency: "CLP",
      region: seed.region,
      source: seed.source,
      validationStatus: "aprobado",
      observedAt,
    });

    logCreated(
      `"${seed.resourceName}" $${Number(seed.price).toLocaleString("es-CL")}/${seed.unit} (${seed.observedAt})`,
    );
  }

  console.log(`\n[seed-dev] Resumen: ${stats.created} creados, ${stats.skipped} omitidos`);
  console.log("[seed-dev] OK — seed-dev completado.");
}

main().catch((error) => {
  console.error("[seed-dev] ERROR:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
