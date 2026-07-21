import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, FileText, ChevronRight, ChevronLeft, Check, AlertCircle, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { trpc } from '@/lib/trpc'
import { toast } from 'sonner'
import { PipelineGeneracion, type PipelineEstado, type ResultadoPipeline } from '@/components/pipeline/PipelineGeneracion'

type TipoObra = 'minera' | 'industrial' | 'civil' | 'electrica' | 'otro'
type ClassDoc = 'publico' | 'interno' | 'confidencial'

interface WizardProps {
  onComplete?: (resultado: ResultadoPipeline) => void
}

const TIPOS_OBRA: { value: TipoObra; label: string; icon: string }[] = [
  { value: 'minera', label: 'Minería', icon: '⛏️' },
  { value: 'industrial', label: 'Industrial', icon: '🏭' },
  { value: 'civil', label: 'Obra Civil', icon: '🏗️' },
  { value: 'electrica', label: 'Eléctrica', icon: '⚡' },
  { value: 'otro', label: 'Otro', icon: '📋' },
]

export function WizardCarga({ onComplete }: WizardProps) {
  const [step, setStep] = useState(0)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [contenido, setContenido] = useState('')
  const [tipoObra, setTipoObra] = useState<TipoObra | null>(null)
  const [nombreProyecto, setNombreProyecto] = useState('')
  const [clasificacion, setClasificacion] = useState<ClassDoc>('publico')
  const [pipelineActivo, setPipelineActivo] = useState(false)
  const [resultado, setResultado] = useState<ResultadoPipeline | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const parseDoc = trpc.aiRouter.parseDocument.useMutation()
  const generateAPU = trpc.aiRouter.generateAPU.useMutation()

  const handleFile = useCallback(async (file: File) => {
    setArchivo(file)
    // Leer contenido del archivo
    const text = await file.text()
    setContenido(text)
    // Auto-detectar tipo por palabras clave
    if (text.toLowerCase().includes('miner') || text.toLowerCase().includes('mina')) {
      setTipoObra('minera')
    }
    setStep(1)
  }, [])

  const iniciarPipeline = async () => {
    if (!contenido || !tipoObra) return
    setPipelineActivo(true)
    setStep(3)

    try {
      // FASE 1: Parsear documento
      const parseResult = await parseDoc.mutateAsync({
        content: contenido.slice(0, 100_000),
        projectName: nombreProyecto || undefined,
        classification: clasificacion,
        externalProcessingAllowed: clasificacion === 'publico',
      })

      const resultadoFinal: ResultadoPipeline = {
        parse: parseResult.data,
        proyectoNombre: nombreProyecto || archivo?.name?.replace(/\.[^/.]+$/, '') || 'Proyecto sin nombre',
        tipoObra,
        estado: 'completado',
      }

      setResultado(resultadoFinal)
      toast.success('Análisis completado — proyecto generado exitosamente')
      onComplete?.(resultadoFinal)
    } catch (err) {
      toast.error('Error en el análisis: ' + (err instanceof Error ? err.message : 'Error desconocido'))
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Progress Bar */}
      <div className="flex items-center justify-center gap-2">
        {['Cargar documento', 'Clasificar', 'Confirmar', 'Generar'].map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <div className={cn(
              'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all',
              i < step ? 'bg-emerald-500/20 text-emerald-400' :
              i === step ? 'bg-amber-500/20 text-amber-400 ring-1 ring-amber-500' :
              'bg-zinc-800 text-zinc-500'
            )}>
              {i < step ? <Check className="h-4 w-4" /> : i + 1}
            </div>
            <span className={cn('hidden text-xs sm:block', i === step ? 'text-amber-300' : 'text-zinc-500')}>
              {label}
            </span>
            {i < 3 && <div className={cn('h-px w-8', i < step ? 'bg-emerald-500/50' : 'bg-zinc-800')} />}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* STEP 0: Upload */}
        {step === 0 && (
          <motion.div key="upload" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center gap-6">
            <Card className="w-full border-dashed border-zinc-700 bg-zinc-900/50 p-12 text-center hover:border-amber-600/50 transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}>
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10">
                <Upload className="h-8 w-8 text-amber-400" />
              </div>
              <h3 className="mb-2 text-lg font-medium text-zinc-200">Subir Bases Técnicas</h3>
              <p className="mb-4 text-sm text-zinc-500">Arrastra un PDF o DOCX con las bases de licitación</p>
              <Button variant="outline" className="border-zinc-700 text-zinc-300">
                <FileText className="mr-2 h-4 w-4" /> Seleccionar archivo
              </Button>
              <input ref={fileInputRef} type="file" accept=".pdf,.docx,.doc,.txt" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
            </Card>
          </motion.div>
        )}

        {/* STEP 1: Clasificar */}
        {step === 1 && (
          <motion.div key="clasificar" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="space-y-6">
            <Card className="border-zinc-800 bg-zinc-900/50 p-6">
              <h3 className="mb-4 text-sm font-medium uppercase tracking-wider text-zinc-400">Tipo de Obra</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {TIPOS_OBRA.map((t) => (
                  <button key={t.value} onClick={() => setTipoObra(t.value)}
                    className={cn(
                      'flex flex-col items-center gap-2 rounded-xl border p-4 transition-all',
                      tipoObra === t.value ? 'border-amber-500 bg-amber-500/10 text-amber-300' : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-600'
                    )}>
                    <span className="text-2xl">{t.icon}</span>
                    <span className="text-xs">{t.label}</span>
                  </button>
                ))}
              </div>
            </Card>

            <Card className="border-zinc-800 bg-zinc-900/50 p-6">
              <h3 className="mb-4 text-sm font-medium uppercase tracking-wider text-zinc-400">Nombre del Proyecto</h3>
              <input type="text" value={nombreProyecto} onChange={(e) => setNombreProyecto(e.target.value)}
                placeholder="Ej: Ampliación Planta Concentradora"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2 text-zinc-200 placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none" />
            </Card>

            <Card className="border-zinc-800 bg-zinc-900/50 p-6">
              <h3 className="mb-4 text-sm font-medium uppercase tracking-wider text-zinc-400">Clasificación del Documento</h3>
              <div className="flex gap-3">
                {(['publico', 'interno', 'confidencial'] as ClassDoc[]).map((c) => (
                  <button key={c} onClick={() => setClasificacion(c)}
                    className={cn(
                      'rounded-lg border px-4 py-2 text-sm transition-all',
                      clasificacion === c ? 'border-amber-500 bg-amber-500/10 text-amber-300' : 'border-zinc-800 text-zinc-500 hover:border-zinc-600'
                    )}>
                    {c === 'publico' ? '🌐 Público' : c === 'interno' ? '🔒 Interno' : '🔐 Confidencial'}
                  </button>
                ))}
              </div>
            </Card>
          </motion.div>
        )}

        {/* STEP 2: Confirmar */}
        {step === 2 && (
          <motion.div key="confirmar" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="space-y-4">
            <Card className="border-zinc-800 bg-zinc-900/50 p-6">
              <h3 className="mb-4 text-sm font-medium uppercase tracking-wider text-zinc-400">Resumen de Carga</h3>
              <div className="space-y-3">
                <div className="flex justify-between border-b border-zinc-800 pb-2">
                  <span className="text-zinc-500">Archivo</span>
                  <span className="text-zinc-300">{archivo?.name}</span>
                </div>
                <div className="flex justify-between border-b border-zinc-800 pb-2">
                  <span className="text-zinc-500">Tamaño</span>
                  <span className="text-zinc-300">{(archivo?.size || 0) / 1024 > 1024
                    ? `${((archivo?.size || 0) / 1024 / 1024).toFixed(1)} MB`
                    : `${Math.round((archivo?.size || 0) / 1024)} KB`}</span>
                </div>
                <div className="flex justify-between border-b border-zinc-800 pb-2">
                  <span className="text-zinc-500">Tipo de Obra</span>
                  <Badge variant="outline" className="border-amber-700 text-amber-300">
                    {TIPOS_OBRA.find(t => t.value === tipoObra)?.label}
                  </Badge>
                </div>
                <div className="flex justify-between border-b border-zinc-800 pb-2">
                  <span className="text-zinc-500">Proyecto</span>
                  <span className="text-zinc-300">{nombreProyecto || 'Sin nombre'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Clasificación</span>
                  <span className="text-zinc-300">{clasificacion === 'publico' ? '🌐 Público' : clasificacion === 'interno' ? '🔒 Interno' : '🔐 Confidencial'}</span>
                </div>
              </div>
            </Card>

            {clasificacion !== 'publico' && (
              <Card className="border-amber-800 bg-amber-950/20 p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                  <p className="text-sm text-amber-300">
                    Documento clasificado como <strong>{clasificacion}</strong>. El contenido NO se enviará a IA externa.
                    Se usará solo extracción local.
                  </p>
                </div>
              </Card>
            )}
          </motion.div>
        )}

        {/* STEP 3: Pipeline en ejecución */}
        {step === 3 && (
          <motion.div key="pipeline" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <PipelineGeneracion pipelineActivo={pipelineActivo} resultado={resultado}
              onReiniciar={() => { setStep(0); setPipelineActivo(false); setResultado(null); setArchivo(null); setContenido('') }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation Buttons */}
      {step < 3 && (
        <div className="flex justify-between">
          <Button variant="ghost" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}
            className="text-zinc-400">
            <ChevronLeft className="mr-1 h-4 w-4" /> Atrás
          </Button>

          {step === 0 && archivo && (
            <Button onClick={() => setStep(1)} className="bg-amber-600 text-white hover:bg-amber-500">
              Siguiente <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          )}

          {step === 1 && tipoObra && (
            <Button onClick={() => setStep(2)} className="bg-amber-600 text-white hover:bg-amber-500">
              Revisar <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          )}

          {step === 2 && (
            <Button onClick={iniciarPipeline} disabled={parseDoc.isPending}
              className="bg-emerald-600 text-white hover:bg-emerald-500">
              {parseDoc.isPending ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analizando...</>
              ) : '🚀 Iniciar Análisis Autónomo'}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
