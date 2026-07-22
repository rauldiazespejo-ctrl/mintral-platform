import { TRPCError } from "@trpc/server";
import { createHash } from "node:crypto";
import { and, asc, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { apuResources, budgetItems, dataQualityIssues, documentPages, documents, extractedFacts, organizationParameters, projects, wbsNodes } from "../db/schema";
import { requireOrganizationProject } from "./lib/authorization";
import { authedQuery, createRouter, estimatorProcedure, organizationAdminProcedure, reviewerProcedure } from "./middleware";
import { extractUploadedDocument, MAX_BASE64_CHARS } from "./lib/document-extractor";
import { extractTenderFactsLocally } from "./lib/local-tender-extractor";
import { getDb } from "./queries/connection";

const classificationInput = z.enum(["publico", "interno", "confidencial", "desconocido"]);
const classificationRank = { publico: 1, desconocido: 2, interno: 3, confidencial: 4 } as const;

function mostRestrictiveClassification(
  selected: z.infer<typeof classificationInput>,
  detected: z.infer<typeof classificationInput>,
) {
  return classificationRank[detected] > classificationRank[selected] ? detected : selected;
}

function contentChecksum(content: string) {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

export const budgetRouter = createRouter({
  list: authedQuery.input(z.object({ projectId: z.number().int().positive() })).query(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    return getDb().select().from(budgetItems).where(eq(budgetItems.projectId, input.projectId)).orderBy(desc(budgetItems.createdAt));
  }),
  create: estimatorProcedure.input(z.object({
    projectId: z.number().int().positive(), description: z.string().min(1).max(500), unit: z.string().trim().min(1).max(50).nullable(),
    quantity: z.number().positive().nullable(), unitPrice: z.number().nonnegative().nullable(), currency: z.string().length(3).nullable(), source: z.string().trim().min(3).max(500),
  }).superRefine((value, ctx) => { if (value.unitPrice !== null && !value.currency) ctx.addIssue({ code: "custom", path: ["currency"], message: "La moneda es obligatoria cuando existe precio" }); })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    return getDb().transaction(async (tx) => {
      let [wbs] = await tx.select({ id: wbsNodes.id }).from(wbsNodes).where(and(eq(wbsNodes.projectId, input.projectId), eq(wbsNodes.code, "GENERAL")));
      if (!wbs) [wbs] = await tx.insert(wbsNodes).values({ projectId: input.projectId, code: "GENERAL", name: "General", type: "capitulo" }).returning({ id: wbsNodes.id });
      const total = input.quantity !== null && input.unitPrice !== null ? input.quantity * input.unitPrice : null;
      const [item] = await tx.insert(budgetItems).values({
        projectId: input.projectId, wbsNodeId: wbs.id, description: input.description, unit: input.unit,
        quantity: input.quantity === null ? null : String(input.quantity), unitPrice: input.unitPrice === null ? null : String(input.unitPrice), totalPrice: total === null ? null : String(total),
        currency: input.currency?.toUpperCase() ?? null, source: input.source, validationStatus: "pendiente_revision", createdBy: ctx.user!.id,
      }).returning();
      return item;
    });
  }),
  update: estimatorProcedure.input(z.object({
    id: z.number().int().positive(), projectId: z.number().int().positive(),
    description: z.string().min(1).max(500), unit: z.string().trim().min(1).max(50).nullable(),
    quantity: z.number().positive().nullable(), unitPrice: z.number().nonnegative().nullable(), currency: z.string().length(3).nullable(), source: z.string().trim().min(3).max(500),
  }).superRefine((value, refineCtx) => { if (value.unitPrice !== null && !value.currency) refineCtx.addIssue({ code: "custom", path: ["currency"], message: "La moneda es obligatoria cuando existe precio" }); })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [item] = await getDb().update(budgetItems).set({
      description: input.description,
      unit: input.unit,
      quantity: input.quantity === null ? null : String(input.quantity),
      unitPrice: input.unitPrice === null ? null : String(input.unitPrice),
      totalPrice: input.quantity === null || input.unitPrice === null ? null : String(input.quantity * input.unitPrice),
      currency: input.currency?.toUpperCase() ?? null,
      source: input.source,
      validationStatus: "pendiente_revision",
      createdBy: ctx.user!.id,
      reviewedBy: null,
      reviewedAt: null,
      updatedAt: new Date(),
    }).where(and(eq(budgetItems.id, input.id), eq(budgetItems.projectId, input.projectId))).returning();
    if (!item) throw new TRPCError({ code: "NOT_FOUND" });
    return item;
  }),
  approve: reviewerProcedure.input(z.object({ id: z.number().int().positive(), projectId: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [candidate] = await getDb().select().from(budgetItems).where(and(eq(budgetItems.id, input.id), eq(budgetItems.projectId, input.projectId)));
    if (!candidate) throw new TRPCError({ code: "NOT_FOUND" });
    if (candidate.createdBy === ctx.user!.id) throw new TRPCError({ code: "FORBIDDEN", message: "El autor de una partida no puede aprobar su propia valorización" });
    if (!candidate.unit || candidate.quantity === null || candidate.unitPrice === null || candidate.totalPrice === null || !candidate.currency || !candidate.source) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "La partida requiere unidad, cantidad, precio, moneda, total y fuente antes de aprobar" });
    }
    const [item] = await getDb().update(budgetItems).set({ validationStatus: "aprobado", reviewedBy: ctx.user!.id, reviewedAt: new Date() }).where(and(eq(budgetItems.id, input.id), eq(budgetItems.projectId, input.projectId))).returning();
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
    unit: z.string().trim().min(1).max(50).nullable(), quantity: z.number().positive().nullable(), unitPrice: z.number().nonnegative().nullable(), currency: z.string().length(3).nullable(), source: z.string().trim().min(3).max(500),
  }).superRefine((value, refineCtx) => { if (value.unitPrice !== null && !value.currency) refineCtx.addIssue({ code: "custom", path: ["currency"], message: "La moneda es obligatoria cuando existe precio" }); })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [budget] = await getDb().select({ id: budgetItems.id }).from(budgetItems).where(and(eq(budgetItems.id, input.budgetItemId), eq(budgetItems.projectId, input.projectId)));
    if (!budget) throw new TRPCError({ code: "NOT_FOUND" });
    const [resource] = await getDb().insert(apuResources).values({
      budgetItemId: input.budgetItemId, type: input.type, description: input.description, unit: input.unit,
      quantity: input.quantity === null ? null : String(input.quantity), unitPrice: input.unitPrice === null ? null : String(input.unitPrice), totalPrice: input.quantity === null || input.unitPrice === null ? null : String(input.quantity * input.unitPrice),
      currency: input.currency?.toUpperCase() ?? null, source: input.source, validationStatus: "pendiente_revision", createdBy: ctx.user!.id,
    }).returning();
    return resource;
  }),
  update: estimatorProcedure.input(z.object({
    id: z.number().int().positive(), projectId: z.number().int().positive(), budgetItemId: z.number().int().positive(),
    type: z.enum(["mano_obra", "material", "equipo", "subcontrato"]), description: z.string().min(1).max(255),
    unit: z.string().trim().min(1).max(50).nullable(), quantity: z.number().positive().nullable(), unitPrice: z.number().nonnegative().nullable(), currency: z.string().length(3).nullable(), source: z.string().trim().min(3).max(500),
  }).superRefine((value, refineCtx) => { if (value.unitPrice !== null && !value.currency) refineCtx.addIssue({ code: "custom", path: ["currency"], message: "La moneda es obligatoria cuando existe precio" }); })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [budget] = await getDb().select({ id: budgetItems.id }).from(budgetItems)
      .where(and(eq(budgetItems.id, input.budgetItemId), eq(budgetItems.projectId, input.projectId)));
    if (!budget) throw new TRPCError({ code: "NOT_FOUND" });
    const [resource] = await getDb().update(apuResources).set({
      type: input.type,
      description: input.description,
      unit: input.unit,
      quantity: input.quantity === null ? null : String(input.quantity),
      unitPrice: input.unitPrice === null ? null : String(input.unitPrice),
      totalPrice: input.quantity === null || input.unitPrice === null ? null : String(input.quantity * input.unitPrice),
      currency: input.currency?.toUpperCase() ?? null,
      source: input.source,
      validationStatus: "pendiente_revision",
      createdBy: ctx.user!.id,
      reviewedBy: null,
      reviewedAt: null,
    }).where(and(eq(apuResources.id, input.id), eq(apuResources.budgetItemId, input.budgetItemId))).returning();
    if (!resource) throw new TRPCError({ code: "NOT_FOUND" });
    return resource;
  }),
  approve: reviewerProcedure.input(z.object({ id: z.number().int().positive(), projectId: z.number().int().positive(), budgetItemId: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [candidate] = await getDb().select().from(apuResources).where(and(eq(apuResources.id, input.id), eq(apuResources.budgetItemId, input.budgetItemId)));
    if (!candidate) throw new TRPCError({ code: "NOT_FOUND" });
    if (candidate.createdBy === ctx.user!.id) throw new TRPCError({ code: "FORBIDDEN", message: "El autor de un recurso APU no puede aprobar su propia valorización" });
    if (!candidate.unit || candidate.quantity === null || candidate.unitPrice === null || candidate.totalPrice === null || !candidate.currency || !candidate.source) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "El recurso APU requiere unidad, cantidad, precio, moneda, total y fuente antes de aprobar" });
    }
    const [resource] = await getDb().update(apuResources).set({ validationStatus: "aprobado", reviewedBy: ctx.user!.id, reviewedAt: new Date() }).where(and(eq(apuResources.id, input.id), eq(apuResources.budgetItemId, input.budgetItemId))).returning();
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
  create: estimatorProcedure.input(z.object({
    projectId: z.number().int().positive().optional(),
    name: z.string().min(1).max(255),
    content: z.string().min(1).max(200_000),
    classification: classificationInput.default("desconocido"),
    externalProcessingAllowed: z.boolean().default(false),
  })).mutation(async ({ input, ctx }) => {
    if (input.projectId) await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const checksumSha256 = contentChecksum(input.content);
    const [existing] = await getDb().select().from(documents).where(and(eq(documents.organizationId, ctx.organizationId!), eq(documents.checksumSha256, checksumSha256)));
    if (existing) return existing;
    const [document] = await getDb().insert(documents).values({
      organizationId: ctx.organizationId!,
      projectId: input.projectId,
      name: input.name,
      originalFilename: input.name,
      content: input.content,
      classification: input.classification,
      checksumSha256,
      extractionMethod: "manual",
      externalProcessingAllowed: input.classification === "publico" && input.externalProcessingAllowed,
      sourceSize: Buffer.byteLength(input.content, "utf8"),
      uploadedBy: ctx.user!.id,
    }).returning();
    return document;
  }),
  upload: estimatorProcedure.input(z.object({
    projectId: z.number().int().positive().optional(),
    fileName: z.string().trim().min(1).max(255),
    mimeType: z.string().trim().min(1).max(100),
    base64: z.string().max(MAX_BASE64_CHARS),
    classification: classificationInput.default("desconocido"),
    externalProcessingAllowed: z.boolean().default(false),
  })).mutation(async ({ input, ctx }) => {
    if (input.projectId) await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const extracted = await extractUploadedDocument(input);
    const classification = mostRestrictiveClassification(input.classification, extracted.detectedClassification);
    const [existing] = await getDb().select().from(documents).where(and(eq(documents.organizationId, ctx.organizationId!), eq(documents.checksumSha256, extracted.checksumSha256)));
    if (existing) return existing;
    const localExtraction = extractTenderFactsLocally(extracted.pages);
    return getDb().transaction(async (tx) => {
      const [document] = await tx.insert(documents).values({
        organizationId: ctx.organizationId!,
        projectId: input.projectId,
        name: input.fileName,
        originalFilename: input.fileName,
        content: extracted.content,
        status: "borrador_validacion",
        classification,
        checksumSha256: extracted.checksumSha256,
        extractionMethod: `${extracted.extractionMethod}_rules_v1`,
        externalProcessingAllowed: classification === "publico" && input.externalProcessingAllowed,
        sourceType: extracted.sourceType,
        sourceSize: extracted.sourceSize,
        pageCount: extracted.pageCount,
        uploadedBy: ctx.user!.id,
      }).returning();
      if (extracted.pages.length) await tx.insert(documentPages).values(extracted.pages.map((content, index) => ({ documentId: document.id, pageNumber: index + 1, content })));
      if (localExtraction.facts.length) await tx.insert(extractedFacts).values(localExtraction.facts.map(fact => ({
        ...fact,
        organizationId: ctx.organizationId!,
        documentId: document.id,
        projectId: input.projectId,
        provenanceKind: "fuente" as const,
        validationStatus: "pendiente_revision" as const,
        createdBy: ctx.user!.id,
      })));
      if (localExtraction.issues.length) await tx.insert(dataQualityIssues).values(localExtraction.issues.map(issue => ({
        ...issue,
        organizationId: ctx.organizationId!,
        documentId: document.id,
      })));
      return document;
    });
  }),
  review: authedQuery.input(z.object({ id: z.number().int().positive() })).query(async ({ input, ctx }) => {
    const [document] = await getDb().select().from(documents).where(and(eq(documents.id, input.id), eq(documents.organizationId, ctx.organizationId!)));
    if (!document) throw new TRPCError({ code: "NOT_FOUND" });
    const [facts, issues] = await Promise.all([
      getDb().select().from(extractedFacts).where(and(eq(extractedFacts.documentId, input.id), eq(extractedFacts.organizationId, ctx.organizationId!))).orderBy(asc(extractedFacts.sourcePage), asc(extractedFacts.id)),
      getDb().select().from(dataQualityIssues).where(and(eq(dataQualityIssues.documentId, input.id), eq(dataQualityIssues.organizationId, ctx.organizationId!))).orderBy(asc(dataQualityIssues.sourcePage), asc(dataQualityIssues.id)),
    ]);
    return { document, facts, issues };
  }),
  reviewFact: reviewerProcedure.input(z.object({
    documentId: z.number().int().positive(),
    factId: z.number().int().positive(),
    status: z.enum(["aprobado", "rechazado"]),
    valueJson: z.json().optional(),
  })).mutation(async ({ input, ctx }) => {
    const [document] = await getDb().select({ id: documents.id }).from(documents).where(and(eq(documents.id, input.documentId), eq(documents.organizationId, ctx.organizationId!)));
    if (!document) throw new TRPCError({ code: "NOT_FOUND" });
    const [fact] = await getDb().select().from(extractedFacts).where(and(eq(extractedFacts.id, input.factId), eq(extractedFacts.documentId, input.documentId), eq(extractedFacts.organizationId, ctx.organizationId!)));
    if (!fact) throw new TRPCError({ code: "NOT_FOUND" });
    if (fact.createdBy === ctx.user!.id) throw new TRPCError({ code: "FORBIDDEN", message: "El autor de la extracción no puede revisar su propio hecho" });
    const [updated] = await getDb().update(extractedFacts).set({
      validationStatus: input.status,
      ...(input.valueJson !== undefined ? { valueJson: input.valueJson, provenanceKind: "ingreso_usuario" as const } : {}),
      reviewedBy: ctx.user!.id,
      reviewedAt: new Date(),
    }).where(eq(extractedFacts.id, input.factId)).returning();
    return updated;
  }),
  resolveIssue: reviewerProcedure.input(z.object({
    documentId: z.number().int().positive(),
    issueId: z.number().int().positive(),
    resolution: z.string().trim().min(5).max(2000),
  })).mutation(async ({ input, ctx }) => {
    const [issue] = await getDb().update(dataQualityIssues).set({ status: "resuelta", resolution: input.resolution, resolvedBy: ctx.user!.id, resolvedAt: new Date() })
      .where(and(eq(dataQualityIssues.id, input.issueId), eq(dataQualityIssues.documentId, input.documentId), eq(dataQualityIssues.organizationId, ctx.organizationId!))).returning();
    if (!issue) throw new TRPCError({ code: "NOT_FOUND" });
    return issue;
  }),
  approve: reviewerProcedure.input(z.object({ id: z.number().int().positive(), createProject: z.boolean().default(false) })).mutation(async ({ input, ctx }) => {
    return getDb().transaction(async tx => {
      const [document] = await tx.select().from(documents).where(and(eq(documents.id, input.id), eq(documents.organizationId, ctx.organizationId!)));
      if (!document) throw new TRPCError({ code: "NOT_FOUND" });
      if (document.uploadedBy === ctx.user!.id) throw new TRPCError({ code: "FORBIDDEN", message: "Quien cargó el documento no puede otorgar la aprobación documental G1" });
      const facts = await tx.select().from(extractedFacts).where(and(eq(extractedFacts.documentId, input.id), eq(extractedFacts.organizationId, ctx.organizationId!)));
      if (!facts.length) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "El documento no contiene hechos estructurados para revisar" });
      const pendingFacts = facts.filter(fact => fact.validationStatus !== "aprobado");
      if (pendingFacts.length) throw new TRPCError({ code: "PRECONDITION_FAILED", message: `G1 bloqueada: ${pendingFacts.length} hechos aún no están aprobados individualmente` });
      const openCritical = await tx.select({ id: dataQualityIssues.id }).from(dataQualityIssues).where(and(
        eq(dataQualityIssues.documentId, input.id),
        eq(dataQualityIssues.organizationId, ctx.organizationId!),
        eq(dataQualityIssues.severity, "critica"),
        eq(dataQualityIssues.status, "abierta"),
      ));
      if (openCritical.length) throw new TRPCError({ code: "PRECONDITION_FAILED", message: `G1 bloqueada: existen ${openCritical.length} observaciones críticas abiertas` });
      let projectId = document.projectId;
      if (input.createProject && !projectId) {
        const value = (entityType: string, fieldName: string) => facts.find(fact => fact.entityType === entityType && fact.fieldName === fieldName)?.valueJson;
        const code = value("proyecto", "codigo");
        const name = value("proyecto", "nombre");
        const client = value("proyecto", "mandante");
        if (typeof name !== "string") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "El documento no contiene un nombre de proyecto validable" });
        const [existingProject] = typeof code === "string" ? await tx.select({ id: projects.id }).from(projects).where(and(eq(projects.organizationId, ctx.organizationId!), eq(projects.code, code))) : [];
        if (existingProject) projectId = existingProject.id;
        else {
          const [created] = await tx.insert(projects).values({
            organizationId: ctx.organizationId!,
            code: typeof code === "string" ? code : null,
            name,
            client: typeof client === "string" ? client : null,
            status: "borrador",
            type: null,
            turno: null,
            dataStatus: "aprobado",
            sourceLabel: document.checksumSha256 ? `${document.name} · SHA-256 ${document.checksumSha256}` : `${document.name} · registro heredado pendiente de checksum`,
            createdBy: ctx.user!.unionId,
          }).returning({ id: projects.id });
          projectId = created.id;
        }
        await tx.update(documents).set({ projectId }).where(eq(documents.id, document.id));
        await tx.update(extractedFacts).set({ projectId }).where(eq(extractedFacts.documentId, document.id));
      }
      const reviewedAt = new Date();
      await tx.update(documents).set({ status: "aprobado", reviewedBy: ctx.user!.id, reviewedAt }).where(eq(documents.id, document.id));
      return { success: true, projectId };
    });
  }),
  reject: reviewerProcedure.input(z.object({ id: z.number().int().positive(), reason: z.string().trim().min(5).max(1000) })).mutation(async ({ input, ctx }) => {
    const reviewedAt = new Date();
    const [document] = await getDb().update(documents).set({ status: "rechazado", reviewedBy: ctx.user!.id, reviewedAt }).where(and(eq(documents.id, input.id), eq(documents.organizationId, ctx.organizationId!))).returning();
    if (!document) throw new TRPCError({ code: "NOT_FOUND" });
    await getDb().insert(dataQualityIssues).values({ organizationId: ctx.organizationId!, documentId: input.id, category: "rechazo_revision", severity: "critica", description: input.reason, status: "abierta" });
    return { success: true };
  }),
  update: estimatorProcedure.input(z.object({ id: z.number().int().positive(), projectId: z.number().int().positive().nullable().optional(), name: z.string().min(1).max(255), content: z.string().min(1).max(200_000), classification: classificationInput })).mutation(async ({ input, ctx }) => {
    if (input.projectId) await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const localExtraction = extractTenderFactsLocally([input.content]);
    return getDb().transaction(async tx => {
      const [document] = await tx.update(documents).set({
        name: input.name,
        content: input.content,
        classification: input.classification,
        checksumSha256: contentChecksum(input.content),
        status: "borrador_validacion",
        extractionMethod: "manual_edit",
        reviewedBy: null,
        reviewedAt: null,
        ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
      }).where(and(eq(documents.id, input.id), eq(documents.organizationId, ctx.organizationId!))).returning();
      if (!document) throw new TRPCError({ code: "NOT_FOUND" });
      await tx.delete(extractedFacts).where(eq(extractedFacts.documentId, input.id));
      await tx.delete(dataQualityIssues).where(eq(dataQualityIssues.documentId, input.id));
      await tx.delete(documentPages).where(eq(documentPages.documentId, input.id));
      await tx.insert(documentPages).values({ documentId: input.id, pageNumber: 1, content: input.content });
      if (localExtraction.facts.length) await tx.insert(extractedFacts).values(localExtraction.facts.map(fact => ({ ...fact, organizationId: ctx.organizationId!, documentId: input.id, projectId: document.projectId, provenanceKind: "fuente" as const, validationStatus: "pendiente_revision" as const, createdBy: ctx.user!.id })));
      if (localExtraction.issues.length) await tx.insert(dataQualityIssues).values(localExtraction.issues.map(issue => ({ ...issue, organizationId: ctx.organizationId!, documentId: input.id })));
      return document;
    });
  }),
  delete: estimatorProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    const [deleted] = await getDb().delete(documents).where(and(eq(documents.id, input.id), eq(documents.organizationId, ctx.organizationId!))).returning({ id: documents.id });
    if (!deleted) throw new TRPCError({ code: "NOT_FOUND" }); return { success: true };
  }),
});
