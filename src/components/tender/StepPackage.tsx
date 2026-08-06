import { useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Package, Download, Loader2, CheckCircle2 } from "lucide-react";

export function StepPackage({ projectId }: { projectId: number }) {
  const dashboard = trpc.tender.dashboard.useQuery({ projectId });
  const packageMutation = trpc.tender.package.useMutation();
  const project = trpc.projects.getById.useQuery({ id: projectId });
  const [downloaded, setDownloaded] = useState(false);

  const g3 = dashboard.data?.gates?.find(g => g.gate === "G3");
  const isReady = g3?.status === "aprobado";

  const handleDownload = async () => {
    try {
      const file = await packageMutation.mutateAsync({ projectId });
      const url = URL.createObjectURL(
        new Blob([file.content], { type: file.mimeType }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = file.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setDownloaded(true);
      toast.success("Expediente controlado generado");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No fue posible generar");
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold flex items-center gap-2">
        <Package className="size-5 text-[#c8753d]" />
        Paso 6: Expediente controlado
      </h2>
      <p className="text-xs text-muted-foreground">
        Genere el expediente completo con trazabilidad verificable. Requiere G3 aprobada.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground">Proyecto</p>
          <p className="font-semibold">{project.data?.name ?? "—"}</p>
        </div>
        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground">Mandante</p>
          <p className="font-semibold">{project.data?.client ?? "No informado"}</p>
        </div>
        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground">Decisión</p>
          <p className="font-semibold uppercase">
            {dashboard.data?.control?.decision ?? "pendiente"}
          </p>
        </div>
        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground">Puerta G3</p>
          <p className={`font-semibold uppercase ${isReady ? "text-emerald-400" : "text-amber-400"}`}>
            {g3?.status ?? "pendiente"}
          </p>
        </div>
      </div>

      {!isReady && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-900/50 bg-amber-950/20 p-4 text-sm text-amber-200">
          <Package className="size-4" />
          Apruebe G3 en el Paso 5 antes de generar el expediente.
        </div>
      )}

      <Button
        onClick={handleDownload}
        disabled={!isReady || packageMutation.isPending || downloaded}
        className="w-full"
        size="lg"
      >
        {downloaded ? (
          <>
            <CheckCircle2 className="mr-2 size-4" />
            Expediente descargado
          </>
        ) : packageMutation.isPending ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Generando expediente…
          </>
        ) : (
          <>
            <Download className="mr-2 size-4" />
            Generar expediente controlado
          </>
        )}
      </Button>

      {downloaded && (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            setDownloaded(false);
            handleDownload();
          }}
        >
          <Download className="mr-2 size-4" />
          Descargar nuevamente
        </Button>
      )}
    </div>
  );
}
