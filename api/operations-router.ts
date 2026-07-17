import { TRPCError } from "@trpc/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { apuResources, budgetItems, documents, organizationParameters, wbsNodes } from "../db/schema";
import { requireOrganizationProject } from "./lib/authorization";
import { authedQuery, createRouter, estimatorProcedure, organizationAdminProcedure } from "./middleware";
import { extractUploadedDocument, MAX_BASE64_CHARS } from "./lib/document-extractor";
import { getDb } from "./queries/connection";

export const budgetRouter = createRouter({
  list: authedQuery.input(z.object({ projectId: z.number().int().positive() })).query(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    return getDb().select().from(budgetItems).where(eq(budgetItems.projectId, input.projectId)).orderBy(desc(budgetItems.createdAt));
  }),
  create: estimatorProcedure.input(z.object({
    projectId: z.number().int().positive(), description: z.string().min(1).max(500), unit: z.string().min(1).max(50),
    quantity: z.number().nonnegative(), unitPrice: z.number().nonnegative(),
  })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    return getDb().transaction(async (tx) => {
      let [wbs] = await tx.select({ id: wbsNodes.id }).from(wbsNodes).where(and(eq(wbsNodes.projectId, input.projectId), eq(wbsNodes.code, "GENERAL")));
      if (!wbs) [wbs] = await tx.insert(wbsNodes).values({ projectId: input.projectId, code: "GENERAL", name: "General", type: "capitulo" }).returning({ id: wbsNodes.id });
      const total = input.quantity * input.unitPrice;
      const [item] = await tx.insert(budgetItems).values({
        projectId: input.projectId, wbsNodeId: wbs.id, description: input.description, unit: input.unit,
        quantity: String(input.quantity), unitPrice: String(input.unitPrice), totalPrice: String(total),
      }).returning();
      return item;
    });
  }),
  update: estimatorProcedure.input(z.object({
    id: z.number().int().positive(), projectId: z.number().int().positive(),
    description: z.string().min(1).max(500), unit: z.string().min(1).max(50),
    quantity: z.number().nonnegative(), unitPrice: z.number().nonnegative(),
  })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [item] = await getDb().update(budgetItems).set({
      description: input.description,
      unit: input.unit,
      quantity: String(input.quantity),
      unitPrice: String(input.unitPrice),
      totalPrice: String(input.quantity * input.unitPrice),
      updatedAt: new Date(),
    }).where(and(eq(budgetItems.id, input.id), eq(budgetItems.projectId, input.projectId))).returning();
    if (!item) throw new TRPCError({ code: "NOT_FOUND" });
    return item;
  }),
  delete: estimatorProcedure.input(z.object({ id: z.number().int().positive(), projectId: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    return getDb().transaction(async (tx) => {
      const [item] = await tx.select({ id: budgetItems.id }).from(budgetItems)
        .where(and(eq(budgetItems.id, input.id), eq(budgetItems.projectId, input.projectId)));
      if (!item) throw new TRPCError({ code: "NOT_FOUND" });
      await tx.delete(apuResources).where(eq(apuResources.budgetItemId, input.id));
      await tx.delete(budgetItems).where(eq(budgetItems.id, input.id));
      return { success: true };
    });
  }),
});

export const apuRouter = createRouter({
  list: authedQuery.input(z.object({ budgetItemId: z.number().int().positive(), projectId: z.number().int().positive() })).query(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [item] = await getDb().select({ id: budgetItems.id }).from(budgetItems).where(and(eq(budgetItems.id, input.budgetItemId), eq(budgetItems.projectId, input.projectId)));
    if (!item) throw new TRPCError({ code: "NOT_FOUND" });
    return getDb().select().from(apuResources).where(eq(apuResources.budgetItemId, input.budgetItemId));
  }),
  create: estimatorProcedure.input(z.object({
    projectId: z.number().int().positive(), budgetItemId: z.number().int().positive(),
    type: z.enum(["mano_obra", "material", "equipo", "subcontrato"]), description: z.string().min(1).max(255),
    unit: z.string().min(1).max(50), quantity: z.number().nonnegative(), unitPrice: z.number().nonnegative(),
  })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [budget] = await getDb().select({ id: budgetItems.id }).from(budgetItems).where(and(eq(budgetItems.id, input.budgetItemId), eq(budgetItems.projectId, input.projectId)));
    if (!budget) throw new TRPCError({ code: "NOT_FOUND" });
    const [resource] = await getDb().insert(apuResources).values({
      budgetItemId: input.budgetItemId, type: input.type, description: input.description, unit: input.unit,
      quantity: String(input.quantity), unitPrice: String(input.unitPrice), totalPrice: String(input.quantity * input.unitPrice),
    }).returning();
    return resource;
  }),
  update: estimatorProcedure.input(z.object({
    id: z.number().int().positive(), projectId: z.number().int().positive(), budgetItemId: z.number().int().positive(),
    type: z.enum(["mano_obra", "material", "equipo", "subcontrato"]), description: z.string().min(1).max(255),
    unit: z.string().min(1).max(50), quantity: z.number().nonnegative(), unitPrice: z.number().nonnegative(),
  })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [budget] = await getDb().select({ id: budgetItems.id }).from(budgetItems)
      .where(and(eq(budgetItems.id, input.budgetItemId), eq(budgetItems.projectId, input.projectId)));
    if (!budget) throw new TRPCError({ code: "NOT_FOUND" });
    const [resource] = await getDb().update(apuResources).set({
      type: input.type,
      description: input.description,
      unit: input.unit,
      quantity: String(input.quantity),
      unitPrice: String(input.unitPrice),
      totalPrice: String(input.quantity * input.unitPrice),
    }).where(and(eq(apuResources.id, input.id), eq(apuResources.budgetItemId, input.budgetItemId))).returning();
    if (!resource) throw new TRPCError({ code: "NOT_FOUND" });
    return resource;
  }),
  delete: estimatorProcedure.input(z.object({
    id: z.number().int().positive(), projectId: z.number().int().positive(), budgetItemId: z.number().int().positive(),
  })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [budget] = await getDb().select({ id: budgetItems.id }).from(budgetItems)
      .where(and(eq(budgetItems.id, input.budgetItemId), eq(budgetItems.projectId, input.projectId)));
    if (!budget) throw new TRPCError({ code: "NOT_FOUND" });
    const [deleted] = await getDb().delete(apuResources)
      .where(and(eq(apuResources.id, input.id), eq(apuResources.budgetItemId, input.budgetItemId)))
      .returning({ id: apuResources.id });
    if (!deleted) throw new TRPCError({ code: "NOT_FOUND" });
    return { success: true };
  }),
});

export const parameterRouter = createRouter({
  list: authedQuery.query(({ ctx }) => getDb().select().from(organizationParameters).where(eq(organizationParameters.organizationId, ctx.organizationId!))),
  upsert: organizationAdminProcedure.input(z.object({ category: z.string().min(1).max(100), key: z.string().min(1).max(100), value: z.string().max(5000) })).mutation(async ({ input, ctx }) => {
    const [parameter] = await getDb().insert(organizationParameters).values({ organizationId: ctx.organizationId!, ...input })
      .onConflictDoUpdate({ target: [organizationParameters.organizationId, organizationParameters.key], set: { category: input.category, value: input.value, updatedAt: new Date() } }).returning();
    return parameter;
  }),
  delete: organizationAdminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    const [deleted] = await getDb().delete(organizationParameters)
      .where(and(eq(organizationParameters.id, input.id), eq(organizationParameters.organizationId, ctx.organizationId!)))
      .returning({ id: organizationParameters.id });
    if (!deleted) throw new TRPCError({ code: "NOT_FOUND" });
    return { success: true };
  }),
});

export const documentRouter = createRouter({
  list: authedQuery.input(z.object({ projectId: z.number().int().positive().optional(), query: z.string().trim().max(255).optional() }).optional()).query(async ({ input, ctx }) => {
    const conditions = [eq(documents.organizationId, ctx.organizationId!)];
    if (input?.projectId) { await requireOrganizationProject(input.projectId, ctx.organizationId!); conditions.push(eq(documents.projectId, input.projectId)); }
    if (input?.query) conditions.push(or(ilike(documents.name, `%${input.query}%`), ilike(documents.content, `%${input.query}%`))!);
    return getDb().select().from(documents).where(and(...conditions)).orderBy(desc(documents.createdAt));
  }),
  create: estimatorProcedure.input(z.object({ projectId: z.number().int().positive().optional(), name: z.string().min(1).max(255), content: z.string().min(1).max(200_000) })).mutation(async ({ input, ctx }) => {
    if (input.projectId) await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [document] = await getDb().insert(documents).values({ organizationId: ctx.organizationId!, ...input, sourceSize: Buffer.byteLength(input.content, "utf8") }).returning();
    return document;
  }),
  upload: estimatorProcedure.input(z.object({
    projectId: z.number().int().positive().optional(),
    fileName: z.string().trim().min(1).max(255),
    mimeType: z.string().trim().min(1).max(100),
    base64: z.string().max(MAX_BASE64_CHARS),
  })).mutation(async ({ input, ctx }) => {
    if (input.projectId) await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const extracted = await extractUploadedDocument(input);
    const [document] = await getDb().insert(documents).values({
      organizationId: ctx.organizationId!,
      projectId: input.projectId,
      name: input.fileName,
      content: extracted.content,
      status: "extracted",
      sourceType: extracted.sourceType,
      sourceSize: extracted.sourceSize,
      pageCount: extracted.pageCount,
    }).returning();
    return document;
  }),
  update: estimatorProcedure.input(z.object({ id: z.number().int().positive(), projectId: z.number().int().positive().nullable().optional(), name: z.string().min(1).max(255), content: z.string().min(1).max(200_000) })).mutation(async ({ input, ctx }) => {
    if (input.projectId) await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [document] = await getDb().update(documents).set({
      name: input.name,
      content: input.content,
      status: "edited",
      ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
    }).where(and(eq(documents.id, input.id), eq(documents.organizationId, ctx.organizationId!))).returning();
    if (!document) throw new TRPCError({ code: "NOT_FOUND" });
    return document;
  }),
  delete: estimatorProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    const [deleted] = await getDb().delete(documents).where(and(eq(documents.id, input.id), eq(documents.organizationId, ctx.organizationId!))).returning({ id: documents.id });
    if (!deleted) throw new TRPCError({ code: "NOT_FOUND" }); return { success: true };
  }),
});
