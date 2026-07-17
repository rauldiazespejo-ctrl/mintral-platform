import { useState } from 'react';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function Presupuesto() {
  const projects = trpc.projects.list.useQuery();
  const [selected, setSelected] = useState<number | null>(null);
  const projectId = selected ?? projects.data?.[0]?.id ?? null;
  const budget = trpc.budget.list.useQuery({ projectId: projectId ?? 0 }, { enabled: Boolean(projectId) });
  const create = trpc.budget.create.useMutation();
  const remove = trpc.budget.delete.useMutation();
  const utils = trpc.useUtils();
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState('un');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('0');

  const refresh = () => projectId ? utils.budget.list.invalidate({ projectId }) : Promise.resolve();
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!projectId) return;
    try {
      await create.mutateAsync({ projectId, description, unit, quantity: Number(quantity), unitPrice: Number(unitPrice) });
      setDescription('');
      await refresh();
      toast.success('Partida creada y persistida');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible crear la partida'); }
  };

  const total = (budget.data ?? []).reduce((sum, item) => sum + Number(item.totalPrice ?? 0), 0);
  return <div className="space-y-5">
    <div className="flex items-center justify-between gap-4">
      <div><h1 className="text-xl font-semibold">Presupuesto</h1><p className="text-xs text-muted-foreground">Partidas persistidas por proyecto</p></div>
      <select value={projectId ?? ''} onChange={(e) => setSelected(Number(e.target.value))} className="bg-background border rounded-md px-3 py-2 text-sm">
        {(projects.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </div>
    {!projectId && <div className="border rounded-lg p-8 text-center text-sm text-muted-foreground">Crea un proyecto para comenzar un presupuesto.</div>}
    {projectId && <form onSubmit={submit} className="grid md:grid-cols-5 gap-3 border rounded-lg p-4">
      <Input required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción de partida" className="md:col-span-2" />
      <Input required value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Unidad" />
      <Input required type="number" min="0" step="any" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Cantidad" />
      <Input required type="number" min="0" step="any" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} placeholder="Precio unitario" />
      <Button disabled={create.isPending} className="md:col-span-5">{create.isPending ? 'Guardando…' : 'Agregar partida'}</Button>
    </form>}
    {budget.isLoading && <p className="text-sm text-muted-foreground">Cargando presupuesto…</p>}
    {budget.error && <p className="text-sm text-red-500">{budget.error.message}</p>}
    <div className="border rounded-lg overflow-x-auto">
      <table className="w-full text-sm"><thead><tr className="border-b bg-muted/30"><th className="p-3 text-left">Descripción</th><th>Unidad</th><th>Cantidad</th><th>P. unitario</th><th>Total</th><th /></tr></thead>
      <tbody>{(budget.data ?? []).map((item) => <tr key={item.id} className="border-b"><td className="p-3">{item.description}</td><td className="text-center">{item.unit}</td><td className="text-right">{item.quantity}</td><td className="text-right">$ {Number(item.unitPrice ?? 0).toLocaleString('es-CL')}</td><td className="text-right">$ {Number(item.totalPrice ?? 0).toLocaleString('es-CL')}</td><td className="p-2 text-right"><Button variant="destructive" size="sm" onClick={async () => { if (!projectId) return; await remove.mutateAsync({ id: item.id, projectId }); await refresh(); }}>Eliminar</Button></td></tr>)}</tbody></table>
      {!budget.isLoading && !(budget.data?.length) && <p className="p-8 text-center text-sm text-muted-foreground">No hay partidas para este proyecto.</p>}
    </div>
    <div className="text-right text-lg font-semibold">Total: $ {total.toLocaleString('es-CL')}</div>
  </div>;
}
