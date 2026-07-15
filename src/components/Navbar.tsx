import { Link, useLocation } from 'react-router'
import { Bell, Home, Search } from 'lucide-react'
import { cn } from '@/lib/utils'

const breadcrumbMap: Record<string, string> = {
  '/': 'Inicio',
  '/proyectos': 'Proyectos',
  '/presupuesto': 'Presupuesto',
  '/cronograma': 'Cronograma',
  '/ia': 'IA',
  '/ia/pliegos': 'Analisis de Pliegos',
  '/ia/apus': 'Generador de APUs',
  '/ai': 'IA',
  '/ai/parse': 'Parseo Inteligente',
  '/ai/apu': 'Generador de APUs',
  '/ai/memory': 'Memoria IA',
  '/ai/predict': 'Prediccion de Costos',
  '/parametros': 'Parametros',
  '/reportes': 'Reportes',
  '/configuracion': 'Configuracion',
}

export default function Navbar() {
  const location = useLocation()

  const getBreadcrumbs = () => {
    const path = location.pathname
    const segments = path.split('/').filter(Boolean)

    if (path === '/') {
      return [{ label: 'Inicio', path: '/' }]
    }

    const crumbs = [{ label: 'Inicio', path: '/' }]
    let currentPath = ''

    for (const segment of segments) {
      currentPath += `/${segment}`
      const label = breadcrumbMap[currentPath] || segment
      crumbs.push({ label, path: currentPath })
    }

    return crumbs
  }

  const breadcrumbs = getBreadcrumbs()

  return (
    <header
      className="sticky top-0 z-40 flex items-center justify-between px-4 shrink-0"
      style={{
        height: '48px',
        background: '#0a0a0a',
        borderBottom: '1px solid #1f1f1f',
      }}
    >
      <nav className="flex items-center gap-1.5 text-sm min-w-0">
        <Link
          to="/"
          className={cn(
            'flex items-center gap-1 transition-colors shrink-0',
            location.pathname === '/'
              ? 'text-[#ededed]'
              : 'text-[#666666] hover:text-[#a1a1a1]'
          )}
        >
          <Home className="w-4 h-4" />
        </Link>

        {breadcrumbs.length > 1 && breadcrumbs.slice(1).map((crumb, index) => (
          <span key={crumb.path} className="flex items-center gap-1.5">
            <span className="text-[#1f1f1f]">/</span>
            <Link
              to={crumb.path}
              className={cn(
                'transition-colors truncate max-w-[150px] text-[13px]',
                index === breadcrumbs.length - 2
                  ? 'text-[#ededed] font-medium'
                  : 'text-[#666666] hover:text-[#a1a1a1]'
              )}
            >
              {crumb.label}
            </Link>
          </span>
        ))}
      </nav>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          className="flex items-center justify-center rounded-lg transition-colors text-[#666666] hover:text-[#a1a1a1] hover:bg-[#111111]"
          style={{ width: '32px', height: '32px' }}
        >
          <Search className="w-[16px] h-[16px]" strokeWidth={1.5} />
        </button>

        <button
          className="relative flex items-center justify-center rounded-lg transition-colors text-[#666666] hover:text-[#a1a1a1] hover:bg-[#111111]"
          style={{ width: '32px', height: '32px' }}
        >
          <Bell className="w-[16px] h-[16px]" strokeWidth={1.5} />
          <span
            className="absolute rounded-full"
            style={{
              width: '6px',
              height: '6px',
              background: '#ef4444',
              top: '6px',
              right: '6px',
            }}
          />
        </button>

        <div className="w-px h-4 bg-[#1f1f1f] mx-1" />

        <button
          className="flex items-center justify-center rounded-full transition-all hover:opacity-80"
          style={{
            width: '28px',
            height: '28px',
            background: '#171717',
            border: '1px solid #1f1f1f',
          }}
        >
          <span className="text-[11px] font-medium" style={{ color: '#d4a373' }}>
            JS
          </span>
        </button>
      </div>
    </header>
  )
}
