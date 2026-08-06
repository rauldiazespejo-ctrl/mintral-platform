import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { DollarSign, Loader2, TrendingUp } from "lucide-react";

export function StepBudget({
  projectId,
  onEnrichComplete,
}: {
  projectId: number;
  onEnrichComplete: () => void;
}) {
  const budget = trpc.budget.list.useQuery({ projectId });
  const enrich = trpc.tender.enrichBudget.useMutation();
  const utils = trpc.useUtils();

  const handleEnrich = async () => {
    try {
      const result = await enrich.mutateAsync({ projectId });
      toast.success(
        `${result.enriched}/${result.total} partidas enriquecidas con precios históricos.`,
      );
      await utils.budget.list.invalidate({ projectId });
      onEnrichComplete();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al enriquecer");
    }
  };

  const totalValorizado = (budget.data ?? [])
    .filter(item => item.totalPrice !== null)
    .reduce((sum, item) => sum + Number(item.totalPrice), 0);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold flex items-center gap-2">
        <DollarSign className="size-5 text-[#c8753d]" />
        Paso 4: Presupuesto valorizado
      </h2>
      <p className="text-xs text-muted-foreground">
        Revise las partidas y enriquezca con precios históricos reales de su base de datos.
      </p>

      <div className="flex flex-wrap items-center gap-4">
        <Button onClick={handleEnrich} disabled={enrich.isPending} size="lg">
          {enrich.isPending ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Enriqueciendo…
            </>
          ) : (
            <>
              <TrendingUp className="mr-2 size-4" />
              Enriquecer con precios históricos
            </>
          )}
        </Button>
        {totalValorizado > 0 && (
          <p className="text-sm">
            Total valorizado:{" "}
            <strong className="text-emerald-400">
              CLP {totalValorizado.toLocaleString("es-CL")}
            </strong>
          </p>
        )}
      </div>

      {budget.isLoading && <p className="text-sm text-muted-foreground">Cargando partidas…</p>}

      {budget.data && !budget.data.length && (
        <p className="text-sm text-muted-foreground">
          No hay partidas aún. Ejecute el análisis en el Paso 2.
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left">Descripción</th>
              <th>Unidad</th>
              <th>Cantidad</th>
              <th>Precio Unit.</th>
              <th>Total</th>
              <th>Moneda</th>
              <th>Fuente</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {(budget.data ?? []).map(item => (
              <tr key={item.id} className="border-t">
                <td className="max-w-md p-2">{item.description}</td>
                <td className="p-2 text-center">{item.unit ?? "—"}</td>
                <td className="p-2 text-center">{item.quantity ?? "—"}</td>
                <td className="p-2 text-center font-mono">
                  {item.unitPrice !== null ? Number(item.unitPrice).toLocaleString("es-CL") : "—"}
                </td>
                <td className="p-2 text-center font-mono">
                  {item.totalPrice !== null
                    ? Number(item.totalPrice).toLocaleString("es-CL")
                    : "—"}
                </td>
                <td className="p-2 text-center">{item.currency ?? "—"}</td>
                <td className="max-w-xs p-2 text-muted-foreground truncate">
                  {item.source ?? "—"}
                </td>
                <td className="p-2 text-center uppercase text-xs">{item.validationStatus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
