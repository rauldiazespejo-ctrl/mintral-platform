import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { authedQuery, createRouter, estimatorProcedure } from "./middleware";
import { chatCompletion, getAIProviderStatus, hasAIKey } from "./lib/ai";
import { aiLogger } from "./lib/logger";
import { findHistoricalPrices } from "./price-router";

const parseResultSchema = z.object({
  resumenEjecutivo: z.string(),
  requisitosTecnicos: z.array(z.object({ nombre: z.string(), descripcion: z.string(), prioridad: z.enum(["alta", "media", "baja"]), categoria: z.string() })),
  riesgos: z.array(z.object({ descripcion: z.string(), severidad: z.enum(["alta", "media", "baja"]), mitigacion: z.string() })),
  documentacionRequerida: z.array(z.object({ documento: z.string(), obligatorio: z.boolean(), categoria: z.string() })),
  criteriosEvaluacion: z.array(z.object({ criterio: z.string(), ponderacion: z.string() })),
  garantias: z.array(z.object({ tipo: z.string(), monto: z.string() })),
  plazos: z.array(z.object({ evento: z.string(), fecha: z.string() })),
});

const apuResultSchema = z.object({
  actividad: z.string(), unidad: z.string(), precioUnitarioTotal: z.number(), factorProductividad: z.number(), rendimiento: z.string(),
  manoObra: z.array(z.object({ descripcion: z.string(), unidad: z.string(), cantidad: z.number(), jornal: z.number(), subtotal: z.number() })),
  materiales: z.array(z.object({ descripcion: z.string(), unidad: z.string(), cantidad: z.number(), precioUnitario: z.number(), subtotal: z.number() })),
  equipos: z.array(z.object({ descripcion: z.string(), unidad: z.string(), cantidad: z.number(), tarifa: z.number(), subtotal: z.number() })),
  subcontratos: z.array(z.object({ descripcion: z.string(), unidad: z.string(), cantidad: z.number(), precioUnitario: z.number(), subtotal: z.number() })),
  notas: z.string(),
});

const predictionSchema = z.object({
  scenarios: z.array(z.object({ name: z.string(), totalCost: z.number(), costPerUnit: z.number(), probability: z.number(), duration: z.number() })),
  histogram: z.array(z.object({ bin: z.string(), count: z.number() })),
  monthly: z.array(z.object({ month: z.string(), cost: z.number() })),
  risks: z.array(z.object({ level: z.string(), title: z.string(), description: z.string(), mitigation: z.string() })).optional(),
  keyFactors: z.array(z.object({ name: z.string(), impact: z.number(), direction: z.string() })).optional(),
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
  parseDocument: estimatorProcedure.input(z.object({ content: z.string().min(10).max(100_000), projectName: z.string().max(255).optional() })).mutation(async ({ input }) => {
    const startedAt = Date.now();
    const data = await structuredCompletion(
      "Extrae información de licitaciones mineras chilenas. Responde solo JSON con resumenEjecutivo, requisitosTecnicos, riesgos, documentacionRequerida, criteriosEvaluacion, garantias y plazos.",
      `Proyecto: ${input.projectName ?? "Sin nombre"}\n\nDocumento:\n${input.content}`,
      parseResultSchema,
    );
    return { success: true as const, data, source: "ai" as const, processingTimeMs: Date.now() - startedAt };
  }),
  generateAPU: estimatorProcedure.input(z.object({ description: z.string().min(5).max(2000), altitud: z.string().max(255).optional(), clima: z.string().max(255).optional(), turno: z.string().max(255).optional() })).mutation(async ({ input }) => {
    const startedAt = Date.now();
    const data = await structuredCompletion(
      "Genera un APU minero chileno. Responde solo JSON con actividad, unidad, precioUnitarioTotal, factorProductividad, rendimiento, manoObra, materiales, equipos, subcontratos y notas.",
      JSON.stringify(input), apuResultSchema,
    );
    return { success: true as const, data, source: "ai" as const, processingTimeMs: Date.now() - startedAt };
  }),
  predictCost: estimatorProcedure.input(z.object({ projectType: z.enum(["superficie", "subterranea", "industrial", "obra_civil"]), altitud: z.number().nonnegative().optional(), distanciaSantiago: z.number().nonnegative().optional(), volumen: z.number().positive().optional(), numTrabajadores: z.number().int().positive().optional() })).mutation(async ({ input }) => {
    const startedAt = Date.now();
    const data = await structuredCompletion(
      "Estima costos mineros. Responde solo JSON con scenarios, histogram, monthly, risks y keyFactors. Explicita incertidumbre; no inventes fuentes.",
      JSON.stringify(input), predictionSchema,
    );
    return { success: true as const, data, source: "ai" as const, processingTimeMs: Date.now() - startedAt };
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
