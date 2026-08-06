import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { WizardTender } from "@/components/tender/WizardTender";

export default function ControlLicitacion() {
  const projects = trpc.projects.list.useQuery();
  const [selected, setSelected] = useState<number | null>(null);
  const projectId = selected ?? projects.data?.[0]?.id ?? null;

  if (!projectId) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold">Control de licitación</h1>
          <p className="text-xs text-muted-foreground">
            GO/NO-GO, matriz de cumplimiento, RFI y puertas obligatorias G1–G3.
          </p>
        </div>
        <select
          value={projectId ?? ""}
          onChange={event => setSelected(Number(event.target.value))}
          className="w-full rounded-md border bg-background p-2 text-sm"
        >
          {(projects.data ?? []).map(project => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
        <p className="text-sm text-muted-foreground">
          Seleccione un proyecto para iniciar el wizard de licitación automatizada.
        </p>
      </div>
    );
  }

  return <WizardTender projectId={projectId} />;
}
