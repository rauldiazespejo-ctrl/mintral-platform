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
  const schedule = trpc.reports.schedule.useMutation();
  const jobFile = trpc.reports.jobFile.useMutation();
  const jobs = trpc.reports.jobs.useQuery(projectId ? { projectId } : undefined, { enabled: Boolean(projectId), refetchInterval: 30_000 });
  const [runAt, setRunAt] = useState('');
  const project = projects.data?.find((item) => item.id === projectId);
  const items = budget.data ?? [];
  const reportableItems = items.filter((item) => item.validationStatus === 'aprobado' && item.unit && item.quantity !== null && item.unitPrice !== null && item.totalPrice !== null && item.currency && item.source);
  const currencies = new Set(reportableItems.map((item) => item.currency));
  const canExport = items.length > 0 && reportableItems.length === items.length && currencies.size === 1;
  const download = () => {
    if (!project || !canExport) { toast.error('Reporte bloqueado: apruebe y complete todas las partidas con una sola moneda y fuente'); return; }
    const rows = [['Proyecto', project.name], ['Cliente', project.client ?? 'No informado'], [], ['Descripción', 'Unidad', 'Cantidad', 'Precio unitario', 'Moneda', 'Total', 'Fuente', 'Estado'], ...reportableItems.map((item) => [item.description, item.unit, item.quantity, item.unitPrice, item.currency, item.totalPrice, item.source, item.validationStatus])];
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
  const saveFile = (file: { base64: string; mimeType: string; fileName: string }) => { const bytes = Uint8Array.from(atob(file.base64), character => character.charCodeAt(0)); const url = URL.createObjectURL(new Blob([bytes], { type: file.mimeType })); const link = document.createElement('a'); link.href = url; link.download = file.fileName; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url); };
  const total = canExport ? reportableItems.reduce((sum, item) => sum + Number(item.totalPrice), 0) : null;
  const currency = canExport ? reportableItems[0]?.currency : null;
  return <div className="space-y-5"><div><h1 className="text-xl font-semibold">Reportes</h1><p className="text-xs text-muted-foreground">Reporte generado desde datos persistidos, sin historial simulado.</p></div>
    <div className="flex flex-wrap gap-3"><select value={projectId ?? ''} onChange={(e) => setSelection(Number(e.target.value))} className="flex-1 bg-background border rounded-md p-2 text-sm">{(projects.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><Button onClick={download} disabled={!project || budget.isLoading || !canExport}>Descargar CSV</Button><Button variant="outline" onClick={downloadPdf} disabled={!projectId || pdf.isPending || !canExport}>{pdf.isPending ? 'Generando PDF…' : 'Descargar PDF'}</Button></div>
    {budget.error && <p className="text-sm text-red-500">{budget.error.message}</p>}{!budget.isLoading && items.length > 0 && !canExport && <p role="alert" className="text-sm text-amber-600">Exportación bloqueada: todas las partidas deben estar completas, aprobadas, respaldadas y usar una sola moneda.</p>}<div className="grid sm:grid-cols-3 gap-3"><div className="border rounded-lg p-4"><p className="text-xs text-muted-foreground">Proyecto</p><p className="font-semibold">{project?.name ?? '—'}</p></div><div className="border rounded-lg p-4"><p className="text-xs text-muted-foreground">Partidas</p><p className="font-semibold">{items.length}</p></div><div className="border rounded-lg p-4"><p className="text-xs text-muted-foreground">Total aprobado</p><p className="font-semibold">{total === null ? 'No disponible' : `${currency} ${total.toLocaleString('es-CL')}`}</p></div></div>
    <section className="space-y-3 rounded-lg border p-4"><div><h2 className="font-semibold">Cola persistente de reportes</h2><p className="text-xs text-muted-foreground">Los trabajos sobreviven reinicios y sólo generan archivos desde partidas aprobadas.</p></div><div className="flex flex-wrap gap-2"><input type="datetime-local" value={runAt} onChange={event => setRunAt(event.target.value)} className="rounded-md border bg-background px-3 text-sm" /><Button disabled={!canExport || !runAt || schedule.isPending} onClick={async () => { if (!projectId || !runAt) return; try { await schedule.mutateAsync({ projectId, runAt: new Date(runAt).toISOString() }); await jobs.refetch(); setRunAt(''); toast.success('Reporte programado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible programar'); } }}>Programar PDF</Button></div><div className="space-y-2">{(jobs.data ?? []).map(job => <div key={job.id} className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-xs"><span>{new Date(job.runAt).toLocaleString('es-CL')} · <strong className="uppercase">{job.status}</strong>{job.errorMessage ? ` · ${job.errorMessage}` : ''}</span>{job.status === 'completed' && <Button size="sm" variant="outline" disabled={jobFile.isPending} onClick={async () => { try { saveFile(await jobFile.mutateAsync({ id: job.id })); } catch (error) { toast.error(error instanceof Error ? error.message : 'Archivo no disponible'); } }}>Descargar</Button>}</div>)}</div></section>
  </div>;
}
