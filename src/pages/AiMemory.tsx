import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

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
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const refresh = () => utils.documents.list.invalidate();
  const reset = () => {
    setName("");
    setContent("");
    setEditingId(null);
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      if (editingId)
        await update.mutateAsync({ id: editingId, projectId, name, content });
      else
        await create.mutateAsync({
          projectId: projectId ?? undefined,
          name,
          content,
        });
      await refresh();
      reset();
      toast.success(
        editingId
          ? "Documento actualizado"
          : "Documento incorporado a la memoria de la organización"
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No fue posible guardar"
      );
    }
  };
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Memoria documental</h1>
        <p className="text-xs text-muted-foreground">
          Documentos persistidos y aislados por organización, con búsqueda
          textual sobre nombres y contenido extraído.
        </p>
      </div>
      <select
        value={projectId ?? ""}
        onChange={e =>
          setProjectId(e.target.value ? Number(e.target.value) : null)
        }
        className="bg-background border rounded-md p-2 text-sm"
      >
        <option value="">Toda la organización</option>
        {(projects.data ?? []).map(p => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <Input
        value={query}
        onChange={event => setQuery(event.target.value)}
        placeholder="Buscar en la memoria documental"
        aria-label="Buscar documentos"
      />
      <form onSubmit={submit} className="space-y-3 border rounded-lg p-4">
        <Input
          required
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Nombre del documento"
        />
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
              if (
                file.name.toLowerCase().endsWith(".pdf") ||
                file.name.toLowerCase().endsWith(".docx")
              ) {
                if (file.size > 5 * 1024 * 1024)
                  throw new Error("El archivo supera el límite de 5 MB");
                const bytes = new Uint8Array(await file.arrayBuffer());
                let binary = "";
                for (let offset = 0; offset < bytes.length; offset += 32_768)
                  binary += String.fromCharCode(
                    ...bytes.subarray(offset, offset + 32_768)
                  );
                await upload.mutateAsync({
                  projectId: projectId ?? undefined,
                  fileName: file.name,
                  mimeType:
                    file.type ||
                    (file.name.toLowerCase().endsWith('.pdf')
                      ? 'application/pdf'
                      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
                  base64: btoa(binary),
                });
                await refresh();
                toast.success("Documento extraído y almacenado");
              } else {
                const text = await file.text();
                if (text.length > 200_000)
                  throw new Error(
                    "El archivo supera el límite de 200.000 caracteres"
                  );
                setName(file.name);
                setContent(text);
              }
            } catch (error) {
              toast.error(
                error instanceof Error
                  ? error.message
                  : "No fue posible procesar el archivo"
              );
            } finally {
              input.value = "";
            }
          }}
        />
        {upload.isPending && (
          <p className="text-xs text-muted-foreground">
            Extrayendo y validando el documento…
          </p>
        )}
        <Textarea
          required
          value={content}
          onChange={e => setContent(e.target.value)}
          rows={8}
          placeholder="Contenido textual autorizado"
        />
        <div className="flex gap-2">
          <Button
            disabled={create.isPending || update.isPending || upload.isPending}
          >
            {create.isPending || update.isPending
              ? "Guardando…"
              : editingId
                ? "Actualizar documento"
                : "Incorporar documento"}
          </Button>
          {editingId && (
            <Button type="button" variant="outline" onClick={reset}>
              Cancelar
            </Button>
          )}
        </div>
      </form>
      {documents.error && (
        <p className="text-sm text-red-500">{documents.error.message}</p>
      )}
      <div className="space-y-3">
        {(documents.data ?? []).map(document => (
          <article key={document.id} className="border rounded-lg p-4">
            <div className="flex justify-between gap-4">
              <div>
                <h2 className="font-semibold">{document.name}</h2>
                <p className="text-xs text-muted-foreground">
                  {new Date(document.createdAt).toLocaleString("es-CL")} ·{" "}
                  {document.sourceType === "application/pdf"
                    ? `PDF${document.pageCount ? ` · ${document.pageCount} pág.` : ""}`
                    : document.sourceType.includes("wordprocessingml")
                      ? "DOCX"
                      : "Texto"}{" "}
                  ·{" "}
                  {(document.sourceSize / 1024).toLocaleString("es-CL", {
                    maximumFractionDigits: 1,
                  })}{" "}
                  KB
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingId(document.id);
                    setName(document.name);
                    setContent(document.content);
                    setProjectId(document.projectId);
                  }}
                >
                  Editar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={remove.isPending}
                  onClick={async () => {
                    if (!window.confirm(`¿Eliminar "${document.name}"?`))
                      return;
                    try {
                      await remove.mutateAsync({ id: document.id });
                      if (editingId === document.id) reset();
                      await refresh();
                      toast.success("Documento eliminado");
                    } catch (error) {
                      toast.error(
                        error instanceof Error
                          ? error.message
                          : "No fue posible eliminar"
                      );
                    }
                  }}
                >
                  Eliminar
                </Button>
              </div>
            </div>
            <p className="text-sm mt-3 whitespace-pre-wrap line-clamp-6">
              {document.content}
            </p>
          </article>
        ))}
      </div>
      {!documents.isLoading && !documents.data?.length && (
        <p className="text-sm text-muted-foreground">
          No hay documentos almacenados.
        </p>
      )}
    </div>
  );
}
