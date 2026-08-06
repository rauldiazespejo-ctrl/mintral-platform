import { useRef, useState } from "react";
import { toast } from "sonner";
import { FileUp, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";

type Classification = "interno" | "confidencial" | "desconocido";

export function StepUpload({
  projectId,
  onDocumentReady,
}: {
  projectId: number;
  onDocumentReady: (id: number) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [classification, setClassification] = useState<Classification>("interno");
  const fileInput = useRef<HTMLInputElement>(null);
  const upload = trpc.documents.upload.useMutation();

  const submit = async () => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Máximo 5 MB");
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i += 32768)
        binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
      const doc = await upload.mutateAsync({
        projectId,
        fileName: file.name,
        mimeType: file.type || "application/pdf",
        base64: btoa(binary),
        classification,
        externalProcessingAllowed: false,
      });
      onDocumentReady(doc.id);
      toast.success(`"${file.name}" cargada. Continúe al análisis.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al cargar");
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold flex items-center gap-2">
        <FileUp className="size-5 text-[#c8753d]" />
        Paso 1: Cargar bases técnicas
      </h2>
      <p className="text-xs text-muted-foreground">
        PDF, DOCX o texto. Extracción local con checksum SHA-256. Máximo 5 MB.
      </p>

      <div className="flex gap-3">
        <select
          value={classification}
          onChange={e => setClassification(e.target.value as Classification)}
          className="rounded-md border bg-background p-2 text-sm"
        >
          <option value="interno">Interno</option>
          <option value="confidencial">Confidencial</option>
          <option value="desconocido">Desconocido</option>
        </select>
      </div>

      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        className="flex min-h-48 w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#46565d] bg-[#090d0f] p-8 transition hover:border-[#c8753d]"
      >
        <FileUp className={`mb-3 size-10 ${file ? "text-[#c8753d]" : "text-[#748188]"}`} />
        <span className="font-medium">{file?.name ?? "Click para seleccionar archivo"}</span>
        {file && (
          <span className="mt-1 font-mono text-xs text-muted-foreground">
            {(file.size / 1024 / 1024).toFixed(2)} MB
          </span>
        )}
        <input
          ref={fileInput}
          type="file"
          className="hidden"
          accept=".pdf,.docx,.txt,.md"
          onChange={e => setFile(e.target.files?.[0] ?? null)}
        />
      </button>

      <div className="flex items-center gap-2 rounded-lg border border-emerald-900/50 bg-emerald-950/20 p-3 text-xs text-emerald-200">
        <ShieldCheck className="size-4 shrink-0" />
        Extracción local. El documento no se envía a proveedores externos.
      </div>

      <Button onClick={submit} disabled={!file || upload.isPending} className="w-full">
        {upload.isPending ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Extrayendo…
          </>
        ) : (
          "Extraer y continuar al análisis"
        )}
      </Button>
    </div>
  );
}
