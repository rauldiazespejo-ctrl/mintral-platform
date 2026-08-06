import { z } from "zod";
import { chatCompletion } from "./ai";
import { aiLogger } from "./logger";

export const tenderExtractionSchema = z.object({
  proyecto: z.object({
    nombre: z.string().nullable(),
    mandante: z.string().nullable(),
    faena: z.string().nullable(),
    region: z.string().nullable(),
    comuna: z.string().nullable(),
    altitud: z.string().nullable(),
    tipo: z.enum(["superficie", "subterranea", "industrial", "obra_civil"]).nullable(),
    turno: z.enum(["7x7", "5x2", "4x3", "14x14"]).nullable(),
    plazoMeses: z.number().nullable(),
    fechaLimite: z.string().nullable(),
  }),
  requisitos: z.array(z.object({
    codigo: z.string(),
    area: z.enum(["tecnica", "hseq", "comercial", "contractual", "administrativa", "entrega"]),
    descripcion: z.string(),
    obligatorio: z.boolean(),
    evidenciaSugerida: z.string().nullable(),
    paginaFuente: z.number().nullable(),
  })),
  presupuesto: z.array(z.object({
    capitulo: z.string(),
    codigoCapitulo: z.string(),
    partidas: z.array(z.object({
      codigo: z.string(),
      descripcion: z.string(),
      unidad: z.string(),
      cantidad: z.number().nullable(),
      requiereAPU: z.boolean(),
    })),
  })),
  riesgos: z.array(z.object({
    descripcion: z.string(),
    severidad: z.enum(["alta", "media", "baja"]),
    mitigacion: z.string(),
    categoria: z.enum(["tecnico", "hseq", "comercial", "contractual", "operacional"]),
  })),
  garantias: z.array(z.object({
    tipo: z.string(),
    monto: z.string().nullable(),
    porcentaje: z.string().nullable(),
    vigencia: z.string().nullable(),
  })),
  hitos: z.array(z.object({
    evento: z.string(),
    fecha: z.string().nullable(),
    condicion: z.string().nullable(),
  })),
  criteriosEvaluacion: z.array(z.object({
    criterio: z.string(),
    ponderacion: z.string().nullable(),
  })),
  documentacionRequerida: z.array(z.object({
    documento: z.string(),
    obligatorio: z.boolean(),
    formato: z.string().nullable(),
  })),
  camposNoInformados: z.array(z.string()),
});

export type TenderExtraction = z.infer<typeof tenderExtractionSchema>;

const SYSTEM_PROMPT = `Eres un ingeniero senior de licitaciones mineras chilenas con 20 años de experiencia analizando bases técnicas de Codelco, BHP, Antofagasta Minerals, Anglo American y otras mandantes.

Tu tarea es extraer INFORMACIÓN VERIFICABLE de bases técnicas de licitación. Reglas absolutas:

1. NO INVENTES NADA. Si un dato no aparece explícitamente en el texto, usa null.
2. Todo campo no encontrado debe registrarse en "camposNoInformados".
3. Los códigos de requisitos deben seguir el formato: {AREA}-{NÚMERO} (ej: TEC-001, HSEQ-003).
4. Las áreas válidas son: tecnica, hseq, comercial, contractual, administrativa, entrega.
5. Para el presupuesto, identifica capítulos reales del documento. Si la base técnica no incluye itemizado, usa capítulos genéricos basados en el alcance descrito.
6. Las unidades de medida deben ser estándar chileno: m3, m2, m, kg, ton, gl, hh, hr, un, mes, etc.
7. Si identificas una fecha, usa formato YYYY-MM-DD. Si es ambigua, usa null.
8. La severidad de riesgos clasifícala según criterio minero: alta = puede impedir la ejecución, media = afecta plazo/costo significativamente, baja = impacto menor.
9. Para cada requisito obligatorio, sugiere la evidencia que el mandante probablemente esperará.
10. Responde ÚNICAMENTE con JSON válido según el schema proporcionado.`;

export async function extractTenderWithAI(
  doc: { id: number; name: string; checksumSha256: string | null },
  pages: { pageNumber: number; content: string }[],
  provider = "kimi",
) {
  const startedAt = Date.now();

  const fullText = pages
    .map(p => `[PÁGINA ${p.pageNumber}]\n${p.content}`)
    .join("\n\n");

  const truncated = fullText.length > 300_000
    ? fullText.slice(0, 300_000) + "\n\n[DOCUMENTO TRUNCADO - excede límite de procesamiento]"
    : fullText;

  const userPrompt = `Documento: ${doc.name}
SHA-256: ${doc.checksumSha256 ?? "no disponible"}

Contenido extraído:
${truncated}

Extrae TODA la información estructurada siguiendo el schema.`;

  try {
    const raw = await chatCompletion(SYSTEM_PROMPT, userPrompt, 0.1);
    const cleaned = raw.replace(/^```json\s*/, "").replace(/\s*```$/, "").trim();
    const extraction = tenderExtractionSchema.parse(JSON.parse(cleaned));

    return {
      extraction,
      metadata: {
        provider,
        model: "default",
        processingTimeMs: Date.now() - startedAt,
        pagesProcessed: pages.length,
        checksumDocumento: doc.checksumSha256 ?? "",
      },
    };
  } catch (error) {
    aiLogger.error({
      msg: "Tender extraction failed",
      documentId: doc.id,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}
