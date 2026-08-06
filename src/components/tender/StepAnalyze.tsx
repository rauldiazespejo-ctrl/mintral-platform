import { useState } from "react";
import { toast } from "sonner";
import { Brain, Loader2, CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";

interface AnalysisResult {
  projectId: number;
  extraction: {
    proyecto: Record<string, unknown>;
    resumen: {
      requisitos: number;
      partidas: number;
      riesgos: number;
      garantias: number;
      hitos: number;
      criteriosEvaluacion: number;
      documentacionRequerida: number;
      camposNoInformados: string[];
    };
    metadata: Record<string, unknown>;
  };
}

export function StepAnalyze({
  projectId,
  documentId,
  onComplete,
}: {
  projectId: number;
  documentId: number | null;
  onComplete: () => void;
}) {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const analyze = trpc.tender.analyze.useMutation();

  const run = async () => {
    if (!documentId) return toast.error("Primero cargue una base técnica en el Paso 1.");
    try {
      const r = await analyze.mutateAsync({ documentId, projectId });
      setResult(r);
      onComplete();
      toast.success(
        `Análisis completado: ${r.extraction.resumen.requisitos} requisitos, ${r.extraction.resumen.partidas} partidas.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error en el análisis");
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold flex items-center gap-2">
        <Brain className="size-5 text-[#c8753d]" />
        Paso 2: Análisis inteligente
      </h2>
      <p className="text-xs text-muted-foreground">
        La IA analiza la base técnica server-side. El documento no se envía a terceros.
      </p>

      {!documentId && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-900/50 bg-amber-950/20 p-4 text-sm text-amber-200">
          <AlertTriangle className="size-4" />
          Primero cargue una base técnica en el Paso 1.
        </div>
      )}

      <Button
        onClick={run}
        disabled={!documentId || analyze.isPending}
        className="w-full"
        size="lg"
      >
        {analyze.isPending ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Analizando documento…
          </>
        ) : (
          "Iniciar análisis IA"
        )}
      </Button>

      {result && (
        <div className="space-y-3 rounded-lg border border-emerald-900/30 bg-emerald-950/10 p-4">
          <div className="flex items-center gap-2 text-emerald-300">
            <CheckCircle2 className="size-5" />
            Análisis completado
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div className="rounded bg-black/20 p-3">
              <p className="text-muted-foreground">Requisitos</p>
              <p className="text-xl font-bold">{result.extraction.resumen.requisitos}</p>
            </div>
            <div className="rounded bg-black/20 p-3">
              <p className="text-muted-foreground">Partidas</p>
              <p className="text-xl font-bold">{result.extraction.resumen.partidas}</p>
            </div>
            <div className="rounded bg-black/20 p-3">
              <p className="text-muted-foreground">Riesgos</p>
              <p className="text-xl font-bold">{result.extraction.resumen.riesgos}</p>
            </div>
          </div>
          {result.extraction.resumen.camposNoInformados?.length > 0 && (
            <div className="text-xs text-muted-foreground">
              ⚠ {result.extraction.resumen.camposNoInformados.length} campos no informados:{" "}
              {result.extraction.resumen.camposNoInformados.slice(0, 5).join(", ")}
            </div>
          )}
          <Button variant="outline" className="w-full" onClick={() => onComplete()}>
            Continuar a matriz de cumplimiento <ArrowRight className="ml-2 size-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
