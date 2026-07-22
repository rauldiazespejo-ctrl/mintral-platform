import { TRPCError } from "@trpc/server";
import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import { historicalPrices } from "../db/schema";
import { authedQuery, createRouter, estimatorProcedure, organizationAdminProcedure, reviewerProcedure } from "./middleware";
import { getDb } from "./queries/connection";

const money = z.string().regex(/^\d+(?:\.\d{1,2})?$/, "Use un monto positivo con hasta dos decimales");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "Fecha inválida");
const priceInput = z.object({
  resourceName: z.string().trim().min(2).max(255),
  category: z.string().trim().min(1).max(100),
  unit: z.string().trim().min(1).max(50),
  price: money,
  currency: z.string().trim().length(3).transform((value) => value.toUpperCase()).default("CLP"),
  region: z.string().trim().max(100).optional(),
  source: z.string().trim().min(2).max(500),
  observedAt: date,
});

export async function findHistoricalPrices(input: {
  organizationId: number;
  query?: string;
  category?: string;
  region?: string;
  validationStatus?: "borrador_validacion" | "pendiente_revision" | "aprobado" | "rechazado";
  limit: number;
  offset: number;
}) {
  const conditions: SQL[] = [eq(historicalPrices.organizationId, input.organizationId)];
  if (input.query) conditions.push(or(ilike(historicalPrices.resourceName, `%${input.query}%`), ilike(historicalPrices.source, `%${input.query}%`))!);
  if (input.category) conditions.push(ilike(historicalPrices.category, input.category));
  if (input.region) conditions.push(ilike(historicalPrices.region, input.region));
  if (input.validationStatus) conditions.push(eq(historicalPrices.validationStatus, input.validationStatus));
  return getDb().select().from(historicalPrices).where(and(...conditions))
    .orderBy(desc(historicalPrices.observedAt), desc(historicalPrices.id)).limit(input.limit).offset(input.offset);
}

export const historicalPriceRouter = createRouter({
  list: authedQuery.input(z.object({
    query: z.string().trim().max(255).optional(),
    category: z.string().trim().max(100).optional(),
    region: z.string().trim().max(100).optional(),
    validationStatus: z.enum(["borrador_validacion", "pendiente_revision", "aprobado", "rechazado"]).optional(),
    limit: z.number().int().min(1).max(500).default(100),
    offset: z.number().int().min(0).default(0),
  }).optional()).query(({ input, ctx }) => findHistoricalPrices({ organizationId: ctx.organizationId!, limit: input?.limit ?? 100, offset: input?.offset ?? 0, query: input?.query || undefined, category: input?.category || undefined, region: input?.region || undefined, validationStatus: input?.validationStatus })),

  create: estimatorProcedure.input(priceInput).mutation(async ({ input, ctx }) => {
    const [created] = await getDb().insert(historicalPrices).values({ ...input, organizationId: ctx.organizationId!, observedAt: new Date(`${input.observedAt}T00:00:00Z`), validationStatus: "pendiente_revision", createdBy: ctx.user!.id }).returning();
    return created;
  }),

  import: estimatorProcedure.input(z.object({ rows: z.array(priceInput).min(1).max(500) })).mutation(async ({ input, ctx }) => getDb().transaction(async (tx) => {
    const created = await tx.insert(historicalPrices).values(input.rows.map((row) => ({ ...row, organizationId: ctx.organizationId!, observedAt: new Date(`${row.observedAt}T00:00:00Z`), validationStatus: "pendiente_revision" as const, createdBy: ctx.user!.id }))).returning({ id: historicalPrices.id });
    return { count: created.length };
  })),

  review: reviewerProcedure.input(z.object({ id: z.number().int().positive(), status: z.enum(["aprobado", "rechazado"]) })).mutation(async ({ input, ctx }) => {
    const [candidate] = await getDb().select().from(historicalPrices).where(and(eq(historicalPrices.id, input.id), eq(historicalPrices.organizationId, ctx.organizationId!)));
    if (!candidate) throw new TRPCError({ code: "NOT_FOUND", message: "Precio histórico no encontrado" });
    if (candidate.createdBy === ctx.user!.id) throw new TRPCError({ code: "FORBIDDEN", message: "El autor del precio no puede aprobar su propio registro" });
    const [updated] = await getDb().update(historicalPrices).set({ validationStatus: input.status, reviewedBy: ctx.user!.id, reviewedAt: new Date() })
      .where(and(eq(historicalPrices.id, input.id), eq(historicalPrices.organizationId, ctx.organizationId!))).returning();
    return updated;
  }),

  delete: organizationAdminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    const [deleted] = await getDb().delete(historicalPrices).where(and(eq(historicalPrices.id, input.id), eq(historicalPrices.organizationId, ctx.organizationId!))).returning({ id: historicalPrices.id });
    if (!deleted) throw new TRPCError({ code: "NOT_FOUND", message: "Precio histórico no encontrado" });
    return { id: deleted.id };
  }),
});
