import { Link, useLocation } from 'react-router'
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LayoutDashboard, FolderKanban, FileSpreadsheet, Bot, Menu, X,
  FileSearch, BrainCircuit, Database, TrendingUp, CalendarDays, Settings, ClipboardCheck, FileUp,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const mainItems = [
  { label: 'Inicio', icon: LayoutDashboard, path: '/' },
  { label: 'Proyectos', icon: FolderKanban, path: '/proyectos' },
  { label: 'Presupuesto', icon: FileSpreadsheet, path: '/presupuesto' },
  { label: 'IA', icon: Bot, path: '/ai/parse' },
  { label: 'Menú', icon: Menu, path: '__menu__' },
]

const menuItems = [
  { label: 'Cargar bases', icon: FileUp, path: '/cargar-bases' },
  { label: 'Cronograma', icon: CalendarDays, path: '/cronograma' },
  { label: 'Control licitación', icon: ClipboardCheck, path: '/licitacion' },
  { label: 'IA Parse', icon: FileSearch, path: '/ai/parse' },
  { label: 'IA APU', icon: BrainCircuit, path: '/ai/apu' },
  { label: 'IA Memoria', icon: Database, path: '/ai/memory' },
  { label: 'IA Predict', icon: TrendingUp, path: '/ai/predict' },
  { label: 'Precios históricos', icon: TrendingUp, path: '/precios-historicos' },
  { label: 'Parámetros', icon: Settings, path: '/parametros' },
  { label: 'Reportes', icon: FileSearch, path: '/reportes' },
  { label: 'Configuración', icon: Settings, path: '/configuracion' },
]

export default function MobileNav() {
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/'
    return location.pathname.startsWith(path)
  }

  return (
    <>
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 md:hidden"
        style={{
          background: 'linear-gradient(180deg, rgba(26,35,40,0.96), rgba(9,13,15,0.98))',
          backdropFilter: 'blur(16px) saturate(180%)',
          WebkitBackdropFilter: 'blur(16px) saturate(180%)',
          borderTop: '1px solid #2a353a',
        }}
      >
        <div className="flex h-[4.25rem] max-w-lg items-center justify-around mx-auto pb-[env(safe-area-inset-bottom)]">
          {mainItems.map((item) => {
            const active = isActive(item.path)
            const isMenu = item.path === '__menu__'
            const menuActive = menuOpen
            const className = cn(
              'relative flex h-full w-16 flex-col items-center justify-center gap-0.5 transition-colors duration-150',
              isMenu ? menuActive ? 'text-[#c8753d]' : 'text-[#748188]' : active ? 'text-[#c8753d]' : 'text-[#748188]'
            )
            const content = <>{active && <span className="absolute top-0 h-0.5 w-7 bg-gradient-to-r from-transparent via-[#c8753d] to-transparent" />}<item.icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.5} /><span className="text-[9px] font-semibold">{item.label}</span></>
            if (!isMenu) return <Link key={item.label} to={item.path} onClick={() => setMenuOpen(false)} className={className}>{content}</Link>
            return <button key={item.label} type="button" onClick={() => setMenuOpen(!menuOpen)} className={className}>
              {menuOpen ? <X className="w-5 h-5" strokeWidth={2} /> : <Menu className="w-5 h-5" strokeWidth={1.5} />}
              <span className="text-[10px] font-medium">{menuOpen ? 'Cerrar' : item.label}</span>
            </button>
          })}
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed inset-x-0 bottom-[4.25rem] z-40 md:hidden rounded-t-2xl overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, rgba(29,39,44,0.99), rgba(11,16,18,0.99))',
              backdropFilter: 'blur(20px)',
              borderTop: '1px solid #3a474d',
              maxHeight: '70vh',
            }}
          >
            <div className="p-4 overflow-y-auto">
              <p className="text-xs font-medium uppercase tracking-wider mb-3 px-2" style={{ color: '#748188' }}>
                Herramientas
              </p>
              <div className="grid grid-cols-2 gap-2">
                {menuItems.map((item) => {
                  const active = isActive(item.path)
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        'flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all duration-150',
                        active ? 'text-[#c8753d]' : 'text-[#aeb9be] hover:text-[#edf1f2]'
                      )}
                      style={{
                        background: active ? 'rgba(200,117,61,0.08)' : '#1d272c',
                        border: active ? '1px solid rgba(200,117,61,0.15)' : '1px solid transparent',
                      }}
                    >
                      <item.icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                      <span>{item.label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-30 md:hidden"
            style={{ background: 'rgba(0,0,0,0.6)' }}
            onClick={() => setMenuOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  )
}
