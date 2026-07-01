import { useState, useCallback } from 'react'
import { Link, useLocation } from 'react-router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, FolderKanban, FileSpreadsheet, CalendarDays,
  ScanEye, Sparkles, SlidersHorizontal, FileBarChart, Settings,
  ChevronDown, ChevronsLeft, ChevronsRight, Pickaxe,
  FileSearch, BrainCircuit, Database, TrendingUp, Bot,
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
  { label: 'Proyectos', icon: FolderKanban, path: '/proyectos' },
  { label: 'Presupuesto', icon: FileSpreadsheet, path: '/presupuesto' },
  { label: 'Cronograma', icon: CalendarDays, path: '/cronograma' },
]

const iaNavItem: NavItem = {
  label: 'IA Mintral',
  icon: Bot,
  path: '/ai',
  badge: 'NUEVO',
  children: [
    { label: 'Parse', icon: FileSearch, path: '/ai/parse', badge: 'RAG' },
    { label: 'APU', icon: BrainCircuit, path: '/ai/apu' },
    { label: 'Memoria', icon: Database, path: '/ai/memory' },
    { label: 'Predict', icon: TrendingUp, path: '/ai/predict', badge: 'MC' },
  ],
}

const bottomNavItems: NavItem[] = [
  { label: 'IA Pliegos', icon: ScanEye, path: '/ia/pliegos' },
  { label: 'IA APUs', icon: Sparkles, path: '/ia/apus' },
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
      className="fixed left-0 top-0 h-screen z-40 flex flex-col overflow-hidden"
      style={{
        background: '#0a0a0a',
        borderRight: '1px solid #1f1f1f',
      }}
    >
      <div className="h-14 flex items-center px-4 shrink-0" style={{ borderBottom: '1px solid #1f1f1f' }}>
        <Link to="/" className="flex items-center gap-2.5 min-w-0 overflow-hidden">
          <Pickaxe className="w-5 h-5 shrink-0" style={{ color: '#d4a373' }} strokeWidth={1.5} />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                variants={textVariants}
                initial="collapsed"
                animate="expanded"
                exit="collapsed"
                className="font-semibold text-[15px] tracking-tight whitespace-nowrap"
                style={{ color: '#ededed' }}
              >
                Mintral
              </motion.span>
            )}
          </AnimatePresence>
        </Link>
        <button
          onClick={onToggle}
          className="ml-auto p-1 rounded-md hover:bg-[#171717] transition-colors shrink-0"
          style={{ color: '#666666' }}
        >
          {collapsed ? <ChevronsRight className="w-4 h-4" /> : <ChevronsLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto overflow-x-hidden">
        {navItems.map((item) => {
          const active = isActive(item.path)
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center gap-3 px-3 h-8 rounded-lg text-[13px] font-medium transition-all duration-150',
                active
                  ? 'bg-[rgba(212,163,115,0.08)] text-[#d4a373]'
                  : 'text-[#666666] hover:text-[#a1a1a1] hover:bg-[#111111]'
              )}
              style={active ? { borderLeft: '2px solid #d4a373' } : undefined}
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
              'w-full flex items-center gap-3 px-3 h-8 rounded-lg text-[13px] font-medium transition-all duration-150',
              isIaActive
                ? 'bg-[rgba(212,163,115,0.08)] text-[#d4a373]'
                : 'text-[#666666] hover:text-[#a1a1a1] hover:bg-[#111111]'
            )}
            style={isIaActive ? { borderLeft: '2px solid #d4a373' } : undefined}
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
                      <span className="text-[9px] font-bold px-1 py-0.5 rounded" style={{ background: '#d4a373', color: '#0a0a0a' }}>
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
                style={{ borderLeft: '1px solid #1f1f1f' }}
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
                            ? 'text-[#d4a373] bg-[rgba(212,163,115,0.06)]'
                            : 'text-[#666666] hover:text-[#a1a1a1] hover:bg-[#111111]'
                        )}
                      >
                        <child.icon className="w-[15px] h-[15px] shrink-0" strokeWidth={1.5} />
                        <span className="whitespace-nowrap flex-1">{child.label}</span>
                        {child.badge && (
                          <span className="text-[9px] font-medium px-1 py-0.5 rounded" style={{ background: '#1f1f1f', color: '#a1a1a1' }}>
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

      <div className="mx-2.5" style={{ borderTop: '1px solid #1f1f1f' }} />

      <div className="px-2.5 py-2 space-y-0.5 shrink-0">
        {bottomNavItems.map((item) => {
          const active = isActive(item.path)
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center gap-3 px-3 h-8 rounded-lg text-[13px] font-medium transition-all duration-150',
                active
                  ? 'bg-[rgba(212,163,115,0.08)] text-[#d4a373]'
                  : 'text-[#666666] hover:text-[#a1a1a1] hover:bg-[#111111]'
              )}
              style={active ? { borderLeft: '2px solid #d4a373' } : undefined}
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
                'flex items-center gap-3 px-3 h-8 rounded-lg text-[13px] font-medium transition-all duration-150',
                active
                  ? 'bg-[rgba(212,163,115,0.08)] text-[#d4a373]'
                  : 'text-[#666666] hover:text-[#a1a1a1] hover:bg-[#111111]'
              )}
              style={active ? { borderLeft: '2px solid #d4a373' } : undefined}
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
