import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { ShieldAlert, CheckCircle2, Lock } from "lucide-react";

const GATE_NAMES = { G1: "Documentación", G2: "Presupuesto", G3: "Decisión GO" } as const;

export function StepGates({ projectId }: { projectId: number }) {
  const dashboard = trpc.tender.dashboard.useQuery({ projectId });
  const gate = trpc.tender.reviewGate.useMutation();
  const utils = trpc.useUtils();

  const refresh = () => utils.tender.dashboard.invalidate({ projectId });

  const gates = Object.fromEntries(
    (dashboard.data?.gates ?? []).map(item => [item.gate, item]),
  );

  const handleApprove = async (gateName: "G1" | "G2" | "G3") => {
    const notes = window.prompt(`Evidencia de aprobación ${gateName} (mín. 5 caracteres)`);
    if (!notes) return;
    try {
      await gate.mutateAsync({ projectId, gate: gateName, status: "aprobado", notes });
      await refresh();
      toast.success(`${gateName} aprobada`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `${gateName} bloqueada`);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold flex items-center gap-2">
        <ShieldAlert className="size-5 text-[#c8753d]" />
        Paso 5: Puertas de control G1-G3
      </h2>
      <p className="text-xs text-muted-foreground">
        Cada puerta valida precondiciones automáticamente. Debe aprobarlas en orden.
      </p>

      <div className="grid gap-4 sm:grid-cols-3">
        {(["G1", "G2", "G3"] as const).map(name => {
          const status = gates[name]?.status ?? "pendiente_revision";
          const isApproved = status === "aprobado";
          return (
            <div
              key={name}
              className={`rounded-lg border p-4 ${
                isApproved
                  ? "border-emerald-900/50 bg-emerald-950/20"
                  : "border-[#344147] bg-[#0d1215]"
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                {isApproved ? (
                  <CheckCircle2 className="size-5 text-emerald-400" />
                ) : (
                  <Lock className="size-5 text-[#748188]" />
                )}
                <h3 className="font-semibold uppercase">{name}</h3>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                {GATE_NAMES[name]}
              </p>
              <p className="text-xs uppercase mb-3">{status}</p>
              {!isApproved && (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  disabled={gate.isPending}
                  onClick={() => handleApprove(name)}
                >
                  {gate.isPending ? "Validando…" : `Aprobar ${name}`}
                </Button>
              )}
              {gates[name]?.notes && (
                <p className="mt-2 text-xs text-muted-foreground line-clamp-2">
                  {gates[name].notes}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
