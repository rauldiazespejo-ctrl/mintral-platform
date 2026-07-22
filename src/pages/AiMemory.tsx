import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Classification = "publico" | "interno" | "confidencial" | "desconocido";

export default function AiMemory() {
  const projects = trpc.projects.list.useQuery();
  const [projectId, setProjectId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim());
  const documents = trpc.documents.list.useQuery({
    ...(projectId ? { projectId } : {}),
    ...(deferredQuery ? { query: deferredQuery } : {}),
  });
  const create = trpc.documents.create.useMutation();
  const upload = trpc.documents.upload.useMutation();
  const update = trpc.documents.update.useMutation();
  const remove = trpc.documents.delete.useMutation();
  const approve = trpc.documents.approve.useMutation();
  const reject = trpc.documents.reject.useMutation();
  const reviewFact = trpc.documents.reviewFact.useMutation();
  const resolveIssue = trpc.documents.resolveIssue.useMutation();
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [classification, setClassification] = useState<Classification>("desconocido");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const review = trpc.documents.review.useQuery({ id: reviewingId ?? 0 }, { enabled: Boolean(reviewingId) });

  const refresh = () => utils.documents.list.invalidate();
  const reset = () => {
    setName("");
    setContent("");
    setClassification("desconocido");
    setEditingId(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      if (editingId) await update.mutateAsync({ id: editingId, projectId, name, content, classification });
      else await create.mutateAsync({ projectId: projectId ?? undefined, name, content, classification, externalProcessingAllowed: false });
      await refresh();
      reset();
      toast.success(editingId ? "Documento actualizado; requiere nueva validación" : "Documento incorporado como borrador de validación");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No fue posible guardar");
    }
  };

  const uploadBinary = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) throw new Error("El archivo supera el límite de 5 MB");
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 32_768) binary += String.fromCharCode(...bytes.subarray(offset, offset + 32_768));
    await upload.mutateAsync({
      projectId: projectId ?? undefined,
      fileName: file.name,
      mimeType: file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
      base64: btoa(binary),
      classification,
      externalProcessingAllowed: false,
    });
    await refresh();
    toast.success("Documento extraído localmente con checksum y trazabilidad por página");
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Memoria documental verificable</h1>
        <p className="text-xs text-muted-foreground">Extracción local, clasificación de seguridad, checksum SHA-256, evidencia por página y aprobación humana.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <select value={projectId ?? ""} onChange={event => setProjectId(event.target.value ? Number(event.target.value) : null)} className="bg-background border rounded-md p-2 text-sm">
          <option value="">Toda la organización</option>
          {(projects.data ?? []).map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
        <Input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar en documentos autorizados" aria-label="Buscar documentos" />
      </div>

      <form onSubmit={submit} className="space-y-3 border rounded-lg p-4">
        <label className="block space-y-1 text-sm">
          <span>Clasificación documental</span>
          <select value={classification} onChange={event => setClassification(event.target.value as Classification)} className="w-full rounded-md border bg-background p-2">
            <option value="desconocido">Desconocido</option><option value="publico">Público</option><option value="interno">Interno</option><option value="confidencial">Confidencial</option>
          </select>
        </label>
        <p className="text-xs text-muted-foreground">Los documentos internos y confidenciales permanecen dentro de Mintral y no se envían al proveedor IA.</p>
        <Input required value={name} onChange={event => setName(event.target.value)} placeholder="Nombre del documento" />
        <input
          type="file"
          accept=".txt,.md,.csv,.pdf,.docx,text/plain,text/markdown,text/csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="block w-full text-sm"
          disabled={upload.isPending}
          onChange={async event => {
            const input = event.currentTarget;
            const file = input.files?.[0];
            if (!file) return;
            try {
              if (file.name.toLowerCase().endsWith(".pdf") || file.name.toLowerCase().endsWith(".docx")) await uploadBinary(file);
              else {
                const text = await file.text();
                if (text.length > 200_000) throw new Error("El archivo supera el límite de 200.000 caracteres");
                setName(file.name);
                setContent(text);
              }
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "No fue posible procesar el archivo");
            } finally { input.value = ""; }
          }}
        />
        {upload.isPending && <p className="text-xs text-muted-foreground">Extrayendo localmente y validando procedencia…</p>}
        <Textarea required value={content} onChange={event => setContent(event.target.value)} rows={8} placeholder="Contenido textual autorizado" />
        <div className="flex gap-2">
          <Button disabled={create.isPending || update.isPending || upload.isPending}>{create.isPending || update.isPending ? "Guardando…" : editingId ? "Actualizar documento" : "Incorporar documento"}</Button>
          {editingId && <Button type="button" variant="outline" onClick={reset}>Cancelar</Button>}
        </div>
      </form>

      {documents.error && <p className="text-sm text-red-500">{documents.error.message}</p>}
      <div className="space-y-3">
        {(documents.data ?? []).map(document => (
          <article key={document.id} className="border rounded-lg p-4">
            <div className="flex flex-col justify-between gap-4 sm:flex-row">
              <div>
                <h2 className="font-semibold">{document.name}</h2>
                <p className="text-xs text-muted-foreground">
                  {new Date(document.createdAt).toLocaleString("es-CL")} · {document.sourceType === "application/pdf" ? `PDF${document.pageCount ? ` · ${document.pageCount} pág.` : ""}` : document.sourceType.includes("wordprocessingml") ? "DOCX" : "Texto"} · {(document.sourceSize / 1024).toLocaleString("es-CL", { maximumFractionDigits: 1 })} KB
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">{document.classification} · {document.status} · {document.checksumSha256 ? `SHA ${document.checksumSha256.slice(0, 12)}…` : 'checksum pendiente (registro heredado)'}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => { setEditingId(document.id); setName(document.name); setContent(document.content); setProjectId(document.projectId); setClassification(document.classification); }}>Editar</Button>
                <Button variant="outline" size="sm" onClick={() => setReviewingId(document.id)}>Trazabilidad</Button>
                <Button variant="destructive" size="sm" disabled={remove.isPending} onClick={async () => {
                  if (!window.confirm(`¿Eliminar "${document.name}" y toda su evidencia?`)) return;
                  try { await remove.mutateAsync({ id: document.id }); if (editingId === document.id) reset(); if (reviewingId === document.id) setReviewingId(null); await refresh(); toast.success("Documento eliminado"); }
                  catch (error) { toast.error(error instanceof Error ? error.message : "No fue posible eliminar"); }
                }}>Eliminar</Button>
              </div>
            </div>
            <p className="text-sm mt-3 whitespace-pre-wrap line-clamp-4">{document.content}</p>
          </article>
        ))}
      </div>
      {!documents.isLoading && !documents.data?.length && <p className="text-sm text-muted-foreground">No hay documentos reales almacenados.</p>}

      {reviewingId && <section className="space-y-4 rounded-lg border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-semibold">Revisión y procedencia</h2><p className="text-xs text-muted-foreground">Los hechos no alimentan el proyecto hasta ser aprobados.</p></div>
          <Button variant="outline" size="sm" onClick={() => setReviewingId(null)}>Cerrar</Button>
        </div>
        {review.isLoading && <p className="text-sm text-muted-foreground">Cargando evidencia…</p>}
        {review.error && <p className="text-sm text-red-500">{review.error.message}</p>}
        {review.data && <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="surface p-3"><p className="text-xs text-muted-foreground">Hechos extraídos</p><strong className="font-mono text-xl">{review.data.facts.length}</strong></div>
            <div className="surface p-3"><p className="text-xs text-muted-foreground">Observaciones</p><strong className="font-mono text-xl">{review.data.issues.length}</strong></div>
            <div className="surface p-3"><p className="text-xs text-muted-foreground">Estado</p><strong className="text-sm uppercase">{review.data.document.status}</strong></div>
          </div>
          <div className="max-h-80 overflow-auto rounded-lg border">
            <table className="w-full text-xs"><thead><tr><th className="p-2 text-left">Entidad / campo</th><th>Página</th><th className="text-left">Valor</th><th>Estado</th><th>Acción</th></tr></thead><tbody>
              {review.data.facts.map(fact => <tr key={fact.id}><td className="p-2">{fact.entityType} · {fact.fieldName}</td><td className="text-center">{fact.sourcePage}</td><td className="max-w-md p-2"><span className="line-clamp-2">{JSON.stringify(fact.valueJson)}</span><small className="text-muted-foreground">Confianza {Math.round(Number(fact.confidence) * 100)}%</small></td><td className="text-center uppercase">{fact.validationStatus}</td><td className="p-2"><div className="flex flex-wrap gap-1">{fact.validationStatus !== 'aprobado' && <Button size="sm" disabled={reviewFact.isPending} onClick={async () => { try { await reviewFact.mutateAsync({ documentId: reviewingId, factId: fact.id, status: 'aprobado' }); await review.refetch(); toast.success('Hecho aprobado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible revisar'); } }}>Aprobar</Button>}<Button size="sm" variant="outline" disabled={reviewFact.isPending} onClick={async () => { const edited = window.prompt('Edite el valor como JSON', JSON.stringify(fact.valueJson)); if (!edited) return; try { const valueJson = JSON.parse(edited); await reviewFact.mutateAsync({ documentId: reviewingId, factId: fact.id, status: 'aprobado', valueJson }); await review.refetch(); toast.success('Hecho corregido y aprobado con trazabilidad'); } catch (error) { toast.error(error instanceof Error ? error.message : 'JSON inválido o revisión rechazada'); } }}>Editar</Button>{fact.validationStatus !== 'rechazado' && <Button size="sm" variant="outline" disabled={reviewFact.isPending} onClick={async () => { try { await reviewFact.mutateAsync({ documentId: reviewingId, factId: fact.id, status: 'rechazado' }); await review.refetch(); toast.success('Hecho rechazado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible revisar'); } }}>Rechazar</Button>}</div></td></tr>)}
            </tbody></table>
            {!review.data.facts.length && <p className="p-4 text-sm text-muted-foreground">No se detectaron hechos estructurados.</p>}
          </div>
          {!!review.data.issues.length && <div className="space-y-2">{review.data.issues.map(issue => <div key={issue.id} className={`rounded-md border p-3 text-sm ${issue.severity === 'critica' && issue.status === 'abierta' ? 'border-red-500/40 bg-red-500/5' : 'border-amber-500/25 bg-amber-500/5'}`}><div className="flex flex-wrap items-center justify-between gap-2"><strong>{issue.severity.toUpperCase()} · {issue.category}{issue.sourcePage ? ` · pág. ${issue.sourcePage}` : ""}</strong><span className="text-xs uppercase">{issue.status}</span></div><p className="mt-1 text-muted-foreground">{issue.description}</p>{issue.resolution && <p className="mt-1"><strong>Resolución:</strong> {issue.resolution}</p>}{issue.status === 'abierta' && <Button className="mt-2" size="sm" variant="outline" disabled={resolveIssue.isPending} onClick={async () => { const resolution = window.prompt('Indique la resolución verificable (mínimo 5 caracteres)'); if (!resolution) return; try { await resolveIssue.mutateAsync({ documentId: reviewingId, issueId: issue.id, resolution }); await review.refetch(); toast.success('Observación resuelta'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible resolver'); } }}>Resolver observación</Button>}</div>)}</div>}
          {review.data.document.status !== "aprobado" && <div className="flex flex-wrap gap-2">
            <Button disabled={approve.isPending} onClick={async () => { try { await approve.mutateAsync({ id: reviewingId, createProject: true }); await Promise.all([review.refetch(), refresh(), utils.projects.list.invalidate()]); toast.success("Documento aprobado y proyecto real creado o vinculado"); } catch (error) { toast.error(error instanceof Error ? error.message : "No fue posible aprobar"); } }}>Aprobar y crear proyecto</Button>
            <Button variant="outline" disabled={approve.isPending} onClick={async () => { try { await approve.mutateAsync({ id: reviewingId, createProject: false }); await Promise.all([review.refetch(), refresh()]); toast.success("Evidencia aprobada"); } catch (error) { toast.error(error instanceof Error ? error.message : "No fue posible aprobar"); } }}>Aprobar evidencia</Button>
            <Button variant="destructive" disabled={reject.isPending} onClick={async () => { const reason = window.prompt("Motivo del rechazo (mínimo 5 caracteres)"); if (!reason) return; try { await reject.mutateAsync({ id: reviewingId, reason }); await Promise.all([review.refetch(), refresh()]); toast.success("Documento rechazado"); } catch (error) { toast.error(error instanceof Error ? error.message : "No fue posible rechazar"); } }}>Rechazar</Button>
          </div>}
        </>}
      </section>}
    </div>
  );
}
