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
  const create = trpc.documents.create.useMutation(); const remove = trpc.documents.delete.useMutation(); const utils = trpc.useUtils();
  const [name, setName] = useState(''); const [content, setContent] = useState('');
  const refresh = () => utils.documents.list.invalidate(projectId ? { projectId } : undefined);
  const submit = async (event: React.FormEvent) => { event.preventDefault(); try { await create.mutateAsync({ projectId: projectId ?? undefined, name, content }); await refresh(); setName(''); setContent(''); toast.success('Documento incorporado a la memoria de la organización'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible guardar'); } };
  return <div className="space-y-5"><div><h1 className="text-xl font-semibold">Memoria documental</h1><p className="text-xs text-muted-foreground">Documentos persistidos y aislados por organización. La búsqueda vectorial aún no se presenta como disponible.</p></div>
    <select value={projectId ?? ''} onChange={(e) => setProjectId(e.target.value ? Number(e.target.value) : null)} className="bg-background border rounded-md p-2 text-sm"><option value="">Toda la organización</option>{(projects.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
    <form onSubmit={submit} className="space-y-3 border rounded-lg p-4"><Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre del documento" /><Textarea required value={content} onChange={(e) => setContent(e.target.value)} rows={8} placeholder="Contenido textual autorizado" /><Button disabled={create.isPending}>{create.isPending ? 'Guardando…' : 'Incorporar documento'}</Button></form>
    {documents.error && <p className="text-sm text-red-500">{documents.error.message}</p>}<div className="space-y-3">{(documents.data ?? []).map((document) => <article key={document.id} className="border rounded-lg p-4"><div className="flex justify-between gap-4"><div><h2 className="font-semibold">{document.name}</h2><p className="text-xs text-muted-foreground">{new Date(document.createdAt).toLocaleString('es-CL')}</p></div><Button variant="destructive" size="sm" onClick={async () => { await remove.mutateAsync({ id: document.id }); await refresh(); }}>Eliminar</Button></div><p className="text-sm mt-3 whitespace-pre-wrap line-clamp-6">{document.content}</p></article>)}</div>
    {!documents.isLoading && !documents.data?.length && <p className="text-sm text-muted-foreground">No hay documentos almacenados.</p>}</div>;
}
