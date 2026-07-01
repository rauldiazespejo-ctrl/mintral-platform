import { Link, useLocation } from 'react-router'
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LayoutDashboard, FolderKanban, FileSpreadsheet, Bot, Menu, X,
  FileSearch, BrainCircuit, Database, TrendingUp, CalendarDays, Settings,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const mainItems = [
  { label: 'Inicio', icon: LayoutDashboard, path: '/' },
  { label: 'Proyectos', icon: FolderKanban, path: '/proyectos' },
  { label: 'Presupuesto', icon: FileSpreadsheet, path: '/presupuesto' },
  { label: 'IA', icon: Bot, path: '/ai/parse' },
  { label: 'Menu', icon: Menu, path: '__menu__' },
]

const menuItems = [
  { label: 'Cronograma', icon: CalendarDays, path: '/cronograma' },
  { label: 'IA Parse', icon: FileSearch, path: '/ai/parse' },
  { label: 'IA APU', icon: BrainCircuit, path: '/ai/apu' },
  { label: 'IA Memoria', icon: Database, path: '/ai/memory' },
  { label: 'IA Predict', icon: TrendingUp, path: '/ai/predict' },
  { label: 'Parametros', icon: Settings, path: '/parametros' },
  { label: 'Reportes', icon: FileSearch, path: '/reportes' },
  { label: 'Configuracion', icon: Settings, path: '/configuracion' },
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
          background: 'rgba(10,10,10,0.92)',
          backdropFilter: 'blur(16px) saturate(180%)',
          WebkitBackdropFilter: 'blur(16px) saturate(180%)',
          borderTop: '1px solid #1f1f1f',
        }}
      >
        <div className="flex items-center justify-around h-16 max-w-lg mx-auto">
          {mainItems.map((item) => {
            const active = isActive(item.path)
            const isMenu = item.path === '__menu__'
            const menuActive = menuOpen

            return (
              <button
                key={item.label}
                onClick={() => {
                  if (isMenu) {
                    setMenuOpen(!menuOpen)
                  } else {
                    setMenuOpen(false)
                  }
                }}
                className={cn(
                  'flex flex-col items-center justify-center gap-0.5 w-16 h-full transition-colors duration-150',
                  isMenu
                    ? menuActive ? 'text-[#d4a373]' : 'text-[#666666]'
                    : active ? 'text-[#d4a373]' : 'text-[#666666]'
                )}
              >
                {isMenu && menuActive ? (
                  <X className="w-5 h-5" strokeWidth={2} />
                ) : (
                  <item.icon className="w-5 h-5" strokeWidth={active || (isMenu && menuActive) ? 2.5 : 1.5} />
                )}
                <span className="text-[10px] font-medium">{isMenu && menuOpen ? 'Cerrar' : item.label}</span>
              </button>
            )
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
            className="fixed inset-x-0 bottom-16 z-40 md:hidden rounded-t-2xl overflow-hidden"
            style={{
              background: 'rgba(17,17,17,0.98)',
              backdropFilter: 'blur(20px)',
              borderTop: '1px solid #2a2a2a',
              maxHeight: '70vh',
            }}
          >
            <div className="p-4 overflow-y-auto">
              <p className="text-xs font-medium uppercase tracking-wider mb-3 px-2" style={{ color: '#666666' }}>
                Navegacion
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
                        active ? 'text-[#d4a373]' : 'text-[#a1a1a1] hover:text-[#ededed]'
                      )}
                      style={{
                        background: active ? 'rgba(212,163,115,0.08)' : '#1a1a1a',
                        border: active ? '1px solid rgba(212,163,115,0.15)' : '1px solid transparent',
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
