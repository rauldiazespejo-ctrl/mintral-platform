import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { projects } from "../db/schema";
import { authedQuery, createRouter, estimatorProcedure } from "./middleware";
import { chatCompletion, getAIProviderStatus, hasAIKey } from "./lib/ai";
import { aiLogger } from "./lib/logger";
import { findHistoricalPrices } from "./price-router";
import { getDb } from "./queries/connection";

const parseResultSchema = z.object({
  resumenEjecutivo: z.string(),
  requisitosTecnicos: z.array(z.object({ nombre: z.string(), descripcion: z.string(), prioridad: z.enum(["alta", "media", "baja"]), categoria: z.string() })),
  riesgos: z.array(z.object({ descripcion: z.string(), severidad: z.enum(["alta", "media", "baja"]), mitigacion: z.string() })),
  documentacionRequerida: z.array(z.object({ documento: z.string(), obligatorio: z.boolean(), categoria: z.string() })),
  criteriosEvaluacion: z.array(z.object({ criterio: z.string(), ponderacion: z.string() })),
  garantias: z.array(z.object({ tipo: z.string(), monto: z.string().nullable(), estado: z.enum(["informado", "no_informado"]) })),
  plazos: z.array(z.object({ evento: z.string(), fecha: z.string().nullable(), estado: z.enum(["informado", "no_informado"]) })),
  camposNoInformados: z.array(z.string()),
});

const apuResultSchema = z.object({
  estado: z.literal("PENDIENTE_DATOS_REALES"),
  actividad: z.string(), unidad: z.string().nullable(), precioUnitarioTotal: z.null(), factorProductividad: z.null(), rendimiento: z.null(),
  manoObra: z.array(z.object({ descripcion: z.string(), unidad: z.string().nullable(), cantidad: z.null(), jornal: z.null(), subtotal: z.null() })),
  materiales: z.array(z.object({ descripcion: z.string(), unidad: z.string().nullable(), cantidad: z.null(), precioUnitario: z.null(), subtotal: z.null() })),
  equipos: z.array(z.object({ descripcion: z.string(), unidad: z.string().nullable(), cantidad: z.null(), tarifa: z.null(), subtotal: z.null() })),
  subcontratos: z.array(z.object({ descripcion: z.string(), unidad: z.string().nullable(), cantidad: z.null(), precioUnitario: z.null(), subtotal: z.null() })),
  notas: z.string(),
});

function requireProvider() {
  if (!hasAIKey()) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "AI provider is not configured" });
}

async function structuredCompletion<T>(system: string, user: string, schema: z.ZodType<T>): Promise<T> {
  requireProvider();
  try {
    const raw = await chatCompletion(system, user, 0.2);
    const cleaned = raw.replace(/^```json\s*/, "").replace(/\s*```$/, "").trim();
    return schema.parse(JSON.parse(cleaned));
  } catch (error) {
    aiLogger.error({ msg: "Structured AI request failed", error: error instanceof Error ? error.message : String(error) });
    throw new TRPCError({ code: "BAD_GATEWAY", message: "AI provider returned an invalid response", cause: error });
  }
}

export const aiRouter = createRouter({
  parseDocument: estimatorProcedure.input(z.object({
    content: z.string().min(10).max(100_000),
    projectName: z.string().max(255).optional(),
    classification: z.enum(["publico", "interno", "confidencial", "desconocido"]),
    externalProcessingAllowed: z.boolean(),
  })).mutation(async ({ input }) => {
    if (input.classification !== "publico" || !input.externalProcessingAllowed) {
      throw new TRPCError({ code: "FORBIDDEN", message: "El contenido no está autorizado para IA externa. Cárguelo en Memoria documental para extracción local y trazable." });
    }
    const startedAt = Date.now();
    const data = await structuredCompletion(
      "Extrae información de licitaciones mineras chilenas. No inventes valores. Todo dato ausente debe ser null y figurar en camposNoInformados. Responde sólo JSON con resumenEjecutivo, requisitosTecnicos, riesgos, documentacionRequerida, criteriosEvaluacion, garantias, plazos y camposNoInformados.",
      `Proyecto: ${input.projectName ?? "Sin nombre"}\n\nDocumento:\n${input.content}`,
      parseResultSchema,
    );
    return { success: true as const, data, source: "ai" as const, processingTimeMs: Date.now() - startedAt };
  }),
  generateAPU: estimatorProcedure.input(z.object({
    description: z.string().min(5).max(2000),
    classification: z.literal("publico"),
    externalProcessingAllowed: z.literal(true),
  })).mutation(async ({ input }) => {
    const startedAt = Date.now();
    const data = await structuredCompletion(
      "Propón únicamente una estructura no valorizada de APU. No inventes cantidades, precios, jornales, tarifas, rendimiento ni productividad: todos deben ser null. El estado debe ser PENDIENTE_DATOS_REALES. Responde sólo JSON con estado, actividad, unidad, precioUnitarioTotal, factorProductividad, rendimiento, manoObra, materiales, equipos, subcontratos y notas.",
      JSON.stringify({ description: input.description }), apuResultSchema,
    );
    return { success: true as const, data, source: "propuesta_ia_no_aprobada" as const, processingTimeMs: Date.now() - startedAt };
  }),
  predictCost: estimatorProcedure.input(z.object({ projectId: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    const [target] = await getDb().select().from(projects).where(and(eq(projects.id, input.projectId), eq(projects.organizationId, ctx.organizationId!)));
    if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "Proyecto no encontrado" });
    if (!target.type) return { success: false as const, status: "INSUFFICIENT_REAL_DATA" as const, reason: "El proyecto no tiene tipo respaldado por una fuente.", required: 3, available: 0 };
    const candidates = await getDb().select().from(projects).where(and(eq(projects.organizationId, ctx.organizationId!), eq(projects.type, target.type), eq(projects.dataStatus, "aprobado")));
    const comparable = candidates.filter(project => project.id !== target.id && project.costoReal !== null && project.sourceLabel);
    if (comparable.length < 3) return { success: false as const, status: "INSUFFICIENT_REAL_DATA" as const, reason: "Se requieren al menos tres proyectos comparables aprobados con costo real y fuente.", required: 3, available: comparable.length };
    const values = comparable.map(project => Number(project.costoReal)).filter(Number.isFinite);
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    return {
      success: true as const,
      status: "DERIVADO_DE_DATOS_REALES" as const,
      data: {
        minimum: Math.min(...values),
        average,
        maximum: Math.max(...values),
        currency: null,
        formula: "min/promedio/max de costo_real de proyectos comparables aprobados",
        sources: comparable.map(project => ({ projectId: project.id, name: project.name, source: project.sourceLabel })),
      },
    };
  }),
  searchHistoricalPrices: authedQuery.input(z.object({ query: z.string().max(255).optional(), category: z.string().max(100).optional(), region: z.string().max(100).optional(), limit: z.number().int().min(1).max(100).default(20), offset: z.number().int().min(0).default(0) })).query(({ input, ctx }) => findHistoricalPrices({ ...input, organizationId: ctx.organizationId! })),
  getStats: authedQuery.query(() => {
    const provider = getAIProviderStatus();
    return {
      providerConfigured: provider.configured,
      provider: provider.primary,
      fallbackProviders: provider.fallbacks,
    };
  }),
});
