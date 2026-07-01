import { Routes, Route } from 'react-router'
import Layout from './components/Layout'
import Home from './pages/Home'
import Login from "./pages/Login"
import NotFound from "./pages/NotFound"
import Proyectos from './pages/Proyectos'
import Presupuesto from './pages/Presupuesto'
import IaPliegos from './pages/IaPliegos'
import IaApus from './pages/IaApus'
import Parametros from './pages/Parametros'
import Reportes from './pages/Reportes'
import Configuracion from './pages/Configuracion'
import Cronograma from './pages/Cronograma'
import AiParse from './pages/AiParse'
import AiApu from './pages/AiApu'
import AiMemory from './pages/AiMemory'
import AiPredict from './pages/AiPredict'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/proyectos" element={<Proyectos />} />
        <Route path="/presupuesto" element={<Presupuesto />} />
        <Route path="/cronograma" element={<Cronograma />} />
        <Route path="/ia/pliegos" element={<IaPliegos />} />
        <Route path="/ia/apus" element={<IaApus />} />
        <Route path="/ai/parse" element={<AiParse />} />
        <Route path="/ai/apu" element={<AiApu />} />
        <Route path="/ai/memory" element={<AiMemory />} />
        <Route path="/ai/predict" element={<AiPredict />} />
        <Route path="/parametros" element={<Parametros />} />
        <Route path="/reportes" element={<Reportes />} />
        <Route path="/configuracion" element={<Configuracion />} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
