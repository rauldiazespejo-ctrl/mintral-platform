import { motion } from 'framer-motion'
import { Check, Loader2, AlertCircle, FileText, Calculator, BarChart3, Calendar, GitBranch, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export interface ResultadoParse {
  resumenEjecutivo: string
  requisitosTecnicos: { nombre: string; descripcion: string; prioridad: string; categoria: string }[]
  riesgos: { descripcion: string; severidad: string; mitigacion: string }[]
  plazos: { evento: string; fecha: string | null; estado: string }[]
  garantias: { tipo: string; monto: string | null; estado: string }[]
  camposNoInformados: string[]
}

export interface ResultadoPipeline {
  parse: ResultadoParse
  proyectoNombre: string
  tipoObra: string
  estado: 'procesando' | 'completado' | 'error'
  error?: string
  //
  apu?: any
  presupuesto?: any
  cronograma?: any
}

interface Props {
  pipelineActivo: boolean
  resultado: ResultadoPipeline | null
  onReiniciar: () => void
}

interface Etapa {
  id: string
  label: string
  icon: React.ElementType
  descripcion: string
  status: 'waiting' | 'running' | 'done' | 'error'
  duracion?: string
}

export function PipelineGeneracion({ pipelineActivo, resultado, onReiniciar }: Props) {
  const etapas: Etapa[] = [
    { id: 'parse', label: 'Analizar Bases', icon: FileText,
      descripcion: 'Extracción de requisitos, plazos, riesgos y garantías',
      status: resultado?.parse ? 'done' : pipelineActivo ? 'running' : 'waiting',
      duracion: '2-5 seg' },
    { id: 'apu', label: 'Generar APU', icon: Calculator,
      descripcion: 'Estructura de Análisis de Precios Unitarios',
      status: resultado?.apu ? 'done' : resultado?.parse ? 'running' : 'waiting',
      duracion: '3-8 seg' },
    { id: 'presupuesto', label: 'Calcular Presupuesto', icon: BarChart3,
      descripcion: 'Cómputos, métricos y presupuesto total',
      status: resultado?.presupuesto ? 'done' : resultado?.apu ? 'running' : 'waiting',
      duracion: '2-5 seg' },
    { id: 'cronograma', label: 'Generar Cronograma', icon: Calendar,
      descripcion: 'Carta Gantt con hitos y dependencias',
      status: resultado?.cronograma ? 'done' : resultado?.presupuesto ? 'running' : 'waiting',
      duracion: '2-5 seg' },
  ]

  return (
    <div className="space-y-6">
      {/* Header del pipeline */}
      <Card className="border-zinc-800 bg-zinc-900/50 p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
            <GitBranch className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="font-medium text-zinc-200">Pipeline de Generación Autónoma</h3>
            <p className="text-xs text-zinc-500">
              {resultado?.proyectoNombre || 'Inicializando análisis...'} · {resultado?.tipoObra || ''}
            </p>
          </div>
        </div>

        {/* Etapas visuales */}
        <div className="relative space-y-0">
          {/* Línea conectora vertical */}
          <div className="absolute left-[19px] top-3 h-[calc(100%-24px)] w-px bg-zinc-800" />

          {etapas.map((etapa, i) => (
            <div key={etapa.id} className="relative flex items-start gap-4 pb-8 last:pb-0">
              {/* Indicador de estado */}
              <div className={cn(
                'relative z-10 mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all duration-500',
                etapa.status === 'done' ? 'border-emerald-600 bg-emerald-500/10' :
                etapa.status === 'running' ? 'border-amber-600 bg-amber-500/10' :
                etapa.status === 'error' ? 'border-red-600 bg-red-500/10' :
                'border-zinc-800 bg-zinc-900'
              )}>
                {etapa.status === 'done' ? (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300 }}>
                    <Check className="h-5 w-5 text-emerald-400" />
                  </motion.div>
                ) : etapa.status === 'running' ? (
                  <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
                ) : etapa.status === 'error' ? (
                  <AlertCircle className="h-5 w-5 text-red-400" />
                ) : (
                  <etapa.icon className="h-5 w-5 text-zinc-600" />
                )}
              </div>

              {/* Contenido de la etapa */}
              <div className="min-w-0 flex-1 pt-1">
                <div className="flex items-center justify-between">
                  <h4 className={cn(
                    'text-sm font-medium',
                    etapa.status === 'done' ? 'text-emerald-300' :
                    etapa.status === 'running' ? 'text-amber-300' :
                    'text-zinc-500'
                  )}>
                    {etapa.label}
                  </h4>
                  {etapa.status === 'done' && (
                    <span className="text-xs text-emerald-500">Completado</span>
                  )}
                  {etapa.status === 'running' && (
                    <motion.span className="text-xs text-amber-500" animate={{ opacity: [1, 0.5, 1] }} transition={{ duration: 2, repeat: Infinity }}>
                      Procesando...
                    </motion.span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-zinc-600">{etapa.descripcion}</p>
                {etapa.status === 'waiting' && (
                  <p className="mt-1 text-[10px] text-zinc-700">Estimado: {etapa.duracion}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Resultado: Resumen Ejecutivo */}
      {resultado?.parse && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-emerald-900/30 bg-zinc-900/50 p-6">
            <div className="mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-emerald-400" />
              <h3 className="font-medium text-zinc-200">Resumen Ejecutivo</h3>
            </div>
            <p className="mb-6 text-sm leading-relaxed text-zinc-400">
              {resultado.parse.resumenEjecutivo}
            </p>

            {/* Requisitos Técnicos */}
            <div className="mb-6">
              <h4 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
                Requisitos Técnicos ({resultado.parse.requisitosTecnicos.length})
              </h4>
              <div className="grid gap-2 sm:grid-cols-2">
                {resultado.parse.requisitosTecnicos.map((req, i) => (
                  <div key={i} className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium text-zinc-300">{req.nombre}</span>
                      <span className={cn(
                        'shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium',
                        req.prioridad === 'alta' ? 'bg-red-500/10 text-red-400' :
                        req.prioridad === 'media' ? 'bg-amber-500/10 text-amber-400' :
                        'bg-blue-500/10 text-blue-400'
                      )}>{req.prioridad}</span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-600">{req.descripcion}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Riesgos */}
            <div className="mb-6">
              <h4 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
                Riesgos Identificados ({resultado.parse.riesgos.length})
              </h4>
              <div className="space-y-2">
                {resultado.parse.riesgos.map((r, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950/50 p-3">
                    <AlertCircle className={cn(
                      'mt-0.5 h-4 w-4 shrink-0',
                      r.severidad === 'alta' ? 'text-red-400' :
                      r.severidad === 'media' ? 'text-amber-400' : 'text-blue-400'
                    )} />
                    <div>
                      <span className="text-sm text-zinc-300">{r.descripcion}</span>
                      <p className="mt-0.5 text-xs text-zinc-600">Mitigación: {r.mitigacion}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Plazos */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h4 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Plazos ({resultado.parse.plazos.length})
                </h4>
                <div className="space-y-2">
                  {resultado.parse.plazos.map((p, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2">
                      <span className="text-xs text-zinc-400">{p.evento}</span>
                      <span className={cn('text-xs', p.fecha ? 'text-zinc-300' : 'text-amber-500')}>
                        {p.fecha || 'No informado'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Garantías ({resultado.parse.garantias.length})
                </h4>
                <div className="space-y-2">
                  {resultado.parse.garantias.map((g, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2">
                      <span className="text-xs text-zinc-400">{g.tipo}</span>
                      <span className={cn('text-xs', g.monto ? 'text-zinc-300' : 'text-amber-500')}>
                        {g.monto || 'No informado'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Campos no informados */}
            {resultado.parse.camposNoInformados.length > 0 && (
              <div className="mt-6 rounded-lg border border-amber-900/30 bg-amber-950/10 p-3">
                <p className="mb-1 text-xs font-medium text-amber-400">
                  ⚠️ Campos no informados en las bases ({resultado.parse.camposNoInformados.length})
                </p>
                <p className="text-xs text-zinc-500">
                  {resultado.parse.camposNoInformados.join(', ')}
                </p>
              </div>
            )}
          </Card>
        </motion.div>
      )}

      {/* Acciones */}
      <div className="flex items-center justify-center gap-4">
        {resultado?.parse && (
          <Button className="bg-emerald-600 text-white hover:bg-emerald-500">
            <BarChart3 className="mr-2 h-4 w-4" /> Ver Dashboard del Proyecto
          </Button>
        )}
        <Button variant="outline" onClick={onReiniciar} className="border-zinc-700 text-zinc-400">
          {resultado ? 'Nuevo Análisis' : 'Cancelar'}
        </Button>
      </div>
    </div>
  )
}
