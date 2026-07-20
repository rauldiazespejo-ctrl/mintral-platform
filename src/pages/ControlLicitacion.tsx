import { useState } from 'react';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

type Area = 'tecnica' | 'hseq' | 'comercial' | 'contractual' | 'administrativa' | 'entrega';
type RfiStatus = 'no_requerida' | 'borrador' | 'enviada' | 'respondida' | 'cerrada';

export default function ControlLicitacion() {
  const projects = trpc.projects.list.useQuery();
  const [selected, setSelected] = useState<number | null>(null);
  const projectId = selected ?? projects.data?.[0]?.id ?? null;
  const dashboard = trpc.tender.dashboard.useQuery({ projectId: projectId ?? 0 }, { enabled: Boolean(projectId) });
  const documents = trpc.documents.list.useQuery(projectId ? { projectId } : undefined, { enabled: Boolean(projectId) });
  const setDecision = trpc.tender.setDecision.useMutation();
  const create = trpc.tender.createRequirement.useMutation();
  const update = trpc.tender.updateRequirement.useMutation();
  const review = trpc.tender.reviewRequirement.useMutation();
  const remove = trpc.tender.deleteRequirement.useMutation();
  const gate = trpc.tender.reviewGate.useMutation();
  const packageMutation = trpc.tender.package.useMutation();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [code, setCode] = useState(''); const [area, setArea] = useState<Area>('tecnica'); const [requirement, setRequirement] = useState('');
  const [mandatory, setMandatory] = useState(true); const [evidence, setEvidence] = useState(''); const [responsible, setResponsible] = useState('');
  const [sourceDocumentId, setSourceDocumentId] = useState(''); const [sourcePage, setSourcePage] = useState(''); const [dueDate, setDueDate] = useState('');
  const [rfiQuestion, setRfiQuestion] = useState(''); const [rfiStatus, setRfiStatus] = useState<RfiStatus>('no_requerida'); const [rfiResponse, setRfiResponse] = useState('');
  const refresh = () => dashboard.refetch();
  const reset = () => { setEditingId(null); setCode(''); setArea('tecnica'); setRequirement(''); setMandatory(true); setEvidence(''); setResponsible(''); setSourceDocumentId(''); setSourcePage(''); setDueDate(''); setRfiQuestion(''); setRfiStatus('no_requerida'); setRfiResponse(''); };
  const payload = () => ({ projectId: projectId!, code, area, requirement, mandatory, evidence: evidence || null, responsible: responsible || null, sourceDocumentId: sourceDocumentId ? Number(sourceDocumentId) : null, sourcePage: sourcePage ? Number(sourcePage) : null, dueDate: dueDate || null, rfiQuestion: rfiQuestion || null, rfiStatus, rfiResponse: rfiResponse || null });
  const gates = Object.fromEntries((dashboard.data?.gates ?? []).map(item => [item.gate, item]));
  const downloadPackage = async () => { if (!projectId) return; try { const file = await packageMutation.mutateAsync({ projectId }); const url = URL.createObjectURL(new Blob([file.content], { type: file.mimeType })); const link = document.createElement('a'); link.href = url; link.download = file.fileName; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url); toast.success('Expediente controlado generado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible generar'); } };

  return <div className="space-y-5">
    <div><h1 className="text-xl font-semibold">Control de licitación</h1><p className="text-xs text-muted-foreground">GO/NO-GO, matriz de cumplimiento, RFI y puertas obligatorias G1–G3.</p></div>
    <select value={projectId ?? ''} onChange={event => { setSelected(Number(event.target.value)); reset(); }} className="w-full rounded-md border bg-background p-2 text-sm">{(projects.data ?? []).map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select>
    {!projectId && <p className="text-sm text-muted-foreground">Cree o seleccione un proyecto real para iniciar el control.</p>}
    {projectId && <>
      <section className="grid gap-3 md:grid-cols-4">
        <div className="surface p-4"><p className="text-xs text-muted-foreground">Decisión</p><strong className="uppercase">{dashboard.data?.control?.decision ?? 'pendiente'}</strong></div>
        {(['G1', 'G2', 'G3'] as const).map(name => <div key={name} className="surface p-4"><p className="text-xs text-muted-foreground">Puerta {name}</p><strong className="uppercase">{gates[name]?.status ?? 'pendiente_revision'}</strong></div>)}
      </section>
      <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={async () => { const justification = window.prompt('Fundamento verificable para GO (mínimo 10 caracteres)'); if (!justification) return; try { await setDecision.mutateAsync({ projectId, decision: 'go', justification }); await refresh(); toast.success('Decisión GO registrada'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible registrar'); } }}>Registrar GO</Button><Button variant="outline" onClick={async () => { const justification = window.prompt('Fundamento verificable para NO-GO'); if (!justification) return; try { await setDecision.mutateAsync({ projectId, decision: 'no_go', justification }); await refresh(); toast.success('Decisión NO-GO registrada'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible registrar'); } }}>Registrar NO-GO</Button>{(['G1', 'G2', 'G3'] as const).map(name => <Button key={name} disabled={gate.isPending} onClick={async () => { const notes = window.prompt(`Evidencia de aprobación ${name} (mínimo 5 caracteres)`); if (!notes) return; try { await gate.mutateAsync({ projectId, gate: name, status: 'aprobado', notes }); await refresh(); toast.success(`${name} aprobada`); } catch (error) { toast.error(error instanceof Error ? error.message : `${name} bloqueada`); } }}>Aprobar {name}</Button>)}<Button variant="outline" disabled={packageMutation.isPending || gates.G3?.status !== 'aprobado'} onClick={downloadPackage}>Generar expediente</Button></div>

      <form className="grid gap-3 rounded-lg border p-4 md:grid-cols-4" onSubmit={async event => { event.preventDefault(); try { if (editingId) await update.mutateAsync({ id: editingId, ...payload() }); else await create.mutateAsync(payload()); await refresh(); reset(); toast.success(editingId ? 'Requisito actualizado; vuelve a revisión' : 'Requisito incorporado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible guardar'); } }}>
        <Input required value={code} onChange={event => setCode(event.target.value)} placeholder="Código / cláusula" />
        <select value={area} onChange={event => setArea(event.target.value as Area)} className="rounded-md border bg-background p-2 text-sm">{(['tecnica', 'hseq', 'comercial', 'contractual', 'administrativa', 'entrega'] as Area[]).map(value => <option key={value}>{value}</option>)}</select>
        <Input value={responsible} onChange={event => setResponsible(event.target.value)} placeholder="Responsable" />
        <Input type="date" value={dueDate} onChange={event => setDueDate(event.target.value)} />
        <Textarea required className="md:col-span-2" value={requirement} onChange={event => setRequirement(event.target.value)} placeholder="Requisito verificable" />
        <Textarea className="md:col-span-2" value={evidence} onChange={event => setEvidence(event.target.value)} placeholder="Evidencia / entregable" />
        <select value={sourceDocumentId} onChange={event => setSourceDocumentId(event.target.value)} className="rounded-md border bg-background p-2 text-sm"><option value="">Documento fuente</option>{(documents.data ?? []).map(document => <option key={document.id} value={document.id}>{document.name}</option>)}</select>
        <Input type="number" min="1" value={sourcePage} onChange={event => setSourcePage(event.target.value)} placeholder="Página fuente" />
        <select value={rfiStatus} onChange={event => setRfiStatus(event.target.value as RfiStatus)} className="rounded-md border bg-background p-2 text-sm">{(['no_requerida', 'borrador', 'enviada', 'respondida', 'cerrada'] as RfiStatus[]).map(value => <option key={value}>{value}</option>)}</select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={mandatory} onChange={event => setMandatory(event.target.checked)} /> Obligatorio</label>
        <Textarea className="md:col-span-2" value={rfiQuestion} onChange={event => setRfiQuestion(event.target.value)} placeholder="Consulta / RFI si existe ambigüedad" />
        <Textarea className="md:col-span-2" value={rfiResponse} onChange={event => setRfiResponse(event.target.value)} placeholder="Respuesta oficial RFI" />
        <div className="md:col-span-4 flex gap-2"><Button disabled={create.isPending || update.isPending}>{editingId ? 'Actualizar requisito' : 'Agregar requisito'}</Button>{editingId && <Button type="button" variant="outline" onClick={reset}>Cancelar</Button>}</div>
      </form>

      <div className="overflow-x-auto rounded-lg border"><table className="w-full text-xs"><thead><tr><th className="p-2 text-left">Código / área</th><th className="text-left">Requisito y evidencia</th><th>RFI</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{(dashboard.data?.requirements ?? []).map(item => <tr key={item.id} className="border-t"><td className="p-2"><strong>{item.code}</strong><br />{item.area}{item.mandatory ? ' · obligatorio' : ''}</td><td className="max-w-xl p-2"><p>{item.requirement}</p><small className="text-muted-foreground">{item.evidence ?? 'Evidencia pendiente'} · {item.responsible ?? 'Sin responsable'} · pág. {item.sourcePage ?? '—'}</small></td><td className="p-2 text-center uppercase">{item.rfiStatus}</td><td className="p-2 text-center uppercase">{item.status}</td><td className="p-2"><div className="flex flex-wrap gap-1"><Button size="sm" variant="outline" onClick={() => { setEditingId(item.id); setCode(item.code); setArea(item.area as Area); setRequirement(item.requirement); setMandatory(item.mandatory); setEvidence(item.evidence ?? ''); setResponsible(item.responsible ?? ''); setSourceDocumentId(item.sourceDocumentId ? String(item.sourceDocumentId) : ''); setSourcePage(item.sourcePage ? String(item.sourcePage) : ''); setDueDate(item.dueDate ? new Date(item.dueDate).toISOString().slice(0, 10) : ''); setRfiQuestion(item.rfiQuestion ?? ''); setRfiStatus(item.rfiStatus as RfiStatus); setRfiResponse(item.rfiResponse ?? ''); }}>Editar</Button>{item.status !== 'aprobado' && <Button size="sm" onClick={async () => { try { await review.mutateAsync({ projectId, id: item.id, status: 'aprobado' }); await refresh(); toast.success('Requisito aprobado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible aprobar'); } }}>Aprobar</Button>}<Button size="sm" variant="destructive" onClick={async () => { if (!window.confirm('¿Eliminar este requisito?')) return; try { await remove.mutateAsync({ projectId, id: item.id }); await refresh(); toast.success('Requisito eliminado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible eliminar'); } }}>Eliminar</Button></div></td></tr>)}</tbody></table></div>
      {!dashboard.isLoading && !dashboard.data?.requirements.length && <p className="text-sm text-muted-foreground">La matriz de cumplimiento aún no contiene requisitos.</p>}
    </>}
  </div>;
}
