import { useState } from 'react'
import { motion } from 'framer-motion'
import { Zap, ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { WizardCarga } from '@/components/wizard/WizardCarga'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { ResultadoPipeline } from '@/components/pipeline/PipelineGeneracion'

export default function CargarBases() {
  const navigate = useNavigate()
  const [resultado, setResultado] = useState<ResultadoPipeline | null>(null)
  useDocumentTitle('Cargar Bases Técnicas')

  return (
    <div className="min-h-screen space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}
          className="text-zinc-500 hover:text-zinc-300">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10">
              <Zap className="h-4 w-4 text-amber-400" />
            </div>
            <h1 className="text-lg font-semibold text-zinc-100">Análisis Autónomo de Bases Técnicas</h1>
          </div>
          <p className="mt-1 text-sm text-zinc-500">
            Sube las bases de licitación y el sistema generará automáticamente el proyecto completo
          </p>
        </div>
      </div>

      {/* Wizard */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <WizardCarga onComplete={(r) => setResultado(r)} />
      </motion.div>

      {/* Botón al dashboard si ya hay resultado */}
      {resultado && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-center pt-4">
          <Button onClick={() => navigate('/')} className="bg-emerald-600 text-white hover:bg-emerald-500 px-8 py-6 text-base">
            Ir al Dashboard del Proyecto
          </Button>
        </motion.div>
      )}
    </div>
  )
}
