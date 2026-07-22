import { useState } from 'react'
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { trpc } from '@/lib/trpc'

const MAX_SIZE = 10 * 1024 * 1024

async function toBase64(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 32_768) binary += String.fromCharCode(...bytes.subarray(offset, offset + 32_768))
  return btoa(binary)
}

export function ItemizedImporter() {
  const projects = trpc.projects.list.useQuery()
  const preview = trpc.itemized.preview.useMutation()
  const importWorkbook = trpc.itemized.import.useMutation()
  const utils = trpc.useUtils()
  const [file, setFile] = useState<File | null>(null)
  const [base64, setBase64] = useState('')
  const [projectId, setProjectId] = useState<number | null>(null)
  const [region, setRegion] = useState('Antofagasta')
  const [observedAt, setObservedAt] = useState(new Date().toISOString().slice(0, 10))

  const selectFile = async (selected: File) => {
    preview.reset()
    setFile(selected)
    setBase64('')
    if (selected.size > MAX_SIZE) return toast.error('El itemizado supera el límite de 10 MB')
    if (!selected.name.toLowerCase().endsWith('.xlsx')) return toast.error('Seleccione un archivo XLSX')
    try {
      const encoded = await toBase64(selected)
      setBase64(encoded)
      await preview.mutateAsync({ fileName: selected.name, base64: encoded })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No fue posible analizar el itemizado')
    }
  }

  const commit = async () => {
    if (!file || !base64) return
    try {
      const result = await importWorkbook.mutateAsync({ fileName: file.name, base64, observedAt, region: region || undefined, projectId: projectId ?? undefined })
      await Promise.all([utils.historicalPrices.list.invalidate(), projectId ? utils.budget.list.invalidate({ projectId }) : Promise.resolve()])
      toast.success(`${result.pricesImported} referencias y ${result.budgetImported} partidas incorporadas para revisión`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No fue posible importar el itemizado')
    }
  }

  const result = preview.data
  return (
    <Card className="overflow-hidden border-[#3a474d] bg-[#0b1012]">
      <div className="border-b border-[#2a353a] bg-[linear-gradient(110deg,rgba(200,117,61,0.13),transparent_48%)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#78482d] bg-[#c8753d]/10"><FileSpreadsheet className="h-5 w-5 text-[#d88a54]" /></div><div><h2 className="font-semibold">Procesar itemizado valorizado</h2><p className="mt-1 text-xs text-muted-foreground">Importa partidas y referencias reales desde XLSX. Los blancos y ceros de fórmulas nunca se interpretan como precios.</p></div></div>
          <Badge variant="outline" className="border-emerald-900 text-emerald-300"><ShieldCheck className="mr-1 h-3 w-3" />Procesamiento local</Badge>
        </div>
      </div>

      <div className="grid gap-4 p-5 lg:grid-cols-3">
        <label className="space-y-2 rounded-lg border border-[#303c41] p-4">
          <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#c8753d]">01 · Seleccionar</span>
          <span className="block text-sm font-medium">Planilla XLSX</span>
          <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={preview.isPending || importWorkbook.isPending} className="block w-full text-xs text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-[#c8753d] file:px-3 file:py-2 file:text-black" onChange={event => { const selected = event.target.files?.[0]; if (selected) void selectFile(selected) }} />
          <p className="truncate font-mono text-[10px] text-muted-foreground">{file ? `${file.name} · ${(file.size / 1024).toFixed(0)} KB` : 'Máximo 10 MB'}</p>
        </label>
        <div className="space-y-2 rounded-lg border border-[#303c41] p-4">
          <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#c8753d]">02 · Contextualizar</span>
          <select value={projectId ?? ''} onChange={event => setProjectId(event.target.value ? Number(event.target.value) : null)} className="w-full rounded-md border bg-background p-2 text-sm"><option value="">Sólo catálogo de referencias</option>{(projects.data ?? []).map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select>
          <div className="grid grid-cols-2 gap-2"><Input type="date" value={observedAt} onChange={event => setObservedAt(event.target.value)} aria-label="Fecha de vigencia" /><Input value={region} onChange={event => setRegion(event.target.value)} placeholder="Región" aria-label="Región" /></div>
        </div>
        <div className="space-y-2 rounded-lg border border-[#303c41] p-4">
          <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#c8753d]">03 · Incorporar</span>
          <p className="min-h-10 text-xs text-muted-foreground">Los registros entran como pendientes. Otro usuario revisor debe aprobarlos antes de utilizarlos en una oferta.</p>
          <Button className="w-full" onClick={commit} disabled={!result || importWorkbook.isPending}>{importWorkbook.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Importando</> : 'Incorporar para revisión'}</Button>
        </div>
      </div>

      {preview.isPending && <div className="flex items-center gap-2 border-t border-[#2a353a] px-5 py-4 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Leyendo hojas, encabezados, fórmulas y valores…</div>}
      {result && <div className="space-y-4 border-t border-[#2a353a] p-5">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-md bg-[#11181b] p-3"><span className="text-[10px] uppercase text-muted-foreground">Partidas</span><strong className="mt-1 block text-xl">{result.budgetRows}</strong></div>
          <div className="rounded-md bg-[#11181b] p-3"><span className="text-[10px] uppercase text-muted-foreground">Partidas valorizadas</span><strong className="mt-1 block text-xl">{result.valuedBudgetRows}</strong></div>
          <div className="rounded-md bg-[#11181b] p-3"><span className="text-[10px] uppercase text-muted-foreground">Referencias reales</span><strong className="mt-1 block text-xl text-emerald-300">{result.priceReferences}</strong></div>
          <div className="rounded-md bg-[#11181b] p-3"><span className="text-[10px] uppercase text-muted-foreground">Remuneraciones</span><strong className="mt-1 block text-xl">{result.wageReferences}</strong></div>
        </div>
        <div className="flex items-center gap-2 overflow-hidden rounded-md border border-emerald-950 bg-emerald-950/20 px-3 py-2 font-mono text-[10px] text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5 shrink-0" /><span className="truncate">SHA-256 {result.checksumSha256}</span></div>
        {result.warnings.map(warning => <div key={warning} className="flex gap-2 rounded-md border border-amber-900/50 bg-amber-950/20 px-3 py-2 text-xs text-amber-200"><AlertTriangle className="h-4 w-4 shrink-0" />{warning}</div>)}
        {result.sampleReferences.length > 0 && <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b text-left text-muted-foreground"><th className="py-2">Referencia detectada</th><th>Categoría</th><th>Origen</th><th className="text-right">Valor real</th></tr></thead><tbody>{result.sampleReferences.map(reference => <tr key={`${reference.sheet}-${reference.row}-${reference.resourceName}`} className="border-b border-[#222c30]"><td className="py-2 pr-4">{reference.resourceName}</td><td>{reference.category}</td><td>{reference.sheet}!{reference.valueColumn}{reference.row}</td><td className="text-right whitespace-nowrap">CLP {reference.price.toLocaleString('es-CL')} / {reference.unit}</td></tr>)}</tbody></table></div>}
      </div>}
    </Card>
  )
}
