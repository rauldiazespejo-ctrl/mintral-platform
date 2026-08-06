import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ShieldCheck } from "lucide-react";

export function StepCompliance({ projectId }: { projectId: number }) {
  const dashboard = trpc.tender.dashboard.useQuery({ projectId });
  const review = trpc.tender.reviewRequirement.useMutation();
  const utils = trpc.useUtils();

  const refresh = () => utils.tender.dashboard.invalidate({ projectId });

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold flex items-center gap-2">
        <ShieldCheck className="size-5 text-[#c8753d]" />
        Paso 3: Matriz de cumplimiento
      </h2>
      <p className="text-xs text-muted-foreground">
        Revise y apruebe cada requisito extraído de la base técnica. Solo los requisitos aprobados
        alimentan la oferta.
      </p>

      {dashboard.isLoading && <p className="text-sm text-muted-foreground">Cargando matriz…</p>}

      {dashboard.data && !dashboard.data.requirements.length && (
        <p className="text-sm text-muted-foreground">
          No hay requisitos aún. Ejecute el análisis en el Paso 2.
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left">Código</th>
              <th className="text-left">Área</th>
              <th className="text-left">Requisito</th>
              <th>Obligatorio</th>
              <th>Evidencia</th>
              <th>Pág.</th>
              <th>Estado</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {(dashboard.data?.requirements ?? []).map(item => (
              <tr key={item.id} className="border-t">
                <td className="p-2 font-mono">{item.code}</td>
                <td className="p-2 uppercase">{item.area}</td>
                <td className="max-w-md p-2">{item.requirement}</td>
                <td className="p-2 text-center">{item.mandatory ? "✅" : "—"}</td>
                <td className="max-w-xs p-2 text-muted-foreground">
                  {item.evidence ?? "Pendiente"}
                </td>
                <td className="p-2 text-center">{item.sourcePage ?? "—"}</td>
                <td className="p-2 text-center uppercase">{item.status}</td>
                <td className="p-2">
                  {item.status !== "aprobado" && (
                    <Button
                      size="sm"
                      disabled={review.isPending}
                      onClick={async () => {
                        try {
                          await review.mutateAsync({
                            projectId,
                            id: item.id,
                            status: "aprobado",
                          });
                          await refresh();
                          toast.success(`Requisito ${item.code} aprobado`);
                        } catch (err) {
                          toast.error(
                            err instanceof Error ? err.message : "No se pudo aprobar",
                          );
                        }
                      }}
                    >
                      Aprobar
                    </Button>
                  )}
                  {item.status === "aprobado" && (
                    <CheckCircle2 className="size-4 text-emerald-400 inline" />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
