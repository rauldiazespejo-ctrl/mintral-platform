import { useState, useCallback, useMemo } from 'react'
import { Link } from 'react-router'
import { motion } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'
import { trpc } from '@/lib/trpc'
import {
  FileSpreadsheet,
  Banknote,
  Target,
  AlertTriangle,
  TrendingUp,
  Plus,
  FilePlus,
  ScanEye,
  Bell,
  ArrowRight,
  ChevronRight,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts'
import { useCountUp, useInView } from '@/hooks/useCountUp'
import { cn } from '@/lib/utils'

/* ─── easing ─── */
const enterEase = [0.16, 1, 0.3, 1] as [number, number, number, number]

/* ─── Animation wrapper ─── */
function FadeIn({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay, ease: enterEase }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/* ═══════════════════════════════════════════════════════════
MOCK DATA (for charts without dedicated endpoints)
════════════════════════════════════════════════════════════ */

const budgetEvolutionData = [
  { month: 'Ene', enviados: 3200, ganados: 1800 },
  { month: 'Feb', enviados: 4100, ganados: 2400 },
  { month: 'Mar', enviados: 3800, ganados: 2100 },
  { month: 'Abr', enviados: 5200, ganados: 3100 },
  { month: 'May', enviados: 4900, ganados: 2800 },
  { month: 'Jun', enviados: 6100, ganados: 3900 },
  { month: 'Jul', enviados: 5800, ganados: 3600 },
  { month: 'Ago', enviados: 7200, ganados: 4500 },
  { month: 'Sep', enviados: 6900, ganados: 4200 },
  { month: 'Oct', enviados: 8100, ganados: 5100 },
  { month: 'Nov', enviados: 8600, ganados: 5400 },
  { month: 'Dic', enviados: 12450, ganados: 7800 },
]

const budgetTypeData = [
  { name: 'Minería Superficie', value: 42, color: '#d4a373' },
  { name: 'Minería Subterránea', value: 31, color: '#3b82f6' },
  { name: 'Industrial', value: 18, color: '#10b981' },
  { name: 'Infraestructura', value: 9, color: '#8b5cf6' },
]

const estVsRealData = [
  { proyecto: 'Chuqui Fase IV', estimado: 4200, real: 3890 },
  { proyecto: 'Escondida NM', estimado: 5100, real: 5480 },
  { proyecto: 'Los Pelambres', estimado: 2800, real: 2650 },
  { proyecto: 'El Teniente', estimado: 3900, real: 4210 },
  { proyecto: 'Andacollo', estimado: 1500, real: 1380 },
  { proyecto: 'Candelaria', estimado: 6200, real: 6010 },
]

/* ═══════════════════════════════════════════════════════════
STATUS MAPPING (DB → Display)
════════════════════════════════════════════════════════════ */

const STATUS_MAP: Record<string, string> = {
  borrador: 'Borrador',
  en_revision: 'En Revisión',
  enviado: 'Enviado',
  ganado: 'Ganado',
  perdido: 'Perdido',
  archivado: 'Archivado',
}

const TYPE_MAP: Record<string, string> = {
  superficie: 'Minería Superficie',
  subterranea: 'Minería Subterránea',
  industrial: 'Industrial',
  obra_civil: 'Infraestructura',
}

/* ═══════════════════════════════════════════════════════════
HELPERS
════════════════════════════════════════════════════════════ */

function formatCLP(amount: number): string {
  return `$ ${amount.toLocaleString('es-CL')}`
}

function parseMonto(montoTotal: string | null | undefined): number {
  if (!montoTotal) return 0
  return parseFloat(montoTotal.replace(/\./g, '')) || 0
}

function getStatusBadgeClass(status: string) {
  switch (status) {
    case 'Ganado': return 'bg-success-bg text-success'
    case 'Enviado': return 'bg-[#d4a373]/15 text-[#d4a373]'
    case 'En Revisión': return 'bg-warning-bg text-warning'
    case 'Borrador': return 'bg-info-bg text-info'
    case 'Perdido': return 'bg-error-bg text-error'
    default: return 'bg-[#111111] text-[#a1a1a1]'
  }
}

function getAlertSeverityClasses(severity: string) {
  switch (severity) {
    case 'critical': return { border: 'border-l-error', badge: 'bg-error-bg text-error', dot: 'bg-error' }
    case 'warning': return { border: 'border-l-warning', badge: 'bg-warning-bg text-warning', dot: 'bg-warning' }
    case 'info': return { border: 'border-l-info', badge: 'bg-info-bg text-info', dot: 'bg-info' }
    default: return { border: 'border-l-[#1a1a1a]', badge: 'bg-[#111111] text-[#a1a1a1]', dot: 'bg-[#666666]' }
  }
}

function getActivityDotColor(type: string) {
  switch (type) {
    case 'created': return 'bg-info'
    case 'updated': return 'bg-warning'
    case 'sent': return 'bg-[#d4a373]'
    case 'won': return 'bg-success'
    case 'alert': return 'bg-error'
    default: return 'bg-[#666666]'
  }
}

function formatRelativeTime(date: Date | string): string {
  const now = Date.now()
  const then = typeof date === 'string' ? new Date(date).getTime() : date.getTime()
  const diffMs = now - then
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return 'hace unos segundos'
  if (diffMin < 60) return `hace ${diffMin} min`
  const diffHrs = Math.floor(diffMin / 60)
  if (diffHrs < 24) return `hace ${diffHrs} hora${diffHrs === 1 ? '' : 's'}`
  const diffDays = Math.floor(diffHrs / 24)
  if (diffDays < 30) return `hace ${diffDays} día${diffDays === 1 ? '' : 's'}`
  return `hace ${Math.floor(diffDays / 30)} mes`
}

/* ─── Custom Recharts Tooltip ─── */
function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload || !payload.length) return null
  return (
    <div className="bg-[#171717] border-[#1f1f1f] rounded-lg px-3 py-2.5 shadow-lg">
      <p className="text-caption text-[#666666] mb-1.5">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2 text-body-sm">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-[#a1a1a1]">{entry.name}:</span>
          <span className="font-mono text-[#ededed]">
            $ {entry.value.toLocaleString('es-CL')}M
          </span>
        </div>
      ))}
    </div>
  )
}

/* ─── KPI Card ─── */
function KPICard({
  icon: Icon,
  iconBg,
  iconColor,
  label,
  displayValue,
  trend,
  trendColor,
  trendIcon: TrendIcon = TrendingUp,
  children,
  delay = 0,
}: {
  icon: React.ElementType
  iconBg: string
  iconColor: string
  label: string
  displayValue: string
  trend: string
  trendColor: string
  trendIcon?: React.ElementType
  children?: React.ReactNode
  delay?: number
}) {
  return (
    <FadeIn delay={delay}>
      <motion.div
        whileHover={{ y: -2, boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}
        transition={{ duration: 0.2 }}
        className="dashboard-card h-full"
      >
        <div className="flex items-start justify-between mb-4">
          <div className={cn('w-10 h-10 rounded-full flex items-center justify-center', iconBg)}>
            <Icon className={cn('w-5 h-5', iconColor)} strokeWidth={1.5} />
          </div>
        </div>
        <p className="text-overline text-[#666666] uppercase tracking-widest mb-1.5">{label}</p>
        <p className="text-mono-lg text-[#ededed] font-mono mb-1">{displayValue}</p>
        <div className="flex items-center gap-1.5">
          <TrendIcon className={cn('w-3.5 h-3.5', trendColor)} strokeWidth={2} />
          <span className={cn('text-caption font-medium', trendColor)}>{trend}</span>
        </div>
        {children && <div className="mt-3">{children}</div>}
      </motion.div>
    </FadeIn>
  )
}

/* ═══════════════════════════════════════════════════════════
MAIN PAGE
════════════════════════════════════════════════════════════ */

export default function Home() {
  const [timeRange, setTimeRange] = useState<'3M' | '6M' | '12M' | 'TODO'>('12M')
  const [alertFilter, setAlertFilter] = useState<'Todas' | 'Críticas' | 'Advertencias'>('Todas')
  const { ref: kpiRef, isInView } = useInView()
  const { user } = useAuth()

  /* ─── REAL DATA QUERIES ─── */
  const { data: stats } = trpc.projects.stats.useQuery(undefined, {
    staleTime: 1000 * 60 * 2,
  })
  const { data: projects } = trpc.projects.list.useQuery(undefined, {
    staleTime: 1000 * 60 * 2,
  })
  const { data: alerts } = trpc.alerts.list.useQuery(undefined, {
    staleTime: 1000 * 60 * 2,
  })
  const { data: activities } = trpc.activities.list.useQuery(undefined, {
    staleTime: 1000 * 60 * 2,
  })
  const { data: ping } = trpc.ping.useQuery(undefined, {
    staleTime: 1000 * 60 * 5,
  })

  const userName = user?.name || 'Usuario'
  const currentDate = useMemo(
    () => new Date().toLocaleDateString('es-CL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    []
  )

  /* ─── Filtered Alerts ─── */
  const filteredAlerts = useMemo(() => {
    if (!alerts) return []
    const list = alertFilter === 'Todas'
      ? alerts
      : alertFilter === 'Críticas'
        ? alerts.filter(a => a.severity === 'alta')
        : alerts.filter(a => a.severity === 'media')
    return list
  }, [alerts, alertFilter])

  /* ─── Active alerts count (critical + warning) ─── */
  const activeAlertCount = useMemo(() => {
    if (!alerts) return 0
    return alerts.filter(a => a.severity === 'alta' || a.severity === 'media').length
  }, [alerts])

  /* ─── Count-up animated KPI values ─── */
  const budgetCount = useCountUp({ end: stats?.totalPresupuestos ?? 0, enabled: isInView, suffix: '' })
  const bidAmount = useCountUp({ end: stats?.totalMonto ?? 0, enabled: isInView, prefix: '$ ' })
  const winRate = useCountUp({ end: stats?.tasaGanancia ?? 0, enabled: isInView, decimals: 1, suffix: '%' })
  const alertCount = useCountUp({ end: activeAlertCount, enabled: isInView, suffix: '' })

  /* ─── Project Status Data (for stacked bar) ─── */
  const projectStatusData = useMemo(() => {
    if (!projects) return [
      { status: 'Borrador', count: 0, color: '#3b82f6' },
      { status: 'En Revisión', count: 0, color: '#d4a373' },
      { status: 'Enviado', count: 0, color: '#d4a373' },
      { status: 'Ganado', count: 0, color: '#10b981' },
      { status: 'Perdido', count: 0, color: '#ef4444' },
    ]
    const groups: Record<string, number> = {}
    projects.forEach(p => {
      const displayStatus = STATUS_MAP[p.status] || p.status
      groups[displayStatus] = (groups[displayStatus] || 0) + 1
    })
    const statusOrder = ['Borrador', 'En Revisión', 'Enviado', 'Ganado', 'Perdido']
    const colors: Record<string, string> = {
      Borrador: '#3b82f6',
      'En Revisión': '#d4a373',
      Enviado: '#d4a373',
      Ganado: '#10b981',
      Perdido: '#ef4444',
    }
    return statusOrder.map(s => ({
      status: s,
      count: groups[s] || 0,
      color: colors[s],
    }))
  }, [projects])

  const totalProjects = useMemo(() => {
    if (!projects) return 0
    return projects.length
  }, [projects])

  /* ─── Active Projects (for table, only non-archived) ─── */
  const activeProjectsData = useMemo(() => {
    if (!projects) return []
    return projects
      .filter(p => p.status !== 'archivado')
      .slice(0, 5)
      .map((p, idx) => ({
        id: p.id ?? idx,
        name: p.name,
        client: p.client || '—',
        type: TYPE_MAP[p.type] || p.type,
        status: STATUS_MAP[p.status] || p.status,
        monto: parseMonto(p.montoTotal),
        limite: p.fechaLimite ? new Date(p.fechaLimite).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—',
      }))
  }, [projects])

  /* ─── Recent Activity ─── */
  const activityData = useMemo(() => {
    if (!activities) return []
    return activities.slice(0, 7).map((a, idx) => ({
      id: a.id ?? idx,
      action: a.action || a.description || 'Actividad',
      target: a.description || '',
      time: formatRelativeTime(a.createdAt),
      type: 'updated',
    }))
  }, [activities])

  /* ─── Price Alerts (for KPI card mini list) ─── */
  const priceAlertsData = useMemo(() => {
    if (!alerts) return []
    return alerts.map((a, idx) => ({
      id: a.id ?? idx,
      severity: (a.severity === 'alta' ? 'critical' : a.severity === 'media' ? 'warning' : 'info') as 'critical' | 'warning' | 'info',
      title: a.resourceName,
      description: a.message || '',
      oldPrice: a.previousPrice ? `$ ${Number(a.previousPrice).toLocaleString('es-CL')}` : '',
      newPrice: a.currentPrice ? `$ ${Number(a.currentPrice).toLocaleString('es-CL')}` : '',
      time: formatRelativeTime(a.createdAt),
    }))
  }, [alerts])

  const getFilteredEvolutionData = useCallback(() => {
    switch (timeRange) {
      case '3M': return budgetEvolutionData.slice(-3)
      case '6M': return budgetEvolutionData.slice(-6)
      case '12M': return budgetEvolutionData
      case 'TODO': return budgetEvolutionData
      default: return budgetEvolutionData
    }
  }, [timeRange])

  return (
    <div className="space-y-4 md:space-y-6">
      {/* ─── Section 1: Hero Banner ─── */}
      <FadeIn>
        <div className="relative rounded-xl overflow-hidden border-[#1f1f1f]">
          {/* Background pattern */}
          <div
            className="absolute inset-0 opacity-5 pointer-events-none"
            style={{ backgroundImage: 'url(/hero-pattern.svg)', backgroundRepeat: 'repeat' }}
          />
          <div className="absolute inset-0 pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 md:gap-6 p-4 md:p-7 lg:px-8">
            <div>
              <p className="text-overline text-[#d4a373] uppercase tracking-widest mb-2">
                Panel de Control
              </p>
              <h1 className="text-display text-[#ededed] mb-2">
                Bienvenido, {userName}!
              </h1>
              <p className="text-body text-[#a1a1a1]">
                {currentDate.charAt(0).toUpperCase() + currentDate.slice(1)}
              </p>
              <p className="text-body-sm text-[#a1a1a1] mt-1">
                Tienes {stats?.totalPresupuestos ?? 0} presupuestos activos y {stats?.enRevision ?? 0} en revisión.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/proyectos"
                className="inline-flex items-center gap-2 text-white px-5 py-2.5 rounded-lg text-body font-semibold hover:opacity-90 transition-all duration-200"
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                Nuevo Proyecto
              </Link>
              <Link
                to="/presupuesto"
                className="inline-flex items-center gap-2 bg-[#171717] text-[#ededed] border-[#1f1f1f] px-5 py-2.5 rounded-lg text-body font-medium hover:bg-[#111111] transition-all duration-200"
              >
                <FilePlus className="w-4 h-4" strokeWidth={1.5} />
                Nuevo Presupuesto
              </Link>
              <Link
                to="/ia/pliegos"
                className="inline-flex items-center gap-2 bg-[#171717] text-[#ededed] border-[#1f1f1f] px-5 py-2.5 rounded-lg text-body font-medium hover:bg-[#111111] transition-all duration-200"
              >
                <ScanEye className="w-4 h-4" strokeWidth={1.5} />
                Analizar Pliego
              </Link>
            </div>
          </div>
        </div>
      </FadeIn>

      {/* ─── Section 2: KPI Cards ─── */}
      <div ref={kpiRef} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6">
        <KPICard
          icon={FileSpreadsheet}
          iconBg="bg-[#d4a373]/15"
          iconColor="text-[#d4a373]"
          label="Presupuestos Activos"
          displayValue={budgetCount}
          trend="+3 este mes"
          trendColor="text-success"
          delay={0}
        >
          {/* Mini sparkline */}
          <div className="h-8 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={[{ v: 18 }, { v: 20 }, { v: 19 }, { v: 21 }, { v: 22 }, { v: 24 }, { v: stats?.totalPresupuestos || 24 }]}>
                <defs>
                  <linearGradient id="sparkAmber" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#d4a373" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#d4a373" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="v" stroke="#d4a373" strokeWidth={1.5} fill="url(#sparkAmber)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </KPICard>

        <KPICard
          icon={Banknote}
          iconBg="bg-[#d4a373]/15"
          iconColor="text-[#d4a373]"
          label="Monto en Licitaciones"
          displayValue={bidAmount}
          trend="+18% vs mes anterior"
          trendColor="text-success"
          delay={0.05}
        >
          <div className="h-8 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={[{ v: 8200 }, { v: 9100 }, { v: 10500 }, { v: 9800 }, { v: 11200 }, { v: 12450 }]}
              >
                <defs>
                  <linearGradient id="sparkAmber2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#d4a373" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#d4a373" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="v" stroke="#d4a373" strokeWidth={1.5} fill="url(#sparkAmber2)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </KPICard>

        <KPICard
          icon={Target}
          iconBg="bg-chart-blue/15"
          iconColor="text-chart-blue"
          label="Tasa de Ganancia"
          displayValue={winRate}
          trend="+2.1% vs año pasado"
          trendColor="text-success"
          delay={0.1}
        >
          <div className="w-full h-1 bg-[#111111] rounded-full mt-3 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${stats?.tasaGanancia ?? 34.2}%` }}
              transition={{ duration: 1, delay: 0.3, ease: enterEase }}
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, #3b82f6, #d4a373)' }}
            />
          </div>
        </KPICard>

        <KPICard
          icon={AlertTriangle}
          iconBg="bg-chart-red/15"
          iconColor="text-chart-red"
          label="Alertas Activas"
          displayValue={alertCount}
          trend="2 requieren atención"
          trendColor="text-warning"
          trendIcon={AlertTriangle}
          delay={0.15}
        >
          <div className="flex flex-col gap-1 mt-2">
            {priceAlertsData.slice(0, 2).map((alert) => (
              <div key={alert.id} className="flex items-center gap-2 text-caption truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-error shrink-0" />
                <span className="text-[#a1a1a1] truncate">{alert.title}</span>
              </div>
            ))}
          </div>
        </KPICard>
      </div>

      {/* ─── Section 3+4: Budget Evolution + Distribution ─── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 md:gap-6">
        {/* Budget Evolution */}
        <FadeIn delay={0.1} className="xl:col-span-8">
          <div className="dashboard-card">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-h2 text-[#ededed]">Evolución de Presupuestos</h2>
                <p className="text-caption text-[#666666] mt-1">Últimos 12 meses</p>
              </div>
              <div className="flex items-center gap-1 bg-[#0a0a0a] rounded-lg p-1">
                {(['3M', '6M', '12M', 'TODO'] as const).map((range) => (
                  <button
                    key={range}
                    onClick={() => setTimeRange(range)}
                    className={cn(
                      'px-3 py-1.5 rounded-md text-caption font-medium transition-all',
                      timeRange === range
                        ? 'bg-[#171717] text-[#d4a373] border-b-2 border-[#d4a373]'
                        : 'text-[#a1a1a1] hover:text-[#ededed] hover:bg-[#171717]'
                    )}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={getFilteredEvolutionData()} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="areaAmber" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#d4a373" stopOpacity={0.15} />
                      <stop offset="100%" stopColor="#d4a373" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="areaEmerald" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.15} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="#171717" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#5a6d8a' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#5a6d8a' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${(v / 1000).toFixed(0)}M`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="enviados"
                    name="Presupuestos Enviados"
                    stroke="#d4a373"
                    strokeWidth={2}
                    fill="url(#areaAmber)"
                  />
                  <Area
                    type="monotone"
                    dataKey="ganados"
                    name="Presupuestos Ganados"
                    stroke="#10b981"
                    strokeWidth={2}
                    fill="url(#areaEmerald)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {/* Custom Legend */}
            <div className="flex items-center justify-center gap-4 md:gap-6 mt-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-chart-amber" />
                <span className="text-caption text-[#a1a1a1]">Presupuestos Enviados</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-chart-emerald" />
                <span className="text-caption text-[#a1a1a1]">Presupuestos Ganados</span>
              </div>
            </div>
          </div>
        </FadeIn>

        {/* Budget Distribution (Donut) */}
        <FadeIn delay={0.15} className="xl:col-span-4">
          <div className="dashboard-card">
            <div className="mb-4">
              <h2 className="text-h2 text-[#ededed]">Por Tipo de Faena</h2>
              <p className="text-caption text-[#666666] mt-1">Distribución actual</p>
            </div>
            <div className="h-[200px] relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={budgetTypeData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                  >
                    {budgetTypeData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              {/* Center label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-mono-lg text-[#ededed] font-mono">{totalProjects}</span>
                <span className="text-caption text-[#666666]">proyectos</span>
              </div>
            </div>
            {/* Legend */}
            <div className="space-y-2.5 mt-4">
              {budgetTypeData.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-body-sm text-[#a1a1a1]">{item.name}</span>
                  </div>
                  <span className="text-body-sm font-mono text-[#ededed]">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </FadeIn>
      </div>

      {/* ─── Section 5+6: Est vs Real + Project Status ─── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 md:gap-6">
        {/* Est. vs Real */}
        <FadeIn delay={0.1} className="xl:col-span-8">
          <div className="dashboard-card">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-h2 text-[#ededed]">Costos Estimados vs Reales</h2>
                <p className="text-caption text-[#666666] mt-1">Proyectos finalizados últimos 6 meses</p>
              </div>
              <button className="flex items-center gap-2 bg-[#0a0a0a] border-[#1f1f1f] px-3 py-1.5 rounded-lg text-body-sm text-[#a1a1a1] hover:bg-[#171717] transition-colors">
                Todos los proyectos
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={estVsRealData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }} barGap={4}>
                  <CartesianGrid strokeDasharray="4 4" stroke="#171717" vertical={false} />
                  <XAxis dataKey="proyecto" tick={{ fontSize: 11, fill: '#5a6d8a' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#5a6d8a' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${(v / 1000).toFixed(0)}M`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    iconSize={8}
                    formatter={(value: string) => <span className="text-caption text-[#a1a1a1] ml-1">{value}</span>}
                  />
                  <Bar dataKey="estimado" name="Estimado" fill="#2d3d66" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="real" name="Real" fill="#d4a373" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </FadeIn>

        {/* Project Status */}
        <FadeIn delay={0.15} className="xl:col-span-4">
          <div className="dashboard-card">
            <div className="mb-4">
              <h2 className="text-h2 text-[#ededed]">Estado de Proyectos</h2>
              <p className="text-caption text-[#666666] mt-1">Resumen general</p>
            </div>
            {/* Stacked bar */}
            <div className="h-10 rounded-full overflow-hidden flex mb-5">
              {projectStatusData.map((item, i) => (
                <motion.div
                  key={item.status}
                  initial={{ width: 0 }}
                  animate={{ width: `${totalProjects > 0 ? (item.count / totalProjects) * 100 : 0}%` }}
                  transition={{ duration: 0.5, delay: i * 0.08, ease: enterEase }}
                  className="h-full first:rounded-l-full last:rounded-r-full"
                  style={{ backgroundColor: item.color }}
                />
              ))}
            </div>
            {/* Legend */}
            <div className="space-y-3">
              {projectStatusData.map((item) => (
                <div key={item.status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-body-sm text-[#a1a1a1]">{item.status}</span>
                  </div>
                  <span className="text-body-sm font-mono font-medium text-[#ededed] bg-[#171717] px-2 py-0.5 rounded-md">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t-[#1f1f1f]">
              <p className="text-body-sm text-[#666666] text-center">{totalProjects} proyectos en total</p>
            </div>
          </div>
        </FadeIn>
      </div>

      {/* ─── Section 7: Price Alerts ─── */}
      <FadeIn delay={0.1}>
        <div className="dashboard-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Bell className="w-5 h-5 text-[#ededed]" strokeWidth={1.5} />
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-error rounded-full" />
              </div>
              <h2 className="text-h2 text-[#ededed]">Alertas de Precios</h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 bg-[#0a0a0a] rounded-lg p-1">
                {(['Todas', 'Críticas', 'Advertencias'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setAlertFilter(filter)}
                    className={cn(
                      'px-3 py-1.5 rounded-md text-caption font-medium transition-all',
                      alertFilter === filter
                        ? 'bg-[#171717] text-[#d4a373]'
                        : 'text-[#a1a1a1] hover:text-[#ededed] hover:bg-[#171717]'
                    )}
                  >
                    {filter}
                  </button>
                ))}
              </div>
              <button className="text-caption text-[#d4a373] hover:text-[#d4a373]-light flex items-center gap-1 transition-colors">
                Ver todas <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Scrollable alert cards */}
          <div className="flex gap-4 overflow-x-auto pb-2 -mx-2 px-2 snap-x">
            {filteredAlerts.map((alert, i) => {
              const classes = getAlertSeverityClasses(alert.severity)
              return (
                <motion.div
                  key={alert.id}
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.08, ease: enterEase }}
                  whileHover={{ y: -2, boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}
                  className={cn(
                    'flex-shrink-0 w-[280px] bg-[#0a0a0a] border-[#1f1f1f] rounded-lg p-4 border-l-[3px] snap-start transition-all duration-200',
                    classes.border
                  )}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <span className={cn('badge-default', classes.badge)}>
                      {alert.severity === 'alta' ? 'Crítica' : alert.severity === 'media' ? 'Advertencia' : 'Info'}
                    </span>
                    <span className="text-caption text-[#666666]">{formatRelativeTime(alert.createdAt)}</span>
                  </div>
                  <p className="text-body-sm font-medium text-[#ededed] mb-1">{alert.resourceName}</p>
                  <p className="text-caption text-[#a1a1a1] mb-3">{alert.message}</p>
                  <div className="flex items-center gap-2 mb-2.5">
                    <span className="font-mono text-caption text-[#666666] line-through">{alert.previousPrice}</span>
                    <ArrowRight className="w-3 h-3 text-[#666666]" />
                    <span className="font-mono text-caption text-error font-medium">{alert.currentPrice}</span>
                  </div>
                  <button className="text-caption text-[#d4a373] hover:text-[#d4a373]-light flex items-center gap-1 transition-colors">
                    Ver detalle <ArrowRight className="w-3 h-3" />
                  </button>
                </motion.div>
              )
            })}
          </div>
        </div>
      </FadeIn>

      {/* ─── Section 8+9: Projects Table + Activity Timeline ─── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 md:gap-6">
        {/* Active Projects Table */}
        <FadeIn delay={0.1} className="xl:col-span-8">
          <div className="dashboard-card">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-h2 text-[#ededed]">Proyectos Activos</h2>
              <Link
                to="/proyectos"
                className="text-caption text-[#d4a373] hover:text-[#d4a373]-light flex items-center gap-1 transition-colors"
              >
                Ver todos <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-[#111111] border-b-[#1f1f1f]">
                    <th className="text-left text-overline text-[#666666] uppercase tracking-widest px-4 py-3 font-semibold">
                      Proyecto
                    </th>
                    <th className="text-left text-overline text-[#666666] uppercase tracking-widest px-4 py-3 font-semibold w-[120px]">
                      Tipo
                    </th>
                    <th className="text-left text-overline text-[#666666] uppercase tracking-widest px-4 py-3 font-semibold w-[100px]">
                      Estado
                    </th>
                    <th className="text-right text-overline text-[#666666] uppercase tracking-widest px-4 py-3 font-semibold w-[140px]">
                      Monto
                    </th>
                    <th className="text-right text-overline text-[#666666] uppercase tracking-widest px-4 py-3 font-semibold w-[100px]">
                      Límite
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {activeProjectsData.map((project, i) => (
                    <motion.tr
                      key={project.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: i * 0.04, ease: enterEase }}
                      className="border-b border-[#1f1f1f] last:border-0 hover:bg-[#171717] transition-colors cursor-pointer group"
                    >
                      <td className="px-4 py-3">
                        <div>
                          <p className="text-body-sm font-medium text-[#ededed] group-hover:text-[#d4a373] transition-colors">
                            {project.name}
                          </p>
                          <p className="text-caption text-[#666666]">{project.client}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-body-sm text-[#a1a1a1]">{project.type}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('inline-block text-caption font-semibold uppercase px-2.5 py-1 rounded-md', getStatusBadgeClass(project.status))}>
                          {project.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-mono text-body-sm text-[#ededed]">
                          {formatCLP(project.monto)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="text-caption text-[#666666]">{project.limite}</span>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </FadeIn>

        {/* Recent Activity Timeline */}
        <FadeIn delay={0.15} className="xl:col-span-4">
          <div className="dashboard-card">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-h2 text-[#ededed]">Actividad Reciente</h2>
              <button className="text-caption text-[#d4a373] hover:text-[#d4a373]-light flex items-center gap-1 transition-colors">
                Ver todo <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-0">
              {activityData.map((item, i) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2, delay: i * 0.08, ease: enterEase }}
                  className="flex gap-3.5 relative"
                >
                  {/* Timeline line */}
                  {i < activityData.length - 1 && (
                    <div className="absolute left-[3px] top-5 bottom-0 w-px bg-[#111111]" />
                  )}
                  {/* Dot */}
                  <div className={cn('w-2 h-2 rounded-full mt-2 shrink-0', getActivityDotColor(item.type))} />
                  {/* Content */}
                  <div className={cn('pb-5', i === activityData.length - 1 && 'pb-0')}>
                    <p className="text-body-sm text-[#ededed]">{item.action}</p>
                    <p className="text-caption text-[#a1a1a1] mt-0.5">{item.target}</p>
                    <p className="text-caption text-[#666666] mt-1">{item.time}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </FadeIn>
      </div>
    </div>
  )
}
