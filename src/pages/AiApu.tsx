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
  const generate = trpc.ai.generateAPU.useMutation();
  const utils = trpc.useUtils();
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'mano_obra' | 'material' | 'equipo' | 'subcontrato'>('material');
  const [unit, setUnit] = useState('un');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('0');
  const [editingId, setEditingId] = useState<number | null>(null);

  const resetForm = () => {
    setDescription(''); setType('material'); setUnit('un'); setQuantity('1'); setUnitPrice('0'); setEditingId(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if (!projectId || !budgetItemId) return;
    try {
      const values = { projectId, budgetItemId, type, description, unit, quantity: Number(quantity), unitPrice: Number(unitPrice) };
      if (editingId) await update.mutateAsync({ id: editingId, ...values });
      else await create.mutateAsync(values);
      await utils.apu.list.invalidate({ projectId, budgetItemId }); resetForm(); toast.success(editingId ? 'Recurso APU actualizado' : 'Recurso APU guardado');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible guardar'); }
  };
  const askAI = async () => {
    const item = budget.data?.find((candidate) => candidate.id === budgetItemId); if (!item?.description) return;
    try { await generate.mutateAsync({ description: item.description }); toast.success('Sugerencia generada; revise antes de incorporarla'); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Proveedor IA no disponible'); }
  };
  const total = (resources.data ?? []).reduce((sum, resource) => sum + Number(resource.totalPrice ?? 0), 0);
  return <div className="space-y-5">
    <div><h1 className="text-xl font-semibold">Análisis de precio unitario</h1><p className="text-xs text-muted-foreground">Recursos persistidos por partida; las sugerencias IA nunca se guardan automáticamente.</p></div>
    <div className="grid md:grid-cols-2 gap-3"><select value={projectId ?? ''} onChange={(e) => { setProjectSelection(Number(e.target.value)); setItemSelection(null); }} className="bg-background border rounded-md p-2 text-sm">{(projects.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select><select value={budgetItemId ?? ''} onChange={(e) => setItemSelection(Number(e.target.value))} className="bg-background border rounded-md p-2 text-sm">{(budget.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.description}</option>)}</select></div>
    {!budgetItemId && <p className="border rounded-lg p-8 text-center text-sm text-muted-foreground">Agregue una partida al presupuesto para crear su APU.</p>}
    {budgetItemId && <form onSubmit={submit} className="grid md:grid-cols-5 gap-3 border rounded-lg p-4"><Input required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Recurso" /><select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="bg-background border rounded-md p-2 text-sm"><option value="mano_obra">Mano de obra</option><option value="material">Material</option><option value="equipo">Equipo</option><option value="subcontrato">Subcontrato</option></select><Input required value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Unidad" /><Input required type="number" min="0" step="any" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Cantidad" /><Input required type="number" min="0" step="any" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} placeholder="Precio" /><Button disabled={create.isPending || update.isPending} className={editingId ? 'md:col-span-3' : 'md:col-span-4'}>{editingId ? 'Actualizar recurso' : 'Agregar recurso'}</Button>{editingId && <Button type="button" variant="outline" onClick={resetForm}>Cancelar</Button>}<Button type="button" variant="outline" onClick={askAI} disabled={generate.isPending}>Sugerir con IA</Button></form>}
    {resources.error && <p className="text-sm text-red-500">{resources.error.message}</p>}
    <div className="border rounded-lg divide-y">{(resources.data ?? []).map((resource) => <div key={resource.id} className="grid md:grid-cols-7 gap-2 p-3 text-sm items-center"><span>{resource.type}</span><strong>{resource.description}</strong><span>{resource.quantity} {resource.unit}</span><span>$ {Number(resource.unitPrice ?? 0).toLocaleString('es-CL')}</span><span className="text-right">$ {Number(resource.totalPrice ?? 0).toLocaleString('es-CL')}</span><Button size="sm" variant="outline" onClick={() => { setEditingId(resource.id); setType(resource.type); setDescription(resource.description); setUnit(resource.unit ?? 'un'); setQuantity(resource.quantity ?? '0'); setUnitPrice(resource.unitPrice ?? '0'); }}>Editar</Button><Button size="sm" variant="destructive" disabled={remove.isPending} onClick={async () => { if (!projectId || !budgetItemId || !window.confirm('¿Eliminar este recurso APU?')) return; try { await remove.mutateAsync({ id: resource.id, projectId, budgetItemId }); if (editingId === resource.id) resetForm(); await utils.apu.list.invalidate({ projectId, budgetItemId }); toast.success('Recurso eliminado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible eliminar'); } }}>Eliminar</Button></div>)}</div>
    <p className="text-right text-lg font-semibold">Total directo: $ {total.toLocaleString('es-CL')}</p>
    {generate.data && <pre className="border rounded-lg p-4 text-xs overflow-auto whitespace-pre-wrap">{JSON.stringify(generate.data.data, null, 2)}</pre>}
  </div>;
}
