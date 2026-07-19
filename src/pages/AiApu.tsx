import { useState } from 'react';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function AiApu() {
  const projects = trpc.projects.list.useQuery();
  const [projectSelection, setProjectSelection] = useState<number | null>(null);
  const projectId = projectSelection ?? projects.data?.[0]?.id ?? null;
  const budget = trpc.budget.list.useQuery({ projectId: projectId ?? 0 }, { enabled: Boolean(projectId) });
  const [itemSelection, setItemSelection] = useState<number | null>(null);
  const budgetItemId = itemSelection ?? budget.data?.[0]?.id ?? null;
  const resources = trpc.apu.list.useQuery({ projectId: projectId ?? 0, budgetItemId: budgetItemId ?? 0 }, { enabled: Boolean(projectId && budgetItemId) });
  const create = trpc.apu.create.useMutation();
  const update = trpc.apu.update.useMutation();
  const remove = trpc.apu.delete.useMutation();
  const approve = trpc.apu.approve.useMutation();
  const utils = trpc.useUtils();
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'mano_obra' | 'material' | 'equipo' | 'subcontrato'>('material');
  const [unit, setUnit] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [currency, setCurrency] = useState('CLP');
  const [source, setSource] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);

  const resetForm = () => {
    setDescription(''); setType('material'); setUnit(''); setQuantity(''); setUnitPrice(''); setCurrency('CLP'); setSource(''); setEditingId(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if (!projectId || !budgetItemId) return;
    try {
      const values = { projectId, budgetItemId, type, description, unit: unit || null, quantity: quantity === '' ? null : Number(quantity), unitPrice: unitPrice === '' ? null : Number(unitPrice), currency: unitPrice === '' ? null : currency, source };
      if (editingId) await update.mutateAsync({ id: editingId, ...values });
      else await create.mutateAsync(values);
      await utils.apu.list.invalidate({ projectId, budgetItemId }); resetForm(); toast.success(editingId ? 'Recurso APU actualizado' : 'Recurso APU guardado');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible guardar'); }
  };
  const approved = (resources.data ?? []).filter(resource => resource.validationStatus === 'aprobado' && resource.totalPrice !== null);
  const totals = approved.reduce<Record<string, number>>((values, resource) => { const code = resource.currency ?? 'SIN_MONEDA'; values[code] = (values[code] ?? 0) + Number(resource.totalPrice); return values; }, {});
  return <div className="space-y-5">
    <div><h1 className="text-xl font-semibold">Análisis de precio unitario</h1><p className="text-xs text-muted-foreground">Sólo admite cantidades y precios ingresados con una fuente real identificada. La IA no valoriza recursos.</p></div>
    <div className="grid md:grid-cols-2 gap-3"><select value={projectId ?? ''} onChange={(e) => { setProjectSelection(Number(e.target.value)); setItemSelection(null); }} className="bg-background border rounded-md p-2 text-sm">{(projects.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select><select value={budgetItemId ?? ''} onChange={(e) => setItemSelection(Number(e.target.value))} className="bg-background border rounded-md p-2 text-sm">{(budget.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.description}</option>)}</select></div>
    {!budgetItemId && <p className="border rounded-lg p-8 text-center text-sm text-muted-foreground">Agregue una partida al presupuesto para crear su APU.</p>}
    {budgetItemId && <form onSubmit={submit} className="grid md:grid-cols-7 gap-3 border rounded-lg p-4"><Input required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Recurso" /><select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="bg-background border rounded-md p-2 text-sm"><option value="mano_obra">Mano de obra</option><option value="material">Material</option><option value="equipo">Equipo</option><option value="subcontrato">Subcontrato</option></select><Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Unidad" /><Input type="number" min="0.000001" step="any" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Cantidad real" /><Input type="number" min="0" step="any" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} placeholder="Precio real" /><Input value={currency} disabled={!unitPrice} maxLength={3} onChange={(e) => setCurrency(e.target.value.toUpperCase())} placeholder="Moneda" /><Input required value={source} onChange={(e) => setSource(e.target.value)} placeholder="Fuente verificable" /><Button disabled={create.isPending || update.isPending} className={editingId ? 'md:col-span-6' : 'md:col-span-7'}>{editingId ? 'Actualizar recurso' : 'Agregar para revisión'}</Button>{editingId && <Button type="button" variant="outline" onClick={resetForm}>Cancelar</Button>}</form>}
    {resources.error && <p className="text-sm text-red-500">{resources.error.message}</p>}
    <div className="border rounded-lg divide-y">{(resources.data ?? []).map((resource) => <div key={resource.id} className="grid md:grid-cols-8 gap-2 p-3 text-sm items-center"><span>{resource.type}</span><div><strong className="block">{resource.description}</strong><small className="text-muted-foreground">{resource.source}</small></div><span>{resource.quantity ?? 'Pendiente'} {resource.unit ?? ''}</span><span>{resource.unitPrice === null ? 'Pendiente' : `${resource.currency ?? ''} ${Number(resource.unitPrice).toLocaleString('es-CL')}`}</span><span className="text-right">{resource.totalPrice === null ? 'Pendiente' : `${resource.currency ?? ''} ${Number(resource.totalPrice).toLocaleString('es-CL')}`}</span><span className="text-xs uppercase">{resource.validationStatus}</span><Button size="sm" variant="outline" onClick={() => { setEditingId(resource.id); setType(resource.type); setDescription(resource.description); setUnit(resource.unit ?? ''); setQuantity(resource.quantity ?? ''); setUnitPrice(resource.unitPrice ?? ''); setCurrency(resource.currency ?? 'CLP'); setSource(resource.source ?? ''); }}>Editar</Button><div className="flex gap-1">{resource.validationStatus !== 'aprobado' && <Button size="sm" disabled={approve.isPending} onClick={async () => { if (!projectId || !budgetItemId) return; try { await approve.mutateAsync({ id: resource.id, projectId, budgetItemId }); await utils.apu.list.invalidate({ projectId, budgetItemId }); toast.success('Recurso aprobado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible aprobar'); } }}>Aprobar</Button>}<Button size="sm" variant="destructive" disabled={remove.isPending} onClick={async () => { if (!projectId || !budgetItemId || !window.confirm('¿Eliminar este recurso APU?')) return; try { await remove.mutateAsync({ id: resource.id, projectId, budgetItemId }); if (editingId === resource.id) resetForm(); await utils.apu.list.invalidate({ projectId, budgetItemId }); toast.success('Recurso eliminado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible eliminar'); } }}>Eliminar</Button></div></div>)}</div>
    <p className="text-right text-lg font-semibold">Total directo aprobado: {approved.length ? Object.entries(totals).map(([code, amount]) => `${code} ${amount.toLocaleString('es-CL')}`).join(' · ') : 'Sin recursos valorizados aprobados'}</p>
  </div>;
}
