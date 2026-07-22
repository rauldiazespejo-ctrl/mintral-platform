import { useState, useCallback } from 'react'
import { Link, useLocation } from 'react-router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, FolderKanban, FileSpreadsheet, CalendarDays,
  SlidersHorizontal, FileBarChart, Settings,
  ChevronDown, ChevronsLeft, ChevronsRight,
  FileSearch, BrainCircuit, Database, TrendingUp, Bot, ClipboardCheck, FileUp,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface NavItem {
  label: string
  icon: React.ElementType
  path: string
  badge?: string
  children?: { label: string; path: string; icon: React.ElementType; badge?: string }[]
}

const navItems: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { label: 'Cargar bases', icon: FileUp, path: '/cargar-bases' },
  { label: 'Proyectos', icon: FolderKanban, path: '/proyectos' },
  { label: 'Presupuesto', icon: FileSpreadsheet, path: '/presupuesto' },
  { label: 'Cronograma', icon: CalendarDays, path: '/cronograma' },
  { label: 'Licitacion', icon: ClipboardCheck, path: '/licitacion' },
]

const iaNavItem: NavItem = {
  label: 'IA Mintral',
  icon: Bot,
  path: '/ai',
  children: [
    { label: 'Parse', icon: FileSearch, path: '/ai/parse' },
    { label: 'APU', icon: BrainCircuit, path: '/ai/apu' },
    { label: 'Memoria', icon: Database, path: '/ai/memory' },
    { label: 'Predict', icon: TrendingUp, path: '/ai/predict' },
  ],
}

const bottomNavItems: NavItem[] = [
  { label: 'Precios historicos', icon: TrendingUp, path: '/precios-historicos' },
  { label: 'Parametros', icon: SlidersHorizontal, path: '/parametros' },
  { label: 'Reportes', icon: FileBarChart, path: '/reportes' },
]

const settingsNav: NavItem = { label: 'Configuracion', icon: Settings, path: '/configuracion' }

const sidebarVariants = {
  expanded: { width: 220, transition: { duration: 0.2, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] } },
  collapsed: { width: 64, transition: { duration: 0.2, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] } },
}

const textVariants = {
  expanded: { opacity: 1, display: 'block', transition: { duration: 0.15, delay: 0.08 } as unknown as undefined },
  collapsed: { opacity: 0, display: 'none', transition: { duration: 0.08 } as unknown as undefined },
}

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const location = useLocation()
  const [iaExpanded, setIaExpanded] = useState(false)

  const isActive = useCallback(
    (path: string) => {
      if (path === '/') return location.pathname === '/'
      return location.pathname.startsWith(path)
    },
    [location.pathname]
  )

  const isIaActive = isActive('/ai')
  const showIaChildren = iaExpanded || isIaActive

  return (
    <motion.aside
      variants={sidebarVariants}
      initial="expanded"
      animate={collapsed ? 'collapsed' : 'expanded'}
      className="fixed left-0 top-0 h-screen z-40 flex flex-col overflow-hidden bg-[rgba(9,13,15,0.96)] backdrop-blur-xl"
      style={{
        borderRight: '1px solid rgba(184,194,199,0.15)',
        boxShadow: '12px 0 40px rgba(0,0,0,0.18)',
      }}
    >
      <div className="h-16 flex items-center px-3 shrink-0" style={{ borderBottom: '1px solid #2a353a' }}>
        <Link to="/" className="flex items-center gap-2.5 min-w-0 overflow-hidden">
          <div className="grid size-9 shrink-0 place-items-center rounded-md border border-[#c8753d]/40 bg-gradient-to-br from-[#c8753d]/20 to-[#3f8c87]/10 font-display text-xl font-bold text-[#df9664] shadow-inner">M</div>
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                variants={textVariants}
                initial="collapsed"
                animate="expanded"
                exit="collapsed"
                className="whitespace-nowrap"
              >
                <strong className="block font-display text-lg uppercase leading-none tracking-[0.08em] text-[#edf1f2]">Mintral</strong>
                <small className="mt-1 block font-mono text-[8px] uppercase tracking-[0.16em] text-[#748188]">Control minero</small>
              </motion.span>
            )}
          </AnimatePresence>
        </Link>
        <button
          onClick={onToggle}
          className="ml-auto grid size-7 place-items-center rounded-md hover:bg-[#1a2328] transition-colors shrink-0"
          style={{ color: '#748188' }}
        >
          {collapsed ? <ChevronsRight className="w-4 h-4" /> : <ChevronsLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto overflow-x-hidden">
        {!collapsed && <p className="px-3 pb-2 font-mono text-[9px] uppercase tracking-[0.18em] text-[#5f6d73]">Operación</p>}
        {navItems.map((item) => {
          const active = isActive(item.path)
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center gap-3 px-3 h-9 rounded-md text-[13px] font-semibold transition-all duration-150',
                active
                  ? 'bg-gradient-to-r from-[#c8753d]/15 to-transparent text-[#df9664]'
                  : 'text-[#748188] hover:text-[#aeb9be] hover:bg-[#131a1e]'
              )}
              style={active ? { boxShadow: 'inset 2px 0 0 #c8753d' } : undefined}
            >
              <item.icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.5} />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    variants={textVariants}
                    initial="collapsed"
                    animate="expanded"
                    exit="collapsed"
                    className="whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          )
        })}

        <div className="pt-1">
          <button
            onClick={() => setIaExpanded(!iaExpanded)}
            className={cn(
              'w-full flex items-center gap-3 px-3 h-9 rounded-md text-[13px] font-semibold transition-all duration-150',
              isIaActive
                ? 'bg-gradient-to-r from-[#c8753d]/15 to-transparent text-[#df9664]'
                : 'text-[#748188] hover:text-[#aeb9be] hover:bg-[#131a1e]'
            )}
            style={isIaActive ? { boxShadow: 'inset 2px 0 0 #c8753d' } : undefined}
          >
            <iaNavItem.icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.5} />
            <AnimatePresence>
              {!collapsed && (
                <>
                  <motion.span
                    variants={textVariants}
                    initial="collapsed"
                    animate="expanded"
                    exit="collapsed"
                    className="whitespace-nowrap flex-1 text-left"
                  >
                    {iaNavItem.label}
                  </motion.span>
                  <motion.div
                    variants={textVariants}
                    initial="collapsed"
                    animate="expanded"
                    exit="collapsed"
                    className="flex items-center gap-1.5"
                  >
                    {iaNavItem.badge && (
                      <span className="text-[9px] font-bold px-1 py-0.5 rounded" style={{ background: '#c8753d', color: '#090d0f' }}>
                        {iaNavItem.badge}
                      </span>
                    )}
                    <ChevronDown className={cn('w-3.5 h-3.5 transition-transform duration-200', showIaChildren && 'rotate-180')} />
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </button>

          <AnimatePresence>
            {showIaChildren && !collapsed && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden ml-2.5"
                style={{ borderLeft: '1px solid #2a353a' }}
              >
                <div className="py-1 pl-2 space-y-0.5">
                  {iaNavItem.children?.map((child) => {
                    const childActive = isActive(child.path)
                    return (
                      <Link
                        key={child.path}
                        to={child.path}
                        className={cn(
                          'flex items-center gap-2.5 px-3 h-7 rounded-md text-[12px] font-medium transition-all duration-150',
                          childActive
                            ? 'text-[#c8753d] bg-[rgba(200,117,61,0.06)]'
                            : 'text-[#748188] hover:text-[#aeb9be] hover:bg-[#131a1e]'
                        )}
                      >
                        <child.icon className="w-[15px] h-[15px] shrink-0" strokeWidth={1.5} />
                        <span className="whitespace-nowrap flex-1">{child.label}</span>
                        {child.badge && (
                          <span className="text-[9px] font-medium px-1 py-0.5 rounded" style={{ background: '#2a353a', color: '#aeb9be' }}>
                            {child.badge}
                          </span>
                        )}
                      </Link>
                    )
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>

      <div className="mx-2.5" style={{ borderTop: '1px solid #2a353a' }} />

      <div className="px-2.5 py-3 space-y-1 shrink-0">
        {!collapsed && <p className="px-3 pb-1 font-mono text-[9px] uppercase tracking-[0.18em] text-[#5f6d73]">Administración</p>}
        {bottomNavItems.map((item) => {
          const active = isActive(item.path)
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center gap-3 px-3 h-9 rounded-md text-[13px] font-semibold transition-all duration-150',
                active
                  ? 'bg-gradient-to-r from-[#c8753d]/15 to-transparent text-[#df9664]'
                  : 'text-[#748188] hover:text-[#aeb9be] hover:bg-[#131a1e]'
              )}
              style={active ? { boxShadow: 'inset 2px 0 0 #c8753d' } : undefined}
            >
              <item.icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.5} />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    variants={textVariants}
                    initial="collapsed"
                    animate="expanded"
                    exit="collapsed"
                    className="whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          )
        })}
        {(() => {
          const active = isActive(settingsNav.path)
          return (
            <Link
              to={settingsNav.path}
              className={cn(
                'flex items-center gap-3 px-3 h-9 rounded-md text-[13px] font-semibold transition-all duration-150',
                active
                  ? 'bg-gradient-to-r from-[#c8753d]/15 to-transparent text-[#df9664]'
                  : 'text-[#748188] hover:text-[#aeb9be] hover:bg-[#131a1e]'
              )}
              style={active ? { boxShadow: 'inset 2px 0 0 #c8753d' } : undefined}
            >
              <Settings className="w-[18px] h-[18px] shrink-0" strokeWidth={1.5} />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    variants={textVariants}
                    initial="collapsed"
                    animate="expanded"
                    exit="collapsed"
                    className="whitespace-nowrap"
                  >
                    {settingsNav.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          )
        })()}
      </div>
    </motion.aside>
  )
}
