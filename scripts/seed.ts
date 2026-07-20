/**
 * Seed de desarrollo — Mintral
 *
 * Inserta datos realistas de minería chilena para el usuario administrador
 * local (admin@mintral.local) y su organización. Es idempotente: verifica por
 * nombre/slug/fecha antes de insertar y omite lo que ya existe.
 *
 * Doble guarda de seguridad:
 *   - NODE_ENV debe ser "development"
 *   - ENABLE_DEV_SEED debe ser "true"
 *
 * Uso:
 *   ENABLE_DEV_SEED=true npm run db:seed
 *
 * Carga de entorno: igual que el backend (api/lib/env.ts), vía dotenv/config.
 */
import "dotenv/config";
import { and, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../db/schema";

const {
  users,
  organizations,
  organizationMembers,
  projects,
  wbsNodes,
  budgetItems,
  apuResources,
  cronogramaItems,
  historicalPrices,
} = schema;

/* ------------------------------------------------------------------ */
/*  Guardas de seguridad                                              */
/* ------------------------------------------------------------------ */

if (process.env.NODE_ENV !== "development") {
  console.error(`[seed] ABORTADO: NODE_ENV debe ser "development" (actual: "${process.env.NODE_ENV ?? "(no definido)"}").`);
  process.exit(1);
}
if (process.env.ENABLE_DEV_SEED !== "true") {
  console.error('[seed] ABORTADO: ENABLE_DEV_SEED debe ser "true". Ejecuta: ENABLE_DEV_SEED=true npm run db:seed');
  process.exit(1);
}
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("[seed] ABORTADO: DATABASE_URL no está definida. Configúrala en .env antes de sembrar.");
  process.exit(1);
}

const sql = postgres(databaseUrl, { prepare: false });
const db = drizzle(sql, { schema });

const stats = { created: 0, skipped: 0 };
function logCreated(what: string) { stats.created++; console.log(`[seed] creado:   ${what}`); }
function logSkipped(what: string) { stats.skipped++; console.log(`[seed] omitido:  ${what} (ya existe)`); }

/* ------------------------------------------------------------------ */
/*  1. Usuario admin y organización                                   */
/* ------------------------------------------------------------------ */

const ADMIN_EMAIL = "admin@mintral.local";
const ADMIN_UNION_ID = `local:${ADMIN_EMAIL}`;

async function ensureAdminAndOrganization() {
  let [user] = await db.select().from(users).where(eq(users.unionId, ADMIN_UNION_ID)).limit(1);
  if (!user) {
    [user] = await db.insert(users).values({
      unionId: ADMIN_UNION_ID,
      name: "Administrador Mintral",
      email: ADMIN_EMAIL,
      role: "admin",
    }).returning();
    logCreated(`usuario ${ADMIN_UNION_ID} (id ${user.id})`);
  } else {
    logSkipped(`usuario ${ADMIN_UNION_ID} (id ${user.id})`);
  }

  let [membership] = await db.select().from(organizationMembers)
    .where(eq(organizationMembers.userId, user.id)).limit(1);
  if (!membership) {
    const slug = `org-admin-mintral-${user.id}`;
    let [organization] = await db.select().from(organizations).where(eq(organizations.slug, slug)).limit(1);
    if (!organization) {
      [organization] = await db.insert(organizations).values({
        name: "Administrador Mintral — Organización",
        slug,
      }).returning();
      logCreated(`organización "${organization.name}" (id ${organization.id})`);
    }
    [membership] = await db.insert(organizationMembers).values({
      organizationId: organization.id,
      userId: user.id,
      role: "owner",
    }).returning();
    logCreated(`membresía owner usuario ${user.id} → organización ${organization.id}`);
  } else {
    logSkipped(`membresía de usuario ${user.id} (organización ${membership.organizationId})`);
  }
  return { user, organizationId: membership.organizationId };
}

/* ------------------------------------------------------------------ */
/*  2. Proyecto                                                       */
/* ------------------------------------------------------------------ */

const PROJECT_NAME = "Mantenimiento Mina El Roble — División Andina";

async function ensureProject(organizationId: number, createdBy: string) {
  const existing = await db.select().from(projects)
    .where(and(eq(projects.organizationId, organizationId), eq(projects.name, PROJECT_NAME))).limit(1);
  if (existing.length > 0) {
    logSkipped(`proyecto "${PROJECT_NAME}" (id ${existing[0].id})`);
    return existing[0];
  }
  const [project] = await db.insert(projects).values({
    organizationId,
    name: PROJECT_NAME,
    code: "MEL-2026-014",
    client: "Codelco — División Andina",
    description: "Mantenimiento mayor de planta concentradora y obras civiles asociadas en faena El Roble. Incluye movimiento de tierras, hormigones, montaje mecánico y cierre de faena.",
    type: "subterranea",
    status: "en_revision",
    region: "Región de Valparaíso",
    comuna: "Los Andes",
    altitud: "2.400 msnm",
    distanciaSantiago: "120 km",
    turno: "7x7",
    montoTotal: "712100000.00",
    fechaLimite: new Date("2026-02-20T12:00:00Z"),
    fechaInicio: new Date("2026-03-02T12:00:00Z"),
    fechaTermino: new Date("2026-09-30T12:00:00Z"),
    createdBy,
    dataStatus: "pendiente_revision",
    sourceLabel: "Bases de licitación Codelco División Andina — Licitación ID 1000045621 (Mercado Público, enero 2026)",
  }).returning();
  logCreated(`proyecto "${PROJECT_NAME}" (id ${project.id})`);
  return project;
}

/* ------------------------------------------------------------------ */
/*  3. WBS + partidas de presupuesto                                  */
/* ------------------------------------------------------------------ */

const BUDGET_SOURCE = "APU propio — Oferta MEL-2026-014 (revisión interna enero 2026)";

type BudgetSeed = {
  code: string;
  name: string;
  unit: string;
  quantity: string;
  rendimiento: string;
  unitPrice: string;
};

const BUDGET_SEEDS: BudgetSeed[] = [
  { code: "01.01", name: "Movimiento de tierras — excavación y relleno", unit: "m3", quantity: "12500", rendimiento: "180 m3/día", unitPrice: "8900.00" },
  { code: "02.01", name: "Obras civiles — hormigón armado H-30", unit: "m3", quantity: "850", rendimiento: "12 m3/día", unitPrice: "245000.00" },
  { code: "03.01", name: "Montaje mecánico — estructuras y correas", unit: "ton", quantity: "120", rendimiento: "0,8 ton/día", unitPrice: "1850000.00" },
  { code: "04.01", name: "Instalaciones eléctricas — sala eléctrica", unit: "gl", quantity: "1", rendimiento: "global", unitPrice: "145000000.00" },
  { code: "05.01", name: "Cierre y restauración de áreas", unit: "m2", quantity: "8000", rendimiento: "400 m2/día", unitPrice: "3200.00" },
];

async function ensureBudget(projectId: number) {
  const [chapter] = await db.select().from(wbsNodes)
    .where(and(eq(wbsNodes.projectId, projectId), eq(wbsNodes.code, "01"))).limit(1);
  let chapterId = chapter?.id;
  if (!chapterId) {
    const [created] = await db.insert(wbsNodes).values({
      projectId, code: "01", name: "Obras de mantenimiento mayor", type: "capitulo", order: 1,
    }).returning();
    chapterId = created.id;
    logCreated(`WBS capítulo "01 Obras de mantenimiento mayor" (id ${chapterId})`);
  } else {
    logSkipped(`WBS capítulo "01" (id ${chapterId})`);
  }

  const itemIds = new Map<string, number>();
  for (const [index, seed] of BUDGET_SEEDS.entries()) {
    const existing = await db.select().from(wbsNodes)
      .where(and(eq(wbsNodes.projectId, projectId), eq(wbsNodes.code, seed.code))).limit(1);
    let nodeId = existing[0]?.id;
    if (!nodeId) {
      const [node] = await db.insert(wbsNodes).values({
        projectId, code: seed.code, name: seed.name, type: "partida", parentId: chapterId, order: index + 1,
      }).returning();
      nodeId = node.id;
      logCreated(`WBS partida "${seed.code} ${seed.name}" (id ${nodeId})`);
    }

    const existingItem = await db.select().from(budgetItems)
      .where(and(eq(budgetItems.projectId, projectId), eq(budgetItems.description, seed.name))).limit(1);
    if (existingItem.length > 0) {
      logSkipped(`partida "${seed.name}" (id ${existingItem[0].id})`);
      itemIds.set(seed.code, existingItem[0].id);
      continue;
    }
    const total = (Number(seed.quantity) * Number(seed.unitPrice)).toFixed(2);
    const [item] = await db.insert(budgetItems).values({
      wbsNodeId: nodeId,
      projectId,
      description: seed.name,
      unit: seed.unit,
      quantity: seed.quantity,
      rendimiento: seed.rendimiento,
      unitPrice: seed.unitPrice,
      totalPrice: total,
      formula: `${seed.quantity} ${seed.unit} × $${Number(seed.unitPrice).toLocaleString("es-CL")} CLP`,
      currency: "CLP",
      source: BUDGET_SOURCE,
      validationStatus: "pendiente_revision",
    }).returning();
    itemIds.set(seed.code, item.id);
    logCreated(`partida "${seed.name}" (id ${item.id}, total $${Number(total).toLocaleString("es-CL")} CLP)`);
  }
  return itemIds;
}

/* ------------------------------------------------------------------ */
/*  4. Recursos APU                                                   */
/* ------------------------------------------------------------------ */

type ApuSeed = {
  budgetCode: string;
  type: "mano_obra" | "material" | "equipo" | "subcontrato";
  description: string;
  unit: string;
  quantity: string;
  unitPrice: string;
  rendimiento?: string;
};

const APU_SOURCE = "Cuadrilla y rendimientos — experiencia contratos División Andina 2023-2025 (registro interno)";

const APU_SEEDS: ApuSeed[] = [
  // Movimiento de tierras
  { budgetCode: "01.01", type: "mano_obra", description: "Operador excavadora (turno 7x7)", unit: "hh", quantity: "2800", unitPrice: "18500.00", rendimiento: "1 hh por hora-máquina" },
  { budgetCode: "01.01", type: "mano_obra", description: "Maestro primera excavación", unit: "hh", quantity: "1400", unitPrice: "16000.00", rendimiento: "0,5 hh por hora-máquina" },
  { budgetCode: "01.01", type: "equipo", description: "Excavadora CAT 336 (36 ton)", unit: "hr", quantity: "1400", unitPrice: "85000.00", rendimiento: "90 m3/hr" },
  { budgetCode: "01.01", type: "equipo", description: "Camión tolva 30 m3", unit: "hr", quantity: "2100", unitPrice: "62000.00", rendimiento: "ciclo 40 min" },
  // Obras civiles — hormigón
  { budgetCode: "02.01", type: "material", description: "Cemento Portland especial (saco 42,5 kg)", unit: "saco", quantity: "5950", unitPrice: "7800.00", rendimiento: "7 sacos/m3" },
  { budgetCode: "02.01", type: "material", description: "Acero de refuerzo A630-420H", unit: "kg", quantity: "76500", unitPrice: "1250.00", rendimiento: "90 kg/m3" },
  { budgetCode: "02.01", type: "mano_obra", description: "Maestro hormigonero", unit: "hh", quantity: "3400", unitPrice: "15800.00", rendimiento: "4 hh/m3" },
  { budgetCode: "02.01", type: "equipo", description: "Planta de hormigón móvil 30 m3/h", unit: "hr", quantity: "680", unitPrice: "45000.00", rendimiento: "30 m3/hr" },
];

async function ensureApuResources(itemIds: Map<string, number>) {
  for (const seed of APU_SEEDS) {
    const budgetItemId = itemIds.get(seed.budgetCode);
    if (!budgetItemId) continue;
    const existing = await db.select().from(apuResources)
      .where(and(
        eq(apuResources.budgetItemId, budgetItemId),
        eq(apuResources.description, seed.description),
        eq(apuResources.type, seed.type),
      )).limit(1);
    if (existing.length > 0) {
      logSkipped(`APU "${seed.description}" (id ${existing[0].id})`);
      continue;
    }
    const total = (Number(seed.quantity) * Number(seed.unitPrice)).toFixed(2);
    await db.insert(apuResources).values({
      budgetItemId,
      type: seed.type,
      description: seed.description,
      unit: seed.unit,
      quantity: seed.quantity,
      unitPrice: seed.unitPrice,
      totalPrice: total,
      rendimiento: seed.rendimiento,
      currency: "CLP",
      source: APU_SOURCE,
      validationStatus: "pendiente_revision",
    });
    logCreated(`APU "${seed.description}" en partida ${seed.budgetCode} (total $${Number(total).toLocaleString("es-CL")} CLP)`);
  }
}

/* ------------------------------------------------------------------ */
/*  5. Cronograma documental                                          */
/* ------------------------------------------------------------------ */

type CronogramaSeed = {
  tipoDocumento: "calidad" | "hse" | "medio_ambiente" | "revision_presupuesto" | "aprobacion_presupuesto";
  nombre: string;
  responsable: string;
  etapa: "elaboracion" | "revision" | "aprobacion" | "completado" | "atrasado";
  estado: "pendiente" | "en_progreso" | "en_revision" | "aprobado" | "rechazado" | "completado" | "atrasado";
  prioridad: "baja" | "media" | "alta" | "critica";
  fechaInicio: string;
  fechaLimite: string;
  fechaCompletado?: string;
  progreso: number;
};

const CRONOGRAMA_SEEDS: CronogramaSeed[] = [
  { tipoDocumento: "calidad", nombre: "Plan de calidad de la oferta", responsable: "J. Paredes", etapa: "completado", estado: "completado", prioridad: "alta", fechaInicio: "2026-01-12", fechaLimite: "2026-01-30", fechaCompletado: "2026-01-28", progreso: 100 },
  { tipoDocumento: "hse", nombre: "Programa HSE y matriz de riesgos", responsable: "M. González", etapa: "aprobacion", estado: "en_revision", prioridad: "critica", fechaInicio: "2026-01-15", fechaLimite: "2026-02-13", progreso: 80 },
  { tipoDocumento: "medio_ambiente", nombre: "Declaración de impacto ambiental de faenas", responsable: "R. Soto", etapa: "revision", estado: "en_progreso", prioridad: "alta", fechaInicio: "2026-01-20", fechaLimite: "2026-02-27", progreso: 55 },
  { tipoDocumento: "revision_presupuesto", nombre: "Revisión interna del presupuesto", responsable: "A. Fuentes", etapa: "elaboracion", estado: "pendiente", prioridad: "media", fechaInicio: "2026-02-02", fechaLimite: "2026-02-18", progreso: 10 },
  { tipoDocumento: "aprobacion_presupuesto", nombre: "Aprobación gerencial del presupuesto", responsable: "Gerencia Comercial", etapa: "elaboracion", estado: "pendiente", prioridad: "alta", fechaInicio: "2026-02-19", fechaLimite: "2026-02-20", progreso: 0 },
  { tipoDocumento: "hse", nombre: "Certificación reglamento interno actualizado", responsable: "M. González", etapa: "atrasado", estado: "atrasado", prioridad: "media", fechaInicio: "2026-01-05", fechaLimite: "2026-01-23", progreso: 35 },
];

async function ensureCronograma(projectId: number) {
  for (const seed of CRONOGRAMA_SEEDS) {
    const existing = await db.select().from(cronogramaItems)
      .where(and(eq(cronogramaItems.projectId, projectId), eq(cronogramaItems.nombre, seed.nombre))).limit(1);
    if (existing.length > 0) {
      logSkipped(`cronograma "${seed.nombre}" (id ${existing[0].id})`);
      continue;
    }
    await db.insert(cronogramaItems).values({
      projectId,
      tipoDocumento: seed.tipoDocumento,
      nombre: seed.nombre,
      responsable: seed.responsable,
      etapa: seed.etapa,
      estado: seed.estado,
      prioridad: seed.prioridad,
      fechaInicio: new Date(`${seed.fechaInicio}T12:00:00Z`),
      fechaLimite: new Date(`${seed.fechaLimite}T12:00:00Z`),
      fechaCompletado: seed.fechaCompletado ? new Date(`${seed.fechaCompletado}T12:00:00Z`) : undefined,
      progresoPorcentaje: seed.progreso,
    });
    logCreated(`cronograma "${seed.nombre}" (${seed.estado}, vence ${seed.fechaLimite})`);
  }
}

/* ------------------------------------------------------------------ */
/*  6. Precios históricos (fuente siempre obligatoria)                */
/* ------------------------------------------------------------------ */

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
  { resourceName: "Cemento Portland especial (saco 42,5 kg)", category: "materiales", unit: "saco", price: "7650.00", region: "Región Metropolitana", source: "Colegio de Ingenieros de Chile — Boletín de precios de la construcción, octubre 2025", observedAt: "2025-10-15" },
  { resourceName: "Cemento Portland especial (saco 42,5 kg)", category: "materiales", unit: "saco", price: "7800.00", region: "Región Metropolitana", source: "Colegio de Ingenieros de Chile — Boletín de precios de la construcción, enero 2026", observedAt: "2026-01-15" },
  { resourceName: "Acero de refuerzo A630-420H", category: "materiales", unit: "kg", price: "1190.00", region: "Región de Valparaíso", source: "Cotización Comercial Aceros S.A. — N° 45871, noviembre 2025", observedAt: "2025-11-20" },
  { resourceName: "Jornal maestro primera minería", category: "mano_obra", unit: "hh", price: "16200.00", region: "Región de Valparaíso", source: "Contrato colectivo faenas División Andina 2025 — anexo de remuneraciones", observedAt: "2025-12-01" },
  { resourceName: "Arriendo excavadora 36 ton con operador", category: "equipos", unit: "hr", price: "88000.00", region: "Región de Valparaíso", source: "Cotización Finning Cat — N° FIN-2025-11834, diciembre 2025", observedAt: "2025-12-10" },
];

async function ensureHistoricalPrices(organizationId: number) {
  for (const seed of PRICE_SEEDS) {
    const observedAt = new Date(`${seed.observedAt}T12:00:00Z`);
    const existing = await db.select().from(historicalPrices)
      .where(and(
        eq(historicalPrices.organizationId, organizationId),
        eq(historicalPrices.resourceName, seed.resourceName),
        eq(historicalPrices.observedAt, observedAt),
      )).limit(1);
    if (existing.length > 0) {
      logSkipped(`precio histórico "${seed.resourceName}" (${seed.observedAt})`);
      continue;
    }
    await db.insert(historicalPrices).values({
      organizationId,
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
    logCreated(`precio histórico "${seed.resourceName}" $${Number(seed.price).toLocaleString("es-CL")}/${seed.unit} (${seed.observedAt})`);
  }
}

/* ------------------------------------------------------------------ */
/*  7. Resumen con conteos reales                                     */
/* ------------------------------------------------------------------ */

async function printSummary(organizationId: number, projectId: number) {
  const projectItems = await db.select({ id: budgetItems.id }).from(budgetItems).where(eq(budgetItems.projectId, projectId));
  const itemIds = projectItems.map((row) => row.id);
  const apuRows = itemIds.length > 0
    ? await db.select({ id: apuResources.id }).from(apuResources).where(inArray(apuResources.budgetItemId, itemIds))
    : [];

  const wbs = await db.select({ id: wbsNodes.id }).from(wbsNodes).where(eq(wbsNodes.projectId, projectId));
  const crono = await db.select({ id: cronogramaItems.id }).from(cronogramaItems).where(eq(cronogramaItems.projectId, projectId));
  const prices = await db.select({ id: historicalPrices.id }).from(historicalPrices).where(eq(historicalPrices.organizationId, organizationId));

  console.log("\n[seed] ─── Resumen ───────────────────────────────");
  console.log(`[seed] wbs_nodes (proyecto ${projectId}):        ${wbs.length}`);
  console.log(`[seed] budget_items (proyecto ${projectId}):     ${projectItems.length}`);
  console.log(`[seed] apu_resources (proyecto ${projectId}):    ${apuRows.length}`);
  console.log(`[seed] cronograma_items (proyecto ${projectId}): ${crono.length}`);
  console.log(`[seed] historical_prices (org ${organizationId}):  ${prices.length}`);
  console.log(`[seed] esta corrida: ${stats.created} creados, ${stats.skipped} omitidos`);
  console.log("[seed] ─────────────────────────────────────────────\n");
}

/* ------------------------------------------------------------------ */
/*  Main                                                              */
/* ------------------------------------------------------------------ */

try {
  console.log("[seed] Iniciando seed de desarrollo (NODE_ENV=development, ENABLE_DEV_SEED=true)");
  const { user, organizationId } = await ensureAdminAndOrganization();
  const project = await ensureProject(organizationId, user.email ?? ADMIN_EMAIL);
  const itemIds = await ensureBudget(project.id);
  await ensureApuResources(itemIds);
  await ensureCronograma(project.id);
  await ensureHistoricalPrices(organizationId);
  await printSummary(organizationId, project.id);
  console.log("[seed] OK — seed completado.");
} catch (error) {
  console.error("[seed] ERROR:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await sql.end();
}
