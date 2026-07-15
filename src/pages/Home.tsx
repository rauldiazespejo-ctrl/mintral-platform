import { useState, useCallback, useMemo } from 'react'
import { Link } from 'react-router'
import { motion } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'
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
 MOCK DATA
 ═══════════════════════════════════════════════════════════ */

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

const projectStatusData = [
 { status: 'Borrador', count: 8, color: '#3b82f6' },
 { status: 'En Revisión', count: 5, color: '#d4a373' },
 { status: 'Enviado', count: 12, color: '#d4a373' },
 { status: 'Ganado', count: 15, color: '#10b981' },
 { status: 'Perdido', count: 4, color: '#ef4444' },
]

const priceAlertsData = [
 {
 id: 1,
 severity: 'critical' as const,
 title: 'Cemento Portland',
 description: 'Precio aumentó 23% vs cuadro histórico',
 oldPrice: '$ 45.200',
 newPrice: '$ 55.600',
 time: 'hace 35 min',
 },
 {
 id: 2,
 severity: 'critical' as const,
 title: 'Acero de Refuerzo',
 description: 'Precio subió 18% en último trimestre',
 oldPrice: '$ 890.000',
 newPrice: '$ 1.050.000',
 time: 'hace 1 hora',
 },
 {
 id: 3,
 severity: 'warning' as const,
 title: 'Combustible Diesel',
 description: 'Aumento de 8% detectado',
 oldPrice: '$ 1.180',
 newPrice: '$ 1.274',
 time: 'hace 2 horas',
 },
 {
 id: 4,
 severity: 'warning' as const,
 title: 'Explosivos ANFO',
 description: 'Precio varió 12% respecto a mes anterior',
 oldPrice: '$ 520.000',
 newPrice: '$ 582.400',
 time: 'hace 3 horas',
 },
 {
 id: 5,
 severity: 'info' as const,
 title: 'Malla de Shotcrete',
 description: 'Precio estable con ligera tendencia al alza',
 oldPrice: '$ 12.400',
 newPrice: '$ 12.750',
 time: 'hace 5 horas',
 },
 {
 id: 6,
 severity: 'info' as const,
 title: 'Tubería HDPE',
 description: 'Aumento de 5% en precio de referencia',
 oldPrice: '$ 85.300',
 newPrice: '$ 89.565',
 time: 'hace 6 horas',
 },
]

const activeProjectsData = [
 {
 id: 1,
 name: 'Chuquicamata Fase IV',
 client: 'Codelco',
 type: 'Minería Superficie',
 status: 'Enviado',
 monto: 8450000000,
 limite: '2025-02-15',
 },
 {
 id: 2,
 name: 'Escondida Nueva Mina',
 client: 'BHP Billiton',
 type: 'Minería Superficie',
 status: 'En Revisión',
 monto: 12300000000,
 limite: '2025-03-01',
 },
 {
 id: 3,
 name: 'El Teniente Subterráneo',
 client: 'Codelco',
 type: 'Minería Subterránea',
 status: 'Borrador',
 monto: 5670000000,
 limite: '2025-01-30',
 },
 {
 id: 4,
 name: 'Los Pelambres Expansión',
 client: 'Antofagasta Minerals',
 type: 'Minería Superficie',
 status: 'Ganado',
 monto: 9200000000,
 limite: '2025-01-20',
 },
 {
 id: 5,
 name: 'Andacollo Gold Project',
 client: 'Teck Resources',
 type: 'Industrial',
 status: 'Borrador',
 monto: 2340000000,
 limite: '2025-02-28',
 },
]

const activityData = [
 {
 id: 1,
 action: 'Presupuesto enviado',
 target: 'Proyecto Chuquicamata Fase IV',
 time: 'hace 35 min',
 type: 'sent',
 },
 {
 id: 2,
 action: 'Alerta de precio: Cemento',
 target: '+15% vs histórico',
 time: 'hace 2 horas',
 type: 'alert',
 },
 {
 id: 3,
 action: 'APU generado con IA',
 target: 'Excavación zanja terreno rocoso',
 time: 'hace 4 horas',
 type: 'updated',
 },
 {
 id: 4,
 action: 'Proyecto creado',
 target: 'Escondida Nueva Mina',
 time: 'hace 6 horas',
 type: 'created',
 },
 {
 id: 5,
 action: 'Presupuesto aprobado',
 target: 'Minera Los Pelambres',
 time: 'hace 1 día',
 type: 'won',
 },
 {
 id: 6,
 action: 'Licitación perdida',
 target: 'Proyecto Cerro Negro',
 time: 'hace 2 días',
 type: 'alert',
 },
 {
 id: 7,
 action: 'Parámetros actualizados',
 target: 'Tabla de costos Q1 2025',
 time: 'hace 3 días',
 type: 'updated',
 },
]

/* ═══════════════════════════════════════════════════════════
 HELPERS
 ═══════════════════════════════════════════════════════════ */

function formatCLP(amount: number): string {
 return `$ ${amount.toLocaleString('es-CL')}`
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
 ═══════════════════════════════════════════════════════════ */

export default function Home() {
 const [timeRange, setTimeRange] = useState<'3M' | '6M' | '12M' | 'TODO'>('12M')
 const [alertFilter, setAlertFilter] = useState<'Todas' | 'Críticas' | 'Advertencias'>('Todas')
 const { ref: kpiRef, isInView } = useInView()
 const { user } = useAuth()

 const userName = user?.name || 'Usuario'
 const currentDate = useMemo(
   () => new Date().toLocaleDateString('es-CL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
   []
 )

 const filteredAlerts = alertFilter === 'Todas'
 ? priceAlertsData
 : alertFilter === 'Críticas'
 ? priceAlertsData.filter(a => a.severity === 'critical')
 : priceAlertsData.filter(a => a.severity === 'warning')

 const budgetCount = useCountUp({ end: 24, enabled: isInView, suffix: '' })
 const bidAmount = useCountUp({ end: 12450000000, enabled: isInView, prefix: '$ ' })
 const winRate = useCountUp({ end: 34.2, enabled: isInView, decimals: 1, suffix: '%' })
 const alertCount = useCountUp({ end: 7, enabled: isInView, suffix: '' })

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
 Tienes 3 presupuestos activos y 2 licitaciones próximas a vencer.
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
 <AreaChart data={[{ v: 18 }, { v: 20 }, { v: 19 }, { v: 21 }, { v: 22 }, { v: 24 }, { v: 24 }]}>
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
 animate={{ width: '34.2%' }}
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
 <span className="text-mono-lg text-[#ededed] font-mono">56</span>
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
 animate={{ width: `${(item.count / 44) * 100}%` }}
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
 <p className="text-body-sm text-[#666666] text-center">44 proyectos en total</p>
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
 {alert.severity === 'critical' ? 'Crítica' : alert.severity === 'warning' ? 'Advertencia' : 'Info'}
 </span>
 <span className="text-caption text-[#666666]">{alert.time}</span>
 </div>
 <p className="text-body-sm font-medium text-[#ededed] mb-1">{alert.title}</p>
 <p className="text-caption text-[#a1a1a1] mb-3">{alert.description}</p>
 <div className="flex items-center gap-2 mb-2.5">
 <span className="font-mono text-caption text-[#666666] line-through">{alert.oldPrice}</span>
 <ArrowRight className="w-3 h-3 text-[#666666]" />
 <span className="font-mono text-caption text-error font-medium">{alert.newPrice}</span>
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
 transition={{ duration: 0.2, delay: i * 0.04, ease: [0.4, 0, 0, 0.2, 1] as [number, number, number, number] }}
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
