import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle2, Circle } from "lucide-react";
import { StepUpload } from "./StepUpload";
import { StepAnalyze } from "./StepAnalyze";
import { StepCompliance } from "./StepCompliance";
import { StepBudget } from "./StepBudget";
import { StepGates } from "./StepGates";
import { StepPackage } from "./StepPackage";

const STEPS = [
  "Cargar bases",
  "Analizar",
  "Matriz cumplimiento",
  "Presupuesto",
  "Puertas G1-G3",
  "Expediente",
];

export function WizardTender({ projectId }: { projectId: number }) {
  const [step, setStep] = useState(1);
  const [documentId, setDocumentId] = useState<number | null>(null);
  const [analysisDone, setAnalysisDone] = useState(false);
  const [enrichDone, setEnrichDone] = useState(false);

  const project = trpc.projects.getById.useQuery({ id: projectId });
  const dashboard = trpc.tender.dashboard.useQuery({ projectId }, { enabled: !!projectId });

  const completed: Record<number, boolean> = {
    1: !!documentId || (dashboard.data?.requirements?.length ?? 0) > 0,
    2: analysisDone,
    3: (dashboard.data?.requirements?.length ?? 0) > 0,
    4: enrichDone,
    5: dashboard.data?.gates?.some(g => g.status === "aprobado") ?? false,
    6: dashboard.data?.gates?.some(g => g.gate === "G3" && g.status === "aprobado") ?? false,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{project.data?.name ?? "Proyecto"}</h1>
          <p className="text-xs text-muted-foreground">
            {project.data?.client ? `Mandante: ${project.data.client}` : "Sin mandante"} ·{" "}
            {project.data?.status ?? "borrador"}
          </p>
        </div>
        <div className="flex gap-2">
          {step > 1 && (
            <Button variant="outline" size="sm" onClick={() => setStep(s => s - 1)}>
              ← Anterior
            </Button>
          )}
          {step < 6 && (
            <Button size="sm" onClick={() => setStep(s => s + 1)} disabled={!completed[step]}>
              Siguiente →
            </Button>
          )}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {STEPS.map((label, i) => {
          const s = i + 1;
          return (
            <button
              key={s}
              onClick={() => setStep(s)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                step === s
                  ? "bg-[#c8753d] text-white"
                  : completed[s]
                    ? "bg-emerald-900/30 text-emerald-300"
                    : "bg-[#1a2328] text-[#748188]"
              }`}
            >
              {completed[s] ? (
                <CheckCircle2 className="size-3" />
              ) : (
                <Circle className="size-3" />
              )}
              {label}
            </button>
          );
        })}
      </div>

      <Card className="p-6">
        {step === 1 && <StepUpload projectId={projectId} onDocumentReady={setDocumentId} />}
        {step === 2 && (
          <StepAnalyze
            projectId={projectId}
            documentId={documentId}
            onComplete={() => setAnalysisDone(true)}
          />
        )}
        {step === 3 && <StepCompliance projectId={projectId} />}
        {step === 4 && (
          <StepBudget projectId={projectId} onEnrichComplete={() => setEnrichDone(true)} />
        )}
        {step === 5 && <StepGates projectId={projectId} />}
        {step === 6 && <StepPackage projectId={projectId} />}
      </Card>
    </div>
  );
}
