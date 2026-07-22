import { useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, FileCheck2, FileUp, Loader2, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { trpc } from '@/lib/trpc'

type Classification = 'publico' | 'interno' | 'confidencial' | 'desconocido'
const MAX_FILE_SIZE = 5 * 1024 * 1024

async function fileToBase64(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 32_768) binary += String.fromCharCode(...bytes.subarray(offset, offset + 32_768))
  return btoa(binary)
}

function mimeTypeFor(file: File) {
  if (file.type) return file.type
  if (file.name.toLowerCase().endsWith('.pdf')) return 'application/pdf'
  if (file.name.toLowerCase().endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  return 'text/plain'
}

export default function CargarBases() {
  const projects = trpc.projects.list.useQuery()
  const upload = trpc.documents.upload.useMutation()
  const [projectId, setProjectId] = useState<number | null>(null)
  const [classification, setClassification] = useState<Classification>('desconocido')
  const [file, setFile] = useState<File | null>(null)
  const [documentId, setDocumentId] = useState<number | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const review = trpc.documents.review.useQuery({ id: documentId ?? 0 }, { enabled: documentId !== null })

  const submit = async () => {
    if (!file) return
    if (file.size > MAX_FILE_SIZE) return toast.error('El archivo supera el límite de 5 MB')
    try {
      const document = await upload.mutateAsync({
        projectId: projectId ?? undefined,
        fileName: file.name,
        mimeType: mimeTypeFor(file),
        base64: await fileToBase64(file),
        classification,
        externalProcessingAllowed: false,
      })
      setDocumentId(document.id)
      toast.success('Base técnica extraída y registrada con trazabilidad')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No fue posible procesar la base técnica')
    }
  }

  const result = review.data
  const openCritical = result?.issues.filter(issue => issue.severity === 'critica' && issue.status === 'abierta').length ?? 0
  const pendingFacts = result?.facts.filter(fact => fact.validationStatus !== 'aprobado').length ?? 0

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <div className="flex items-center gap-2"><FileUp className="h-5 w-5 text-[#c8753d]" /><h1 className="text-xl font-semibold">Ingresar bases técnicas</h1></div>
        <p className="mt-1 text-xs text-muted-foreground">Extracción local de PDF, DOCX o texto; checksum SHA-256, evidencia por página y revisión segregada antes de crear entregables.</p>
      </div>

      <Card className="overflow-hidden border-[#344147] bg-[#0d1215]">
        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4">
            <label className="block space-y-1.5 text-sm">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">Proyecto existente (opcional)</span>
              <select value={projectId ?? ''} onChange={event => setProjectId(event.target.value ? Number(event.target.value) : null)} className="w-full rounded-md border bg-background p-2.5">
                <option value="">Crear vínculo después de validar</option>
                {(projects.data ?? []).map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
              </select>
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">Clasificación</span>
              <select value={classification} onChange={event => setClassification(event.target.value as Classification)} className="w-full rounded-md border bg-background p-2.5">
                <option value="desconocido">Desconocido — tratamiento restrictivo</option><option value="publico">Público</option><option value="interno">Interno</option><option value="confidencial">Confidencial</option>
              </select>
            </label>
            <div className="flex gap-2 rounded-lg border border-emerald-900/50 bg-emerald-950/20 p-3 text-xs text-emerald-200"><ShieldCheck className="h-4 w-4 shrink-0" />El archivo se extrae localmente. Esta carga no autoriza envío a proveedores externos de IA.</div>
          </div>

          <button type="button" onClick={() => fileInput.current?.click()} className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-[#46565d] bg-[#090d0f] p-8 text-center transition hover:border-[#c8753d]">
            <FileCheck2 className="mb-4 h-11 w-11 text-[#c8753d]" />
            <span className="font-medium">{file?.name ?? 'Seleccionar base técnica'}</span>
            <span className="mt-2 text-xs text-muted-foreground">PDF, DOCX, TXT o MD · máximo 5 MB</span>
            {file && <span className="mt-1 font-mono text-[11px] text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</span>}
            <input ref={fileInput} type="file" className="hidden" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown" onChange={event => { setFile(event.target.files?.[0] ?? null); setDocumentId(null) }} />
          </button>
        </div>
        <div className="flex items-center justify-between border-t border-[#2a353a] px-5 py-4">
          <p className="text-xs text-muted-foreground">No se inventan montos, fechas, rendimientos ni requisitos ausentes.</p>
          <Button onClick={submit} disabled={!file || upload.isPending}>{upload.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Extrayendo</> : 'Extraer y registrar'}</Button>
        </div>
      </Card>

      {documentId && (review.isLoading || review.isFetching) && <Card className="flex items-center gap-3 p-5 text-sm"><Loader2 className="h-4 w-4 animate-spin" />Consultando evidencia persistida…</Card>}
      {result && (
        <Card className="space-y-5 border-[#344147] bg-[#0d1215] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><div className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-emerald-400" /><h2 className="font-semibold">Extracción registrada</h2></div><p className="mt-1 text-xs text-muted-foreground">{result.document.originalFilename ?? result.document.name}</p></div>
            <Badge variant="outline">{result.document.status}</Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Páginas</p><p className="mt-1 text-xl font-semibold">{result.document.pageCount ?? 'N/D'}</p></div>
            <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Hechos extraídos</p><p className="mt-1 text-xl font-semibold">{result.facts.length}</p></div>
            <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Pendientes de revisión</p><p className="mt-1 text-xl font-semibold text-amber-400">{pendingFacts}</p></div>
            <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Brechas críticas</p><p className="mt-1 text-xl font-semibold text-red-400">{openCritical}</p></div>
          </div>
          <div className="break-all rounded-lg border bg-black/20 p-3 font-mono text-[11px] text-muted-foreground">SHA-256: {result.document.checksumSha256 ?? 'No disponible'}</div>
          {(pendingFacts > 0 || openCritical > 0) && <div className="flex gap-2 rounded-lg border border-amber-900/50 bg-amber-950/20 p-3 text-xs text-amber-200"><AlertTriangle className="h-4 w-4 shrink-0" />La información aún no puede alimentar una oferta: otro usuario con rol revisor debe aprobar cada hecho y resolver las brechas críticas.</div>}
          <div className="flex flex-wrap gap-3">
            <Button asChild><Link to="/ai/memory">Abrir revisión documental</Link></Button>
            {result.document.projectId && <Button variant="outline" asChild><Link to="/licitacion">Continuar a control de licitación</Link></Button>}
          </div>
        </Card>
      )}
    </div>
  )
}
