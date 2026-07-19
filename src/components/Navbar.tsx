import { Link, useLocation } from 'react-router'
import { ChevronRight, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/hooks/useAuth'

const breadcrumbMap: Record<string, string> = {
  '/': 'Panel de control',
  '/proyectos': 'Proyectos',
  '/presupuesto': 'Presupuesto',
  '/cronograma': 'Cronograma',
  '/ai': 'Inteligencia',
  '/ai/parse': 'Análisis de pliegos',
  '/ai/apu': 'Generador de APU',
  '/ai/memory': 'Memoria documental',
  '/ai/predict': 'Predicción de costos',
  '/parametros': 'Parámetros',
  '/reportes': 'Reportes',
  '/configuracion': 'Configuración',
  '/precios-historicos': 'Precios históricos',
}

export default function Navbar() {
  const location = useLocation()
  const { user, organization } = useAuth()
  const initials = (user?.name ?? user?.email ?? 'U').split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const segments = location.pathname.split('/').filter(Boolean)
  const breadcrumbs = location.pathname === '/' ? [{ label: breadcrumbMap['/'], path: '/' }] : segments.reduce<Array<{ label: string; path: string }>>((items, segment) => {
    const path = `${items.at(-1)?.path === '/' ? '' : items.at(-1)?.path ?? ''}/${segment}`
    items.push({ label: breadcrumbMap[path] || segment, path })
    return items
  }, [{ label: 'Mintral', path: '/' }])

  return (
    <header className="sticky top-0 z-40 hidden h-14 shrink-0 items-center justify-between border-b border-[#2a353a] bg-[rgba(9,13,15,0.84)] px-5 backdrop-blur-xl md:flex">
      <nav aria-label="Ruta actual" className="flex min-w-0 items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em]">
        {breadcrumbs.map((crumb, index) => (
          <span key={crumb.path} className="flex min-w-0 items-center gap-1">
            {index > 0 && <ChevronRight className="size-3 text-[#455259]" />}
            <Link to={crumb.path} className={cn('max-w-48 truncate transition-colors', index === breadcrumbs.length - 1 ? 'text-[#c8d0d3]' : 'text-[#657279] hover:text-[#aeb9be]')}>
              {crumb.label}
            </Link>
          </span>
        ))}
      </nav>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-[#3f8c87]/25 bg-[#3f8c87]/10 px-3 py-1.5 lg:flex">
          <span className="size-1.5 rounded-full bg-[#65aaa6] shadow-[0_0_10px_rgba(63,140,135,0.6)]" />
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#8fc1bd]">Producción estable</span>
        </div>
        <Link to="/configuracion" title="Configuración de la cuenta" className="flex items-center gap-2 rounded-lg border border-[#b8c2c7]/15 bg-gradient-to-b from-[#202a2f] to-[#151c20] p-1.5 pr-3 transition-colors hover:border-[#c8753d]/40">
          <span className="grid size-7 place-items-center rounded-md bg-[#c8753d]/15 font-mono text-[10px] font-medium text-[#df9664]">{initials}</span>
          <span className="hidden text-left xl:block"><strong className="block max-w-32 truncate text-[11px] leading-none text-[#dce2e4]">{user?.name ?? 'Administrador'}</strong><small className="mt-1 flex items-center gap-1 text-[9px] text-[#748188]"><ShieldCheck className="size-2.5" />{organization?.role ?? 'sesión segura'}</small></span>
        </Link>
      </div>
    </header>
  )
}
