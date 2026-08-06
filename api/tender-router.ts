import { TRPCError } from "@trpc/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { activities, budgetItems, complianceRequirements, dataQualityIssues, documentPages, documents, projectGates, projects, tenderControls, wbsNodes } from "../db/schema";
import { requireOrganizationProject } from "./lib/authorization";
import { authedQuery, createRouter, estimatorProcedure, reviewerProcedure } from "./middleware";
import { getDb } from "./queries/connection";

const gateInput = z.enum(["G1", "G2", "G3"]);
const requirementArea = z.enum(["tecnica", "hseq", "comercial", "contractual", "administrativa", "entrega"]);
const requirementInput = z.object({
  projectId: z.number().int().positive(),
  code: z.string().trim().min(1).max(100),
  area: requirementArea,
  requirement: z.string().trim().min(5).max(5000),
  mandatory: z.boolean().default(true),
  evidence: z.string().trim().max(5000).nullable().optional(),
  responsible: z.string().trim().max(255).nullable().optional(),
  dueDate: z.string().date().nullable().optional(),
  sourceDocumentId: z.number().int().positive().nullable().optional(),
  sourcePage: z.number().int().positive().nullable().optional(),
  rfiQuestion: z.string().trim().max(5000).nullable().optional(),
  rfiStatus: z.enum(["no_requerida", "borrador", "enviada", "respondida", "cerrada"]).default("no_requerida"),
  rfiResponse: z.string().trim().max(5000).nullable().optional(),
});

async function assertGateConditions(projectId: number, organizationId: number, gate: z.infer<typeof gateInput>) {
  const db = getDb();
  if (gate === "G1") {
    const approvedDocuments = await db.select({ id: documents.id }).from(documents).where(and(eq(documents.projectId, projectId), eq(documents.organizationId, organizationId), eq(documents.status, "aprobado")));
    if (!approvedDocuments.length) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "G1 requiere al menos un documento vinculado y aprobado" });
    const criticalIssues = await db.select({ id: dataQualityIssues.id }).from(dataQualityIssues)
      .innerJoin(documents, and(eq(dataQualityIssues.documentId, documents.id), eq(documents.projectId, projectId), eq(documents.organizationId, organizationId)))
      .where(and(eq(dataQualityIssues.severity, "critica"), eq(dataQualityIssues.status, "abierta")));
    if (criticalIssues.length) throw new TRPCError({ code: "PRECONDITION_FAILED", message: `G1 bloqueada por ${criticalIssues.length} observaciones críticas abiertas` });
    return;
  }

  if (gate === "G2") {
    const items = await db.select().from(budgetItems).where(eq(budgetItems.projectId, projectId));
    if (!items.length) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "G2 requiere un presupuesto con partidas reales" });
    const invalid = items.filter(item => item.validationStatus !== "aprobado" || !item.unit || item.quantity === null || item.unitPrice === null || item.totalPrice === null || !item.currency || !item.source);
    if (invalid.length) throw new TRPCError({ code: "PRECONDITION_FAILED", message: `G2 bloqueada: ${invalid.length} partidas no están completas y aprobadas` });
    if (new Set(items.map(item => item.currency)).size !== 1) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "G2 bloqueada: existen monedas diferentes" });
    return;
  }

  const [control] = await db.select().from(tenderControls).where(eq(tenderControls.projectId, projectId));
  if (control?.decision !== "go") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "G3 requiere una decisión GO autorizada" });
  const gates = await db.select().from(projectGates).where(eq(projectGates.projectId, projectId));
  for (const requiredGate of ["G1", "G2"]) {
    if (!gates.some(item => item.gate === requiredGate && item.status === "aprobado")) throw new TRPCError({ code: "PRECONDITION_FAILED", message: `G3 requiere ${requiredGate} aprobada` });
  }
  const requirements = await db.select().from(complianceRequirements).where(and(eq(complianceRequirements.projectId, projectId), eq(complianceRequirements.organizationId, organizationId)));
  if (!requirements.length) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "G3 requiere una matriz de cumplimiento" });
  const pendingMandatory = requirements.filter(item => item.mandatory && item.status !== "aprobado");
  if (pendingMandatory.length) throw new TRPCError({ code: "PRECONDITION_FAILED", message: `G3 bloqueada: ${pendingMandatory.length} requisitos obligatorios pendientes` });
  const openRfis = requirements.filter(item => item.rfiStatus === "borrador" || item.rfiStatus === "enviada");
  if (openRfis.length) throw new TRPCError({ code: "PRECONDITION_FAILED", message: `G3 bloqueada: ${openRfis.length} consultas RFI siguen abiertas` });
}

async function assertRequirementSource(sourceDocumentId: number | null | undefined, projectId: number, organizationId: number) {
  if (!sourceDocumentId) return;
  const [source] = await getDb().select({ id: documents.id }).from(documents).where(and(
    eq(documents.id, sourceDocumentId),
    eq(documents.organizationId, organizationId),
    eq(documents.projectId, projectId),
  ));
  if (!source) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "El documento fuente debe pertenecer al proyecto y a la organización activa" });
}

export const tenderRouter = createRouter({
  dashboard: authedQuery.input(z.object({ projectId: z.number().int().positive() })).query(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [control, requirements, gates] = await Promise.all([
      getDb().select().from(tenderControls).where(eq(tenderControls.projectId, input.projectId)).then(rows => rows[0] ?? null),
      getDb().select().from(complianceRequirements).where(and(eq(complianceRequirements.projectId, input.projectId), eq(complianceRequirements.organizationId, ctx.organizationId!))).orderBy(asc(complianceRequirements.code)),
      getDb().select().from(projectGates).where(eq(projectGates.projectId, input.projectId)).orderBy(asc(projectGates.gate)),
    ]);
    return { control, requirements, gates };
  }),

  setDecision: reviewerProcedure.input(z.object({ projectId: z.number().int().positive(), decision: z.enum(["go", "no_go", "condicional"]), justification: z.string().trim().min(10).max(5000) })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [control] = await getDb().insert(tenderControls).values({ projectId: input.projectId, decision: input.decision, justification: input.justification, decidedBy: ctx.user!.id, decidedAt: new Date() })
      .onConflictDoUpdate({ target: tenderControls.projectId, set: { decision: input.decision, justification: input.justification, decidedBy: ctx.user!.id, decidedAt: new Date(), updatedAt: new Date() } }).returning();
    return control;
  }),

  createRequirement: estimatorProcedure.input(requirementInput).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    await assertRequirementSource(input.sourceDocumentId, input.projectId, ctx.organizationId!);
    const [created] = await getDb().insert(complianceRequirements).values({
      ...input,
      organizationId: ctx.organizationId!,
      dueDate: input.dueDate ? new Date(`${input.dueDate}T00:00:00Z`) : null,
      status: "pendiente_revision",
      createdBy: ctx.user!.id,
    }).returning();
    return created;
  }),

  updateRequirement: estimatorProcedure.input(requirementInput.extend({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    await assertRequirementSource(input.sourceDocumentId, input.projectId, ctx.organizationId!);
    const { id, ...values } = input;
    const [updated] = await getDb().update(complianceRequirements).set({
      ...values,
      dueDate: values.dueDate ? new Date(`${values.dueDate}T00:00:00Z`) : null,
      status: "pendiente_revision",
      createdBy: ctx.user!.id,
      reviewedBy: null,
      reviewedAt: null,
      updatedAt: new Date(),
    }).where(and(eq(complianceRequirements.id, id), eq(complianceRequirements.projectId, input.projectId), eq(complianceRequirements.organizationId, ctx.organizationId!))).returning();
    if (!updated) throw new TRPCError({ code: "NOT_FOUND" });
    return updated;
  }),

  reviewRequirement: reviewerProcedure.input(z.object({ projectId: z.number().int().positive(), id: z.number().int().positive(), status: z.enum(["aprobado", "rechazado"]) })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [candidate] = await getDb().select().from(complianceRequirements).where(and(eq(complianceRequirements.id, input.id), eq(complianceRequirements.projectId, input.projectId), eq(complianceRequirements.organizationId, ctx.organizationId!)));
    if (!candidate) throw new TRPCError({ code: "NOT_FOUND" });
    if (candidate.createdBy === ctx.user!.id) throw new TRPCError({ code: "FORBIDDEN", message: "El autor del requisito no puede aprobar su propio registro" });
    if (input.status === "aprobado" && (!candidate.evidence || !candidate.responsible || !candidate.sourceDocumentId || !candidate.sourcePage)) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "El requisito exige evidencia, responsable, documento y página fuente" });
    }
    const [updated] = await getDb().update(complianceRequirements).set({ status: input.status, reviewedBy: ctx.user!.id, reviewedAt: new Date() }).where(eq(complianceRequirements.id, input.id)).returning();
    return updated;
  }),

  deleteRequirement: estimatorProcedure.input(z.object({ projectId: z.number().int().positive(), id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [deleted] = await getDb().delete(complianceRequirements).where(and(eq(complianceRequirements.id, input.id), eq(complianceRequirements.projectId, input.projectId), eq(complianceRequirements.organizationId, ctx.organizationId!))).returning({ id: complianceRequirements.id });
    if (!deleted) throw new TRPCError({ code: "NOT_FOUND" });
    return deleted;
  }),

  reviewGate: reviewerProcedure.input(z.object({ projectId: z.number().int().positive(), gate: gateInput, status: z.enum(["aprobado", "rechazado"]), notes: z.string().trim().min(5).max(5000) })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    if (input.status === "aprobado") await assertGateConditions(input.projectId, ctx.organizationId!, input.gate);
    const [gate] = await getDb().insert(projectGates).values({ projectId: input.projectId, gate: input.gate, status: input.status, notes: input.notes, reviewedBy: ctx.user!.id, reviewedAt: new Date() })
      .onConflictDoUpdate({ target: [projectGates.projectId, projectGates.gate], set: { status: input.status, notes: input.notes, reviewedBy: ctx.user!.id, reviewedAt: new Date(), updatedAt: new Date() } }).returning();
    return gate;
  }),

  package: authedQuery.input(z.object({ projectId: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const [project] = await getDb().select().from(projects).where(and(eq(projects.id, input.projectId), eq(projects.organizationId, ctx.organizationId!)));
    const [g3] = await getDb().select().from(projectGates).where(and(eq(projectGates.projectId, input.projectId), eq(projectGates.gate, "G3"), eq(projectGates.status, "aprobado")));
    if (!g3) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "El expediente sólo se genera después de aprobar G3" });
    const [control, requirements, items, approvedDocuments] = await Promise.all([
      getDb().select().from(tenderControls).where(eq(tenderControls.projectId, input.projectId)).then(rows => rows[0]),
      getDb().select().from(complianceRequirements).where(and(eq(complianceRequirements.projectId, input.projectId), eq(complianceRequirements.organizationId, ctx.organizationId!))).orderBy(asc(complianceRequirements.code)),
      getDb().select().from(budgetItems).where(and(eq(budgetItems.projectId, input.projectId), eq(budgetItems.validationStatus, "aprobado"))),
      getDb().select({ id: documents.id, name: documents.name, checksumSha256: documents.checksumSha256 }).from(documents).where(and(eq(documents.projectId, input.projectId), eq(documents.organizationId, ctx.organizationId!), eq(documents.status, "aprobado"))),
    ]);
    const currency = items[0]?.currency;
    const total = items.reduce((sum, item) => sum + Number(item.totalPrice), 0);
    const lines = [
      `# Expediente controlado — ${project.name}`,
      "",
      `- Proyecto: ${project.name}`,
      `- Cliente: ${project.client ?? "No informado"}`,
      `- Decisión: ${control?.decision?.toUpperCase() ?? "NO INFORMADA"}`,
      `- Total comercial aprobado: ${currency} ${total.toLocaleString("es-CL")}`,
      `- Puerta final: G3 APROBADA`,
      "",
      "## Documentos fuente aprobados",
      ...approvedDocuments.map(document => `- ${document.name} — SHA-256 ${document.checksumSha256 ?? "pendiente heredado"}`),
      "",
      "## Matriz de cumplimiento",
      ...requirements.map(item => `- [${item.status === "aprobado" ? "x" : " "}] ${item.code} · ${item.area} · ${item.requirement} · Evidencia: ${item.evidence ?? "No informada"}`),
      "",
      "## Presupuesto aprobado",
      ...items.map(item => `- ${item.description} · ${item.quantity} ${item.unit} · ${item.currency} ${item.totalPrice} · Fuente: ${item.source}`),
      "",
      `Generado por Mintral con trazabilidad persistida. Fecha: ${new Date().toISOString()}`,
    ];
    const safeName = project.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || `proyecto-${input.projectId}`;
    return { fileName: `expediente-${safeName}.md`, mimeType: "text/markdown;charset=utf-8" as const, content: lines.join("\n") };
  }),

  analyze: estimatorProcedure.input(z.object({
    documentId: z.number().int().positive(),
    projectId: z.number().int().positive().optional(),
  })).mutation(async ({ input, ctx }) => {
    const db = getDb();

    const [doc] = await db.select().from(documents).where(
      and(eq(documents.id, input.documentId), eq(documents.organizationId, ctx.organizationId!)),
    );
    if (!doc) throw new TRPCError({ code: "NOT_FOUND", message: "Documento no encontrado" });

    if (doc.classification === "publico") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Documentos públicos deben procesarse en Análisis de pliegos. Este endpoint es para documentos internos/confidenciales.",
      });
    }

    const pages = await db.select().from(documentPages)
      .where(eq(documentPages.documentId, input.documentId))
      .orderBy(asc(documentPages.pageNumber));

    if (!pages.length) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "El documento no tiene páginas extraídas. Recárguelo." });
    }

    const { extractTenderWithAI } = await import("./lib/tender-ai-extractor");
    const { extraction, metadata } = await extractTenderWithAI(
      { id: doc.id, name: doc.name, checksumSha256: doc.checksumSha256 },
      pages,
    );

    let pid = input.projectId ?? doc.projectId;
    if (!pid && extraction.proyecto.nombre) {
      const [c] = await db.insert(projects).values({
        organizationId: ctx.organizationId!,
        name: extraction.proyecto.nombre,
        client: extraction.proyecto.mandante,
        region: extraction.proyecto.region,
        comuna: extraction.proyecto.comuna,
        altitud: extraction.proyecto.altitud,
        type: extraction.proyecto.tipo,
        turno: extraction.proyecto.turno,
        status: "borrador",
        dataStatus: "pendiente_revision",
        sourceLabel: `${doc.name} · SHA-256 ${doc.checksumSha256?.slice(0, 16) ?? "pendiente"}`,
        createdBy: ctx.user!.unionId,
      }).returning({ id: projects.id });
      pid = c.id;
      await db.update(documents).set({ projectId: pid }).where(eq(documents.id, doc.id));
    }

    if (!pid) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "No se pudo determinar un proyecto. Cree uno manualmente o asegúrese de que el documento contenga el nombre del proyecto." });
    }

    await requireOrganizationProject(pid, ctx.organizationId!);

    let requisitosCreados = 0;
    if (extraction.requisitos.length) {
      await db.insert(complianceRequirements).values(
        extraction.requisitos.map(r => ({
          projectId: pid,
          organizationId: ctx.organizationId!,
          code: r.codigo,
          area: r.area,
          requirement: r.descripcion,
          mandatory: r.obligatorio,
          evidence: r.evidenciaSugerida,
          sourceDocumentId: doc.id,
          sourcePage: r.paginaFuente,
          status: "pendiente_revision" as const,
          rfiStatus: "no_requerida" as const,
          createdBy: ctx.user!.id,
        })),
      );
      requisitosCreados = extraction.requisitos.length;
    }

    let partidasCreadas = 0;
    for (const cap of extraction.presupuesto) {
      let [wbs] = await db.select({ id: wbsNodes.id }).from(wbsNodes)
        .where(and(eq(wbsNodes.projectId, pid), eq(wbsNodes.code, cap.codigoCapitulo)));
      if (!wbs) {
        [wbs] = await db.insert(wbsNodes).values({
          projectId: pid,
          code: cap.codigoCapitulo,
          name: cap.capitulo,
          type: "capitulo",
        }).returning({ id: wbsNodes.id });
      }

      if (cap.partidas.length) {
        await db.insert(budgetItems).values(
          cap.partidas.map(p => ({
            projectId: pid,
            wbsNodeId: wbs.id,
            description: `${p.codigo} · ${p.descripcion}`,
            unit: p.unidad,
            quantity: p.cantidad !== null ? String(p.cantidad) : null,
            unitPrice: null,
            totalPrice: null,
            currency: null,
            source: `${doc.name} · SHA-256 ${doc.checksumSha256?.slice(0, 16)}`,
            sourceDocumentId: doc.id,
            validationStatus: "pendiente_revision" as const,
            createdBy: ctx.user!.id,
          })),
        );
        partidasCreadas += cap.partidas.length;
      }
    }

    let riesgosCreados = 0;
    if (extraction.riesgos.length) {
      await db.insert(dataQualityIssues).values(
        extraction.riesgos.map(r => ({
          organizationId: ctx.organizationId!,
          documentId: doc.id,
          category: `riesgo_${r.categoria}`,
          severity: (r.severidad === "alta" ? "critica" : r.severidad === "media" ? "advertencia" : "informativa") as "critica" | "advertencia" | "informativa",
          description: `${r.descripcion}\n\nMitigación: ${r.mitigacion}`,
          status: "abierta",
        })),
      );
      riesgosCreados = extraction.riesgos.length;
    }

    await db.insert(activities).values({
      projectId: pid,
      userName: ctx.user!.name,
      action: "analyzed",
      description: `Análisis IA de "${doc.name}": ${requisitosCreados} requisitos, ${partidasCreadas} partidas, ${riesgosCreados} riesgos · Proveedor: ${metadata.provider} · ${metadata.processingTimeMs}ms`,
    });

    await db.update(documents).set({
      extractionMethod: `ai_${metadata.provider}_v1`,
    }).where(eq(documents.id, doc.id));

    return {
      projectId: pid,
      extraction: {
        proyecto: extraction.proyecto,
        resumen: {
          requisitos: requisitosCreados,
          partidas: partidasCreadas,
          riesgos: riesgosCreados,
          garantias: extraction.garantias.length,
          hitos: extraction.hitos.length,
          criteriosEvaluacion: extraction.criteriosEvaluacion.length,
          documentacionRequerida: extraction.documentacionRequerida.length,
          camposNoInformados: extraction.camposNoInformados,
        },
        metadata,
      },
    };
  }),

  enrichBudget: estimatorProcedure.input(z.object({
    projectId: z.number().int().positive(),
  })).mutation(async ({ input, ctx }) => {
    await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const { enrichBudgetWithHistoricalPrices } = await import("./lib/tender-enricher");
    const result = await enrichBudgetWithHistoricalPrices(input.projectId, ctx.organizationId!);
    await getDb().insert(activities).values({
      projectId: input.projectId,
      userName: ctx.user!.name,
      action: "enriched",
      description: `Valorización automática: ${result.enriched}/${result.total} partidas enriquecidas, ${result.pendingRealData} pendientes datos reales, ${result.noReference} sin referencia`,
    });
    return result;
  }),
});
