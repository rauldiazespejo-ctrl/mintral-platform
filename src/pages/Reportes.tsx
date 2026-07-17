import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const csvCell = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`;

export default function Reportes() {
  const projects = trpc.projects.list.useQuery();
  const [selection, setSelection] = useState<number | null>(null);
  const projectId = selection ?? projects.data?.[0]?.id ?? null;
  const budget = trpc.budget.list.useQuery({ projectId: projectId ?? 0 }, { enabled: Boolean(projectId) });
  const pdf = trpc.reports.budgetPdf.useMutation();
  const project = projects.data?.find((item) => item.id === projectId);
  const download = () => {
    if (!project) return;
    const rows = [['Proyecto', project.name], ['Cliente', project.client ?? ''], [], ['Descripción', 'Unidad', 'Cantidad', 'Precio unitario', 'Total'], ...(budget.data ?? []).map((item) => [item.description, item.unit, item.quantity, item.unitPrice, item.totalPrice])];
    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `presupuesto-${project.id}.csv`; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  const downloadPdf = async () => {
    if (!projectId) return;
    try {
      const file = await pdf.mutateAsync({ projectId });
      const bytes = Uint8Array.from(atob(file.base64), (character) => character.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: file.mimeType }));
      const link = document.createElement('a'); link.href = url; link.download = file.fileName; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 0);
      toast.success('Reporte PDF generado');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible generar el PDF'); }
  };
  const total = (budget.data ?? []).reduce((sum, item) => sum + Number(item.totalPrice ?? 0), 0);
  return <div className="space-y-5"><div><h1 className="text-xl font-semibold">Reportes</h1><p className="text-xs text-muted-foreground">Reporte generado desde datos persistidos, sin historial simulado.</p></div>
    <div className="flex flex-wrap gap-3"><select value={projectId ?? ''} onChange={(e) => setSelection(Number(e.target.value))} className="flex-1 bg-background border rounded-md p-2 text-sm">{(projects.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><Button onClick={download} disabled={!project || budget.isLoading}>Descargar CSV</Button><Button variant="outline" onClick={downloadPdf} disabled={!projectId || pdf.isPending}>{pdf.isPending ? 'Generando PDF…' : 'Descargar PDF'}</Button></div>
    {budget.error && <p className="text-sm text-red-500">{budget.error.message}</p>}<div className="grid sm:grid-cols-3 gap-3"><div className="border rounded-lg p-4"><p className="text-xs text-muted-foreground">Proyecto</p><p className="font-semibold">{project?.name ?? '—'}</p></div><div className="border rounded-lg p-4"><p className="text-xs text-muted-foreground">Partidas</p><p className="font-semibold">{budget.data?.length ?? 0}</p></div><div className="border rounded-lg p-4"><p className="text-xs text-muted-foreground">Total</p><p className="font-semibold">$ {total.toLocaleString('es-CL')}</p></div></div>
    <p className="text-xs text-muted-foreground">Las exportaciones se generan bajo demanda desde el presupuesto persistido. La programación automática requiere una cola persistente.</p></div>;
}
