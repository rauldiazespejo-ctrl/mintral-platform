import { useState } from 'react';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function AiPredict() {
  const projects = trpc.projects.list.useQuery();
  const [selection, setSelection] = useState<number | null>(null);
  const project = projects.data?.find((item) => item.id === (selection ?? projects.data?.[0]?.id));
  const [volume, setVolume] = useState('1');
  const [workers, setWorkers] = useState('1');
  const predict = trpc.ai.predictCost.useMutation();
  const run = async () => {
    if (!project) return;
    try {
      await predict.mutateAsync({ projectType: project.type, altitud: Number(project.altitud ?? 0), distanciaSantiago: Number(project.distanciaSantiago ?? 0), volumen: Number(volume), numTrabajadores: Number(workers) });
      toast.success('Predicción recibida del proveedor IA');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible generar la predicción'); }
  };
  return <div className="space-y-5">
    <div><h1 className="text-xl font-semibold">Predicción de costos</h1><p className="text-xs text-muted-foreground">Utiliza proyectos persistidos y un proveedor IA configurado; no muestra escenarios simulados.</p></div>
    <div className="grid md:grid-cols-3 gap-3"><select value={project?.id ?? ''} onChange={(e) => setSelection(Number(e.target.value))} className="bg-background border rounded-md p-2 text-sm">{(projects.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><Input type="number" min="0" value={volume} onChange={(e) => setVolume(e.target.value)} placeholder="Volumen" /><Input type="number" min="1" value={workers} onChange={(e) => setWorkers(e.target.value)} placeholder="Trabajadores" /></div>
    <Button onClick={run} disabled={!project || predict.isPending}>{predict.isPending ? 'Procesando…' : 'Generar predicción'}</Button>
    {!project && !projects.isLoading && <p className="border rounded-lg p-8 text-center text-sm text-muted-foreground">Cree un proyecto antes de solicitar una predicción.</p>}
    {predict.error && <div role="alert" className="border border-red-500/40 rounded-lg p-4 text-sm text-red-500">{predict.error.message}</div>}
    {predict.data && <pre className="border rounded-lg p-4 text-xs overflow-auto whitespace-pre-wrap">{JSON.stringify(predict.data.data, null, 2)}</pre>}
  </div>;
}
