import { useState } from 'react';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';

export default function AiPredict() {
  const projects = trpc.projects.list.useQuery();
  const [selection, setSelection] = useState<number | null>(null);
  const project = projects.data?.find((item) => item.id === (selection ?? projects.data?.[0]?.id));
  const predict = trpc.ai.predictCost.useMutation();
  const run = async () => {
    if (!project) return;
    try {
      await predict.mutateAsync({ projectId: project.id });
      toast.success('Comparación calculada desde proyectos reales aprobados');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible generar la predicción'); }
  };
  return <div className="space-y-5">
    <div><h1 className="text-xl font-semibold">Referencia de costos reales</h1><p className="text-xs text-muted-foreground">Calcula mínimo, promedio y máximo únicamente cuando existen al menos tres proyectos comparables aprobados, con costo real y fuente.</p></div>
    <select value={project?.id ?? ''} onChange={(e) => setSelection(Number(e.target.value))} className="w-full bg-background border rounded-md p-2 text-sm">{(projects.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
    <Button onClick={run} disabled={!project || predict.isPending}>{predict.isPending ? 'Verificando fuentes…' : 'Calcular desde datos reales'}</Button>
    {!project && !projects.isLoading && <p className="border rounded-lg p-8 text-center text-sm text-muted-foreground">Cree un proyecto antes de solicitar una predicción.</p>}
    {predict.error && <div role="alert" className="border border-red-500/40 rounded-lg p-4 text-sm text-red-500">{predict.error.message}</div>}
    {predict.data && <pre className="border rounded-lg p-4 text-xs overflow-auto whitespace-pre-wrap">{JSON.stringify(predict.data, null, 2)}</pre>}
  </div>;
}
