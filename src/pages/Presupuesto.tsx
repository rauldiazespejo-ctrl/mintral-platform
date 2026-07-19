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
  const update = trpc.budget.update.useMutation();
  const remove = trpc.budget.delete.useMutation();
  const approve = trpc.budget.approve.useMutation();
  const utils = trpc.useUtils();
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [currency, setCurrency] = useState('CLP');
  const [source, setSource] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);

  const resetForm = () => {
    setDescription('');
    setUnit('');
    setQuantity('');
    setUnitPrice('');
    setCurrency('CLP');
    setSource('');
    setEditingId(null);
  };

  const refresh = () => projectId ? utils.budget.list.invalidate({ projectId }) : Promise.resolve();
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!projectId) return;
    try {
      const values = { projectId, description, unit: unit || null, quantity: quantity === '' ? null : Number(quantity), unitPrice: unitPrice === '' ? null : Number(unitPrice), currency: unitPrice === '' ? null : currency, source };
      if (editingId) await update.mutateAsync({ id: editingId, ...values });
      else await create.mutateAsync(values);
      resetForm();
      await refresh();
      toast.success(editingId ? 'Partida actualizada' : 'Partida creada y persistida');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible guardar la partida'); }
  };

  const approvedItems = (budget.data ?? []).filter(item => item.validationStatus === 'aprobado' && item.totalPrice !== null);
  const totalsByCurrency = approvedItems.reduce<Record<string, number>>((totals, item) => {
    const currencyCode = item.currency ?? 'SIN_MONEDA';
    totals[currencyCode] = (totals[currencyCode] ?? 0) + Number(item.totalPrice);
    return totals;
  }, {});
  return <div className="space-y-5">
    <div className="flex items-center justify-between gap-4">
      <div><h1 className="text-xl font-semibold">Presupuesto</h1><p className="text-xs text-muted-foreground">Partidas persistidas por proyecto</p></div>
      <select value={projectId ?? ''} onChange={(e) => setSelected(Number(e.target.value))} className="bg-background border rounded-md px-3 py-2 text-sm">
        {(projects.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </div>
    {!projectId && <div className="border rounded-lg p-8 text-center text-sm text-muted-foreground">Crea un proyecto para comenzar un presupuesto.</div>}
    {projectId && <form onSubmit={submit} className="grid md:grid-cols-7 gap-3 border rounded-lg p-4">
      <Input required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción de partida" className="md:col-span-2" />
      <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Unidad (si está informada)" />
      <Input type="number" min="0.000001" step="any" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Cantidad real" />
      <Input type="number" min="0" step="any" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} placeholder="Precio real" />
      <Input value={currency} disabled={!unitPrice} maxLength={3} onChange={(e) => setCurrency(e.target.value.toUpperCase())} placeholder="Moneda" />
      <Input required value={source} onChange={(e) => setSource(e.target.value)} placeholder="Fuente: cotización/documento" />
      <Button disabled={create.isPending || update.isPending} className={editingId ? 'md:col-span-6' : 'md:col-span-7'}>{create.isPending || update.isPending ? 'Guardando…' : editingId ? 'Actualizar partida' : 'Agregar partida para revisión'}</Button>
      {editingId && <Button type="button" variant="outline" onClick={resetForm}>Cancelar</Button>}
    </form>}
    {budget.isLoading && <p className="text-sm text-muted-foreground">Cargando presupuesto…</p>}
    {budget.error && <p className="text-sm text-red-500">{budget.error.message}</p>}
    <div className="border rounded-lg overflow-x-auto">
      <table className="w-full text-sm"><thead><tr className="border-b bg-muted/30"><th className="p-3 text-left">Descripción / fuente</th><th>Unidad</th><th>Cantidad</th><th>P. unitario</th><th>Total</th><th>Estado</th><th /></tr></thead>
      <tbody>{(budget.data ?? []).map((item) => <tr key={item.id} className="border-b"><td className="p-3"><span className="block">{item.description}</span><small className="text-muted-foreground">{item.source}</small></td><td className="text-center">{item.unit ?? 'No informada'}</td><td className="text-right">{item.quantity ?? 'Pendiente'}</td><td className="text-right">{item.unitPrice === null ? 'Pendiente' : `${item.currency ?? ''} ${Number(item.unitPrice).toLocaleString('es-CL')}`}</td><td className="text-right">{item.totalPrice === null ? 'Pendiente' : `${item.currency ?? ''} ${Number(item.totalPrice).toLocaleString('es-CL')}`}</td><td className="text-center text-xs uppercase">{item.validationStatus}</td><td className="p-2 text-right space-x-2"><Button variant="outline" size="sm" onClick={() => { setEditingId(item.id); setDescription(item.description ?? ''); setUnit(item.unit ?? ''); setQuantity(item.quantity ?? ''); setUnitPrice(item.unitPrice ?? ''); setCurrency(item.currency ?? 'CLP'); setSource(item.source ?? ''); }}>Editar</Button>{item.validationStatus !== 'aprobado' && <Button size="sm" disabled={approve.isPending} onClick={async () => { if (!projectId) return; try { await approve.mutateAsync({ id: item.id, projectId }); await refresh(); toast.success('Partida aprobada'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible aprobar'); } }}>Aprobar</Button>}<Button variant="destructive" size="sm" disabled={remove.isPending} onClick={async () => { if (!projectId || !window.confirm('¿Eliminar esta partida y sus recursos APU?')) return; try { await remove.mutateAsync({ id: item.id, projectId }); if (editingId === item.id) resetForm(); await refresh(); toast.success('Partida eliminada'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible eliminar la partida'); } }}>Eliminar</Button></td></tr>)}</tbody></table>
      {!budget.isLoading && !(budget.data?.length) && <p className="p-8 text-center text-sm text-muted-foreground">No hay partidas para este proyecto.</p>}
    </div>
    <div className="text-right"><p className="text-lg font-semibold">Total aprobado: {approvedItems.length ? Object.entries(totalsByCurrency).map(([code, amount]) => `${code} ${amount.toLocaleString('es-CL')}`).join(' · ') : 'Sin partidas valorizadas aprobadas'}</p><p className="text-xs text-muted-foreground">Los registros pendientes no se incluyen y nunca se suman monedas distintas.</p></div>
  </div>;
}
