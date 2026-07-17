import { useState } from 'react';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export default function AiMemory() {
  const projects = trpc.projects.list.useQuery();
  const [projectId, setProjectId] = useState<number | null>(null);
  const documents = trpc.documents.list.useQuery(projectId ? { projectId } : undefined);
  const create = trpc.documents.create.useMutation(); const update = trpc.documents.update.useMutation(); const remove = trpc.documents.delete.useMutation(); const utils = trpc.useUtils();
  const [name, setName] = useState(''); const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const refresh = () => utils.documents.list.invalidate(projectId ? { projectId } : undefined);
  const reset = () => { setName(''); setContent(''); setEditingId(null); };
  const submit = async (event: React.FormEvent) => { event.preventDefault(); try { if (editingId) await update.mutateAsync({ id: editingId, projectId, name, content }); else await create.mutateAsync({ projectId: projectId ?? undefined, name, content }); await refresh(); reset(); toast.success(editingId ? 'Documento actualizado' : 'Documento incorporado a la memoria de la organización'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible guardar'); } };
  return <div className="space-y-5"><div><h1 className="text-xl font-semibold">Memoria documental</h1><p className="text-xs text-muted-foreground">Documentos persistidos y aislados por organización. La búsqueda vectorial aún no se presenta como disponible.</p></div>
    <select value={projectId ?? ''} onChange={(e) => setProjectId(e.target.value ? Number(e.target.value) : null)} className="bg-background border rounded-md p-2 text-sm"><option value="">Toda la organización</option>{(projects.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
    <form onSubmit={submit} className="space-y-3 border rounded-lg p-4"><Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre del documento" /><input type="file" accept=".txt,.md,.csv,text/plain,text/markdown,text/csv" className="block w-full text-sm" onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; const text = await file.text(); if (text.length > 200_000) { toast.error('El archivo supera el límite de 200.000 caracteres'); return; } setName(file.name); setContent(text); }} /><Textarea required value={content} onChange={(e) => setContent(e.target.value)} rows={8} placeholder="Contenido textual autorizado" /><div className="flex gap-2"><Button disabled={create.isPending || update.isPending}>{create.isPending || update.isPending ? 'Guardando…' : editingId ? 'Actualizar documento' : 'Incorporar documento'}</Button>{editingId && <Button type="button" variant="outline" onClick={reset}>Cancelar</Button>}</div></form>
    {documents.error && <p className="text-sm text-red-500">{documents.error.message}</p>}<div className="space-y-3">{(documents.data ?? []).map((document) => <article key={document.id} className="border rounded-lg p-4"><div className="flex justify-between gap-4"><div><h2 className="font-semibold">{document.name}</h2><p className="text-xs text-muted-foreground">{new Date(document.createdAt).toLocaleString('es-CL')}</p></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => { setEditingId(document.id); setName(document.name); setContent(document.content); setProjectId(document.projectId); }}>Editar</Button><Button variant="destructive" size="sm" disabled={remove.isPending} onClick={async () => { if (!window.confirm(`¿Eliminar "${document.name}"?`)) return; try { await remove.mutateAsync({ id: document.id }); if (editingId === document.id) reset(); await refresh(); toast.success('Documento eliminado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible eliminar'); } }}>Eliminar</Button></div></div><p className="text-sm mt-3 whitespace-pre-wrap line-clamp-6">{document.content}</p></article>)}</div>
    {!documents.isLoading && !documents.data?.length && <p className="text-sm text-muted-foreground">No hay documentos almacenados.</p>}</div>;
}
