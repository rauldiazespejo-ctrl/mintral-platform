import { Navigate, Routes, Route } from 'react-router'
import { lazy, Suspense } from 'react'
import Layout from './components/Layout'

const Home = lazy(() => import('./pages/Home'))
const Login = lazy(() => import('./pages/Login'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Proyectos = lazy(() => import('./pages/Proyectos'))
const Presupuesto = lazy(() => import('./pages/Presupuesto'))
const Parametros = lazy(() => import('./pages/Parametros'))
const Reportes = lazy(() => import('./pages/Reportes'))
const Configuracion = lazy(() => import('./pages/Configuracion'))
const PreciosHistoricos = lazy(() => import('./pages/PreciosHistoricos'))
const Cronograma = lazy(() => import('./pages/Cronograma'))
const AiParse = lazy(() => import('./pages/AiParse'))
const AiApu = lazy(() => import('./pages/AiApu'))
const AiMemory = lazy(() => import('./pages/AiMemory'))
const AiPredict = lazy(() => import('./pages/AiPredict'))
const ControlLicitacion = lazy(() => import('./pages/ControlLicitacion'))
const CargarBases = lazy(() => import('./pages/CargarBases'))

export default function App() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-[#090d0f]">
        <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.18em] text-[#748188]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#c8753d]" />
          Calibrando instrumentos
        </div>
      </div>
    }>
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/proyectos" element={<Proyectos />} />
        <Route path="/presupuesto" element={<Presupuesto />} />
        <Route path="/cronograma" element={<Cronograma />} />
        <Route path="/licitacion" element={<ControlLicitacion />} />
        <Route path="/cargar-bases" element={<CargarBases />} />
        <Route path="/ia/pliegos" element={<AiParse />} />
        <Route path="/ia/apus" element={<AiApu />} />
        {/* Legacy English paths: redirect to the canonical Spanish routes */}
        <Route path="/ai/parse" element={<Navigate to="/ia/pliegos" replace />} />
        <Route path="/ai/apu" element={<Navigate to="/ia/apus" replace />} />
        <Route path="/ai/memory" element={<AiMemory />} />
        <Route path="/ai/predict" element={<AiPredict />} />
        <Route path="/parametros" element={<Parametros />} />
        <Route path="/reportes" element={<Reportes />} />
        <Route path="/configuracion" element={<Configuracion />} />
        <Route path="/precios-historicos" element={<PreciosHistoricos />} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  )
}
