import { useState, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
 type ColumnDef,
 type SortingState,
 type ColumnFiltersState,
 useReactTable,
 getCoreRowModel,
 getSortedRowModel,
 getFilteredRowModel,
 getPaginationRowModel,
 flexRender,
} from '@tanstack/react-table'
import {
 Search,
 Plus,
 Upload,
 X,
 Pencil,
 Eye,
 Copy,
 Mountain,
 HardHat,
 Factory,
 Route,
 Send,
 Trophy,
 ChevronDown,
 ChevronLeft,
 ChevronRight,
 ChevronsLeft,
 ChevronsRight,
 MoreVertical,
 FileText,
 Download,
} from 'lucide-react'
import { cn } from '@/lib/utils'

/* ────────────────────────────────
 Types
 ──────────────────────────────── */
type ProjectStatus = 'Borrador' | 'En Revisión' | 'Enviado' | 'Ganado' | 'Perdido' | 'Archivado'
type ProjectType = 'Superficie' | 'Subterránea' | 'Industrial' | 'Obra Civil'

interface Project {
 id: string
 code: string
 name: string
 client: string
 type: ProjectType
 region: string
 comuna: string
 altitude: number
 status: ProjectStatus
 amount: number
 deadline: string
 description: string
}

/* ────────────────────────────────
 Mock Data
 ──────────────────────────────── */
const mockProjects: Project[] = [
 { id: '1', code: 'PRJ-2025-001', name: 'Proyecto Rajo Norte — Fase II', client: 'Codelco', type: 'Superficie', region: "O'Higgins", comuna: 'Rancagua', altitude: 450, status: 'Enviado', amount: 4250000000, deadline: '2025-08-15', description: 'Expansión de rajo abierto norte' },
 { id: '2', code: 'PRJ-2025-002', name: 'Mina Subterránea Nueva Victoria', client: 'Minera Los Pelambres', type: 'Subterránea', region: 'Coquimbo', comuna: 'Salamanca', altitude: 1200, status: 'Borrador', amount: 8700000000, deadline: '2025-12-30', description: 'Desarrollo de nueva mina subterránea' },
 { id: '3', code: 'PRJ-2025-003', name: 'Planta Concentradora Los Colorados', client: 'CAP Minería', type: 'Industrial', region: 'Atacama', comuna: 'Copiapó', altitude: 380, status: 'Ganado', amount: 12450000000, deadline: '2025-06-20', description: 'Planta de concentración de minerales' },
 { id: '4', code: 'PRJ-2025-004', name: 'Infraestructura Camino Acceso Mina', client: 'BHP Escondida', type: 'Obra Civil', region: 'Antofagasta', comuna: 'Antofagasta', altitude: 2400, status: 'En Revisión', amount: 2180000000, deadline: '2025-07-10', description: 'Construcción de camino de acceso minero' },
 { id: '5', code: 'PRJ-2025-005', name: 'Desarrollo Socavón Principal', client: 'Anglo American', type: 'Subterránea', region: 'Atacama', comuna: 'Diego de Almagro', altitude: 2100, status: 'Borrador', amount: 6320000000, deadline: '2026-01-15', description: 'Desarrollo de galería principal' },
 { id: '6', code: 'PRJ-2025-006', name: 'Instalación Sistema Lixiviación', client: 'Codelco', type: 'Industrial', region: 'Antofagasta', comuna: 'Calama', altitude: 2260, status: 'Enviado', amount: 9850000000, deadline: '2025-09-05', description: 'Sistema de lixiviación en pilas' },
 { id: '7', code: 'PRJ-2025-007', name: 'Construcción Campamento Minero', client: 'Teck Quebrada Blanca', type: 'Superficie', region: 'Tarapacá', comuna: 'Pica', altitude: 1100, status: 'Enviado', amount: 1450000000, deadline: '2025-05-28', description: 'Campamento para 500 trabajadores' },
 { id: '8', code: 'PRJ-2025-008', name: 'Obras Civiles Planta Desalación', client: 'Antofagasta Minerals', type: 'Industrial', region: 'Antofagasta', comuna: 'Mejillones', altitude: 15, status: 'Ganado', amount: 3780000000, deadline: '2025-10-20', description: 'Planta de desalinización de agua de mar' },
]

/* ────────────────────────────────
 Helpers
 ──────────────────────────────── */
const formatCLP = (n: number) =>
 `$ ${n.toLocaleString('es-CL', { minimumFractionDigits: 0 })}`

const statusConfig: Record<ProjectStatus, { bg: string; text: string; icon: React.ElementType }> = {
 'Borrador': { bg: 'bg-info-bg', text: 'text-info', icon: Pencil },
 'En Revisión': { bg: 'bg-warning-bg', text: 'text-warning', icon: Eye },
 'Enviado': { bg: 'bg-[#d4a373]/15', text: 'text-#d4a373', icon: Send },
 'Ganado': { bg: 'bg-success-bg', text: 'text-success', icon: Trophy },
 'Perdido': { bg: 'bg-error-bg', text: 'text-error', icon: X },
 'Archivado': { bg: '#111111', text: 'text-[#666666]', icon: FileText },
}

const typeConfig: Record<ProjectType, { icon: React.ElementType; color: string; label: string }> = {
 'Superficie': { icon: Mountain, color: 'text-#d4a373', label: 'Minería Superficie' },
 'Subterránea': { icon: HardHat, color: 'text-info', label: 'Minería Subterránea' },
 'Industrial': { icon: Factory, color: 'text-success', label: 'Industrial' },
 'Obra Civil': { icon: Route, color: 'text-chart-violet', label: 'Infraestructura' },
}

const allStatuses: ProjectStatus[] = ['Borrador', 'En Revisión', 'Enviado', 'Ganado', 'Perdido', 'Archivado']
const allTypes: { value: ProjectType | 'Todas'; label: string }[] = [
 { value: 'Todas', label: 'Todas' },
 { value: 'Superficie', label: 'Minería Superficie' },
 { value: 'Subterránea', label: 'Minería Subterránea' },
 { value: 'Industrial', label: 'Industrial' },
 { value: 'Obra Civil', label: 'Infraestructura' },
]

/* ────────────────────────────────
 Status Badge Component
 ──────────────────────────────── */
function StatusBadge({ status }: { status: ProjectStatus }) {
 const cfg = statusConfig[status]
 const Icon = cfg.icon
 return (
 <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-caption font-semibold uppercase', cfg.bg, cfg.text)}>
 <Icon className="w-3.5 h-3.5" strokeWidth={2} />
 {status}
 </span>
 )
}

/* ────────────────────────────────
 Type Badge Component
 ──────────────────────────────── */
function TypeBadge({ type }: { type: ProjectType }) {
 const cfg = typeConfig[type]
 const Icon = cfg.icon
 return (
 <span className="inline-flex items-center gap-1.5 text-body-sm font-medium text-[#ededed]">
 <Icon className={cn('w-4 h-4', cfg.color)} strokeWidth={1.5} />
 {cfg.label}
 </span>
 )
}

/* ────────────────────────────────
 Main Component
 ──────────────────────────────── */
export default function Proyectos() {
 const [data] = useState<Project[]>(mockProjects)
 const [sorting, setSorting] = useState<SortingState>([])
 const [globalFilter, setGlobalFilter] = useState('')
 const [statusFilter, setStatusFilter] = useState<ProjectStatus[]>([])
 const [typeFilter, setTypeFilter] = useState<ProjectType | 'Todas'>('Todas')
 const [showWizard, setShowWizard] = useState(false)

 const filteredData = useMemo(() => {
 return data.filter((row) => {
 if (statusFilter.length > 0 && !statusFilter.includes(row.status)) return false
 if (typeFilter !== 'Todas' && row.type !== typeFilter) return false
 if (globalFilter) {
 const term = globalFilter.toLowerCase()
 return (
 row.name.toLowerCase().includes(term) ||
 row.client.toLowerCase().includes(term) ||
 row.region.toLowerCase().includes(term) ||
 row.comuna.toLowerCase().includes(term)
 )
 }
 return true
 })
 }, [data, statusFilter, typeFilter, globalFilter])

 const columns = useMemo<ColumnDef<Project>[]>(
 () => [
 {
 accessorKey: 'code',
 header: 'Código',
 cell: ({ getValue }) => (
 <span className="font-mono text-caption text-[#666666]">{getValue<string>()}</span>
 ),
 size: 100,
 },
 {
 accessorKey: 'name',
 header: 'Proyecto',
 cell: ({ row }) => (
 <div>
 <div className="text-body-sm font-medium text-[#ededed]">{row.original.name}</div>
 <div className="text-caption text-[#a1a1a1]">{row.original.client}</div>
 </div>
 ),
 },
 {
 accessorKey: 'type',
 header: 'Tipo',
 cell: ({ getValue }) => <TypeBadge type={getValue<ProjectType>()} />,
 size: 160,
 },
 {
 accessorKey: 'region',
 header: 'Ubicación',
 cell: ({ row }) => (
 <span className="text-body-sm text-[#ededed]">
 {row.original.comuna}, {row.original.altitude.toLocaleString('es-CL')} msnm
 </span>
 ),
 size: 160,
 },
 {
 accessorKey: 'status',
 header: 'Estado',
 cell: ({ getValue }) => <StatusBadge status={getValue<ProjectStatus>()} />,
 size: 140,
 },
 {
 accessorKey: 'amount',
 header: 'Monto Total',
 cell: ({ getValue }) => (
 <span className="font-mono text-body-sm text-[#ededed] text-right block">
 {formatCLP(getValue<number>())}
 </span>
 ),
 size: 160,
 },
 {
 accessorKey: 'deadline',
 header: 'Fecha Límite',
 cell: ({ getValue }) => {
 const date = new Date(getValue<string>())
 const now = new Date()
 const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
 return (
 <div className="text-right">
 <span className="text-caption text-[#a1a1a1]">
 {date.toLocaleDateString('es-CL')}
 </span>
 {diffDays <= 7 && diffDays > 0 && (
 <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-warning-bg text-warning uppercase">
 ¡Pronto!
 </span>
 )}
 </div>
 )
 },
 size: 120,
 },
 {
 id: 'actions',
 header: '',
 cell: () => (
 <div className="flex items-center justify-center gap-1">
 <button className="p-1.5 rounded-md hover:#171717 text-[#a1a1a1] hover:text-[#ededed] transition-colors">
 <Pencil className="w-4 h-4" strokeWidth={1.5} />
 </button>
 <button className="p-1.5 rounded-md hover:#171717 text-[#a1a1a1] hover:text-[#ededed] transition-colors">
 <Eye className="w-4 h-4" strokeWidth={1.5} />
 </button>
 <button className="p-1.5 rounded-md hover:#171717 text-[#a1a1a1] hover:text-[#ededed] transition-colors">
 <Copy className="w-4 h-4" strokeWidth={1.5} />
 </button>
 </div>
 ),
 size: 100,
 },
 ],
 []
 )

 const table = useReactTable({
 data: filteredData,
 columns,
 state: { sorting },
 onSortingChange: setSorting,
 getCoreRowModel: getCoreRowModel(),
 getSortedRowModel: getSortedRowModel(),
 getFilteredRowModel: getFilteredRowModel(),
 getPaginationRowModel: getPaginationRowModel(),
 initialState: { pagination: { pageSize: 10 } },
 })

 const activeFilterCount = statusFilter.length + (typeFilter !== 'Todas' ? 1 : 0) + (globalFilter ? 1 : 0)

 const clearFilters = useCallback(() => {
 setGlobalFilter('')
 setStatusFilter([])
 setTypeFilter('Todas')
 }, [])

 return (
 <motion.div
 initial={{ opacity: 0, y: 12 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
 className="space-y-4 md:space-y-6"
 >
 {/* ─── Page Header ─── */}
 <motion.div
 initial={{ opacity: 0, y: 12 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
 className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2"
 >
 <div>
 <h1 className="text-h1 text-[#ededed]">Proyectos y Licitaciones</h1>
 <p className="text-body text-[#a1a1a1] mt-1">
 Gestiona tus proyectos, licitaciones y oportunidades de negocio
 </p>
 </div>
 <div className="flex items-center gap-3">
 <button className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-body font-medium text-[#a1a1a1] hover:#171717 hover:text-[#ededed] transition-all">
 <Upload className="w-4 h-4" strokeWidth={1.5} />
 Importar
 </button>
 <button
 onClick={() => setShowWizard(true)}
 className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-body font-semibold text-white hover: transition-all duration-200"
 >
 <Plus className="w-4 h-4" strokeWidth={2} />
 Nuevo Proyecto
 </button>
 </div>
 </motion.div>

 {/* ─── Filter Bar ─── */}
 <motion.div
 initial={{ opacity: 0, y: -8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] as [number, number, number, number], delay: 0.1 }}
 className="flex flex-wrap items-center gap-3 p-4 #0a0a0a border #1f1f1f rounded-xl"
 >
 {/* Search */}
 <div className="relative flex-grow min-w-[240px] max-w-md">
 <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666666]" strokeWidth={1.5} />
 <input
 type="text"
 value={globalFilter}
 onChange={(e) => setGlobalFilter(e.target.value)}
 placeholder="Buscar por nombre, cliente o ubicación..."
 className="w-full pl-10 pr-4 py-2.5 bg-[#0a0a0a] border #1f1f1f rounded-lg text-body text-[#ededed] placeholder:text-[#666666] focus:border-[#d4a373] focus:ring-2 focus:ring-#d4a373/15 outline-none transition-all"
 />
 </div>

 {/* Status Dropdown */}
 <div className="relative group">
 <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0a0a0a] border #1f1f1f rounded-lg text-body-sm text-[#ededed] hover:#1f1f1f hover:#171717 transition-all min-w-[160px]">
 <span>Estado</span>
 {statusFilter.length > 0 && (
 <span className="ml-1 px-1.5 py-0.5 rounded-full bg-[#d4a373] text-white text-[10px] font-bold">
 {statusFilter.length}
 </span>
 )}
 <ChevronDown className="w-4 h-4 text-[#666666] ml-auto" strokeWidth={1.5} />
 </button>
 <div className="absolute top-full left-0 mt-1 w-52 #111111 border #1f1f1f rounded-lg shadow-lg z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150">
 <div className="p-2 space-y-1">
 {allStatuses.map((s) => {
 const cfg = statusConfig[s]
 const Icon = cfg.icon
 const count = data.filter((d) => d.status === s).length
 return (
 <label
 key={s}
 className="flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:#171717 cursor-pointer transition-colors"
 >
 <input
 type="checkbox"
 checked={statusFilter.includes(s)}
 onChange={(e) => {
 if (e.target.checked) setStatusFilter((prev) => [...prev, s])
 else setStatusFilter((prev) => prev.filter((x) => x !== s))
 }}
 className="w-4 h-4 rounded #1f1f1f #0a0a0a text-#d4a373 focus:ring-#d4a373/20"
 />
 <Icon className={cn('w-3.5 h-3.5', cfg.text)} strokeWidth={2} />
 <span className="text-body-sm text-[#ededed] flex-1">{s}</span>
 <span className="text-caption text-[#666666]">{count}</span>
 </label>
 )
 })}
 </div>
 </div>
 </div>

 {/* Type Dropdown */}
 <div className="relative group">
 <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0a0a0a] border #1f1f1f rounded-lg text-body-sm text-[#ededed] hover:#1f1f1f hover:#171717 transition-all min-w-[160px]">
 <span>Tipo de Faena</span>
 <span className="text-[#666666]">{typeFilter !== 'Todas' ? `: ${typeFilter}` : ''}</span>
 <ChevronDown className="w-4 h-4 text-[#666666] ml-auto" strokeWidth={1.5} />
 </button>
 <div className="absolute top-full left-0 mt-1 w-56 #111111 border #1f1f1f rounded-lg shadow-lg z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150">
 <div className="p-1.5 space-y-0.5">
 {allTypes.map((t) => (
 <button
 key={t.value}
 onClick={() => setTypeFilter(t.value)}
 className={cn(
 'w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-body-sm transition-colors',
 typeFilter === t.value
 ? 'bg-[#d4a373]/10 text-#d4a373'
 : 'text-[#ededed] hover:#171717'
 )}
 >
 {t.value !== 'Todas' && (
 <span className={cn('w-2 h-2 rounded-full', typeConfig[t.value as ProjectType]?.color)} />
 )}
 {t.value === 'Todas' && <span className="w-2 h-2 rounded-full bg-[#666666]" />}
 {t.label}
 </button>
 ))}
 </div>
 </div>
 </div>

 {/* Export */}
 <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0a0a0a] border #1f1f1f rounded-lg text-body-sm text-[#a1a1a1] hover:#171717 hover:text-[#ededed] transition-all">
 <Download className="w-4 h-4" strokeWidth={1.5} />
 Exportar CSV
 </button>

 {/* Clear Filters */}
 <AnimatePresence>
 {activeFilterCount > 0 && (
 <motion.button
 initial={{ opacity: 0, scale: 0.8 }}
 animate={{ opacity: 1, scale: 1 }}
 exit={{ opacity: 0, scale: 0.8 }}
 transition={{ duration: 0.15 }}
 onClick={clearFilters}
 className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-body-sm text-[#a1a1a1] hover:#171717 hover:text-[#ededed] transition-all"
 >
 <X className="w-4 h-4" strokeWidth={1.5} />
 Limpiar
 <span className="px-1.5 py-0.5 rounded-full #111111 text-[#666666] text-[10px] font-bold">
 {activeFilterCount}
 </span>
 </motion.button>
 )}
 </AnimatePresence>
 </motion.div>

 {/* ─── Filter Chips ─── */}
 <AnimatePresence>
 {activeFilterCount > 0 && (
 <motion.div
 initial={{ opacity: 0, y: -4 }}
 animate={{ opacity: 1, y: 0 }}
 exit={{ opacity: 0, y: -4 }}
 className="flex flex-wrap gap-2 -mt-4"
 >
 {statusFilter.map((s) => (
 <motion.span
 key={s}
 initial={{ opacity: 0, scale: 0.8 }}
 animate={{ opacity: 1, scale: 1 }}
 exit={{ opacity: 0, scale: 0.8 }}
 transition={{ duration: 0.15 }}
 className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md #171717 border #1f1f1f text-caption text-[#ededed]"
 >
 {s}
 <button onClick={() => setStatusFilter((prev) => prev.filter((x) => x !== s))}>
 <X className="w-3 h-3 text-[#666666] hover:text-[#ededed]" strokeWidth={2} />
 </button>
 </motion.span>
 ))}
 {typeFilter !== 'Todas' && (
 <motion.span
 initial={{ opacity: 0, scale: 0.8 }}
 animate={{ opacity: 1, scale: 1 }}
 exit={{ opacity: 0, scale: 0.8 }}
 transition={{ duration: 0.15 }}
 className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md #171717 border #1f1f1f text-caption text-[#ededed]"
 >
 {typeFilter}
 <button onClick={() => setTypeFilter('Todas')}>
 <X className="w-3 h-3 text-[#666666] hover:text-[#ededed]" strokeWidth={2} />
 </button>
 </motion.span>
 )}
 </motion.div>
 )}
 </AnimatePresence>

 {/* ─── Data Table ─── */}
 <motion.div
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] as [number, number, number, number], delay: 0.15 }}
 className="#0a0a0a border #1f1f1f rounded-xl overflow-hidden"
 >
 <div className="overflow-x-auto">
 <table className="w-full text-left">
 <thead>
 {table.getHeaderGroups().map((hg) => (
 <tr key={hg.id} className="#111111 border-b #1f1f1f">
 {hg.headers.map((h) => (
 <th
 key={h.id}
 className={cn(
 'px-4 py-3 text-overline text-[#666666] uppercase tracking-wider font-semibold select-none',
 h.column.getCanSort() && 'cursor-pointer hover:text-[#ededed] transition-colors'
 )}
 style={{ width: h.getSize() }}
 onClick={h.column.getToggleSortingHandler()}
 >
 <div className="flex items-center gap-1">
 {flexRender(h.column.columnDef.header, h.getContext())}
 {h.column.getIsSorted() === 'asc' && <ChevronDown className="w-3 h-3 rotate-180" strokeWidth={2} />}
 {h.column.getIsSorted() === 'desc' && <ChevronDown className="w-3 h-3" strokeWidth={2} />}
 </div>
 </th>
 ))}
 </tr>
 ))}
 </thead>
 <tbody>
 <AnimatePresence mode="wait">
 {table.getRowModel().rows.length === 0 ? (
 <tr key="empty">
 <td colSpan={columns.length} className="px-4 py-16 text-center">
 <div className="flex flex-col items-center justify-center">
 <div className="w-16 h-16 rounded-xl #111111 border #1f1f1f flex items-center justify-center mb-4">
 <Search className="w-8 h-8 text-[#666666]" strokeWidth={1.5} />
 </div>
 <h3 className="text-h3 text-[#ededed] mb-1">No se encontraron proyectos</h3>
 <p className="text-body-sm text-[#a1a1a1] mb-4">
 Intenta ajustar los filtros o crea un nuevo proyecto.
 </p>
 <button
 onClick={() => setShowWizard(true)}
 className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-body-sm font-semibold text-white hover: transition-all"
 >
 <Plus className="w-4 h-4" strokeWidth={2} />
 Crear Proyecto
 </button>
 </div>
 </td>
 </tr>
 ) : (
 table.getRowModel().rows.map((row, i) => (
 <motion.tr
 key={row.id}
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{
 duration: 0.2,
 delay: i * 0.03,
 ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
 }}
 className="border-b #1f1f1f hover:#171717 transition-colors duration-150"
 >
 {row.getVisibleCells().map((cell) => (
 <td key={cell.id} className="px-4 py-3.5">
 {flexRender(cell.column.columnDef.cell, cell.getContext())}
 </td>
 ))}
 </motion.tr>
 ))
 )}
 </AnimatePresence>
 </tbody>
 </table>
 </div>

 {/* ─── Pagination ─── */}
 <div className="flex items-center justify-between px-4 py-3 border-t #1f1f1f #0a0a0a ">
 <span className="text-caption text-[#a1a1a1]">
 Mostrando {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}-
 {Math.min(
 (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
 filteredData.length
 )}{' '}
 de {filteredData.length} proyectos
 </span>
 <div className="flex items-center gap-2">
 <button
 onClick={() => table.setPageIndex(0)}
 disabled={!table.getCanPreviousPage()}
 className="p-1.5 rounded-md hover:#171717 text-[#a1a1a1] hover:text-[#ededed] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
 >
 <ChevronsLeft className="w-4 h-4" strokeWidth={1.5} />
 </button>
 <button
 onClick={() => table.previousPage()}
 disabled={!table.getCanPreviousPage()}
 className="p-1.5 rounded-md hover:#171717 text-[#a1a1a1] hover:text-[#ededed] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
 >
 <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
 </button>
 {Array.from({ length: table.getPageCount() }, (_, i) => i + 1).map((page) => (
 <button
 key={page}
 onClick={() => table.setPageIndex(page - 1)}
 className={cn(
 'w-8 h-8 rounded-md text-caption font-medium transition-colors',
 table.getState().pagination.pageIndex === page - 1
 ? 'bg-[#d4a373] text-white'
 : 'text-[#a1a1a1] hover:#171717 hover:text-[#ededed]'
 )}
 >
 {page}
 </button>
 ))}
 <button
 onClick={() => table.nextPage()}
 disabled={!table.getCanNextPage()}
 className="p-1.5 rounded-md hover:#171717 text-[#a1a1a1] hover:text-[#ededed] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
 >
 <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
 </button>
 <button
 onClick={() => table.setPageIndex(table.getPageCount() - 1)}
 disabled={!table.getCanNextPage()}
 className="p-1.5 rounded-md hover:#171717 text-[#a1a1a1] hover:text-[#ededed] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
 >
 <ChevronsRight className="w-4 h-4" strokeWidth={1.5} />
 </button>
 </div>
 </div>
 </motion.div>

 {/* ─── New Project Wizard Modal ─── */}
 <AnimatePresence>
 {showWizard && <NewProjectWizard onClose={() => setShowWizard(false)} />}
 </AnimatePresence>
 </motion.div>
 )
}

/* ═══════════════════════════════════
 NEW PROJECT WIZARD
 ═══════════════════════════════════ */
const chileanRegions = [
 'Arica y Parinacota', 'Tarapacá', 'Antofagasta', 'Atacama', 'Coquimbo',
 'Valparaíso', 'Metropolitana', "O'Higgins", 'Maule', 'Ñuble', 'Biobío',
 'Araucanía', 'Los Ríos', 'Los Lagos', 'Aysén', 'Magallanes',
]

const faenaTypes: { value: ProjectType; label: string }[] = [
 { value: 'Superficie', label: 'Minería Superficie' },
 { value: 'Subterránea', label: 'Minería Subterránea' },
 { value: 'Industrial', label: 'Industrial' },
 { value: 'Obra Civil', label: 'Infraestructura' },
]

function NewProjectWizard({ onClose }: { onClose: () => void }) {
 const [step, setStep] = useState(1)
 const [form, setForm] = useState({
 name: '',
 client: '',
 code: 'PRJ-2025-',
 type: '' as ProjectType | '',
 region: '',
 comuna: '',
 altitude: '',
 deadline: '',
 description: '',
 turno: '7x7',
 indirectos: '38',
 utilidad: '10',
 contingencias: '5',
 moneda: 'CLP',
 template: 'mining',
 })

 const update = (field: string, value: string) =>
 setForm((prev) => ({ ...prev, [field]: value }))

 const steps = [
 { num: 1, label: 'Información Básica' },
 { num: 2, label: 'Configuración' },
 { num: 3, label: 'Resumen' },
 ]

 return (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 transition={{ duration: 0.2 }}
 className="fixed inset-0 z-[70] flex items-center justify-center p-4"
 style={{ background: '#0a0a0a', }}
 onClick={onClose}
 >
 <motion.div
 initial={{ opacity: 0, y: 20 }}
 animate={{ opacity: 1, y: 0 }}
 exit={{ opacity: 0, y: 20 }}
 transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
 className="w-full max-w-[680px] max-h-[90vh] overflow-y-auto #111111 border #1f1f1f rounded-2xl shadow-[0_16px_64px_rgba(0,0,0,0.4)]"
 onClick={(e) => e.stopPropagation()}
 >
 {/* Modal Header */}
 <div className="px-6 pt-6 pb-4 border-b #1f1f1f">
 <h2 className="text-h1 text-[#ededed] mb-4">Nuevo Proyecto</h2>
 {/* Step Indicator */}
 <div className="flex items-center gap-2">
 {steps.map((s, i) => (
 <div key={s.num} className="flex items-center gap-2 flex-1">
 <div className="flex items-center gap-2">
 <div
 className={cn(
 'w-7 h-7 rounded-full flex items-center justify-center text-caption font-bold transition-colors',
 step > s.num && 'bg-success text-white',
 step === s.num && 'bg-[#d4a373] text-white',
 step < s.num && '#111111 text-[#666666]'
 )}
 >
 {step > s.num ? '✓' : s.num}
 </div>
 <span
 className={cn(
 'text-caption font-medium',
 step >= s.num ? 'text-[#ededed]' : 'text-[#666666]'
 )}
 >
 {s.label}
 </span>
 </div>
 {i < steps.length - 1 && (
 <div className={cn('flex-1 h-0.5 rounded', step > s.num ? 'bg-success' : '#111111')} />
 )}
 </div>
 ))}
 </div>
 </div>

 {/* Modal Body */}
 <div className="px-6 py-5">
 <AnimatePresence mode="wait">
 {step === 1 && (
 <motion.div
 key="step1"
 initial={{ opacity: 0, x: 20 }}
 animate={{ opacity: 1, x: 0 }}
 exit={{ opacity: 0, x: -20 }}
 transition={{ duration: 0.25 }}
 className="space-y-4"
 >
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div className="sm:col-span-2">
 <label className="block text-body-sm font-medium text-[#a1a1a1] mb-1.5">Nombre del Proyecto *</label>
 <input
 value={form.name}
 onChange={(e) => update('name', e.target.value)}
 placeholder="Ej: Chuquicamata Fase IV"
 className="w-full px-3.5 py-2.5 #0a0a0a border #1f1f1f rounded-lg text-body text-[#ededed] placeholder:text-[#666666] focus:border-[#d4a373] focus:ring-2 focus:ring-#d4a373/15 outline-none transition-all"
 />
 </div>
 <div className="sm:col-span-2">
 <label className="block text-body-sm font-medium text-[#a1a1a1] mb-1.5">Cliente *</label>
 <input
 value={form.client}
 onChange={(e) => update('client', e.target.value)}
 placeholder="Nombre de la empresa"
 className="w-full px-3.5 py-2.5 #0a0a0a border #1f1f1f rounded-lg text-body text-[#ededed] placeholder:text-[#666666] focus:border-[#d4a373] focus:ring-2 focus:ring-#d4a373/15 outline-none transition-all"
 />
 </div>
 <div>
 <label className="block text-body-sm font-medium text-[#a1a1a1] mb-1.5">Código Interno</label>
 <input
 value={form.code}
 onChange={(e) => update('code', e.target.value)}
 className="w-full px-3.5 py-2.5 #0a0a0a border #1f1f1f rounded-lg text-body text-[#ededed] placeholder:text-[#666666] focus:border-[#d4a373] focus:ring-2 focus:ring-#d4a373/15 outline-none transition-all font-mono"
 />
 </div>
 <div>
 <label className="block text-body-sm font-medium text-[#a1a1a1] mb-1.5">Tipo de Faena *</label>
 <select
 value={form.type}
 onChange={(e) => update('type', e.target.value)}
 className="w-full px-3.5 py-2.5 #0a0a0a border #1f1f1f rounded-lg text-body text-[#ededed] focus:border-[#d4a373] focus:ring-2 focus:ring-#d4a373/15 outline-none transition-all appearance-none cursor-pointer"
 >
 <option value="">Seleccionar...</option>
 {faenaTypes.map((t) => (
 <option key={t.value} value={t.value}>{t.label}</option>
 ))}
 </select>
 </div>
 <div>
 <label className="block text-body-sm font-medium text-[#a1a1a1] mb-1.5">Región *</label>
 <select
 value={form.region}
 onChange={(e) => update('region', e.target.value)}
 className="w-full px-3.5 py-2.5 #0a0a0a border #1f1f1f rounded-lg text-body text-[#ededed] focus:border-[#d4a373] focus:ring-2 focus:ring-#d4a373/15 outline-none transition-all appearance-none cursor-pointer"
 >
 <option value="">Seleccionar...</option>
 {chileanRegions.map((r) => (
 <option key={r} value={r}>{r}</option>
 ))}
 </select>
 </div>
 <div>
 <label className="block text-body-sm font-medium text-[#a1a1a1] mb-1.5">Ciudad/Comuna *</label>
 <input
 value={form.comuna}
 onChange={(e) => update('comuna', e.target.value)}
 placeholder="Ej: Calama"
 className="w-full px-3.5 py-2.5 #0a0a0a border #1f1f1f rounded-lg text-body text-[#ededed] placeholder:text-[#666666] focus:border-[#d4a373] focus:ring-2 focus:ring-#d4a373/15 outline-none transition-all"
 />
 </div>
 <div>
 <label className="block text-body-sm font-medium text-[#a1a1a1] mb-1.5">Altitud (msnm) *</label>
 <input
 type="number"
 value={form.altitude}
 onChange={(e) => update('altitude', e.target.value)}
 placeholder="Ej: 2260"
 className="w-full px-3.5 py-2.5 #0a0a0a border #1f1f1f rounded-lg text-body text-[#ededed] placeholder:text-[#666666] focus:border-[#d4a373] focus:ring-2 focus:ring-#d4a373/15 outline-none transition-all font-mono"
 />
 </div>
 <div>
 <label className="block text-body-sm font-medium text-[#a1a1a1] mb-1.5">Fecha Límite *</label>
 <input
 type="date"
 value={form.deadline}
 onChange={(e) => update('deadline', e.target.value)}
 className="w-full px-3.5 py-2.5 #0a0a0a border #1f1f1f rounded-lg text-body text-[#ededed] placeholder:text-[#666666] focus:border-[#d4a373] focus:ring-2 focus:ring-#d4a373/15 outline-none transition-all"
 />
 </div>
 <div className="sm:col-span-2">
 <label className="block text-body-sm font-medium text-[#a1a1a1] mb-1.5">Descripción</label>
 <textarea
 value={form.description}
 onChange={(e) => update('description', e.target.value)}
 rows={3}
 placeholder="Detalles del proyecto..."
 className="w-full px-3.5 py-2.5 #0a0a0a border #1f1f1f rounded-lg text-body text-[#ededed] placeholder:text-[#666666] focus:border-[#d4a373] focus:ring-2 focus:ring-#d4a373/15 outline-none transition-all resize-none"
 />
 </div>
 </div>
 </motion.div>
 )}

 {step === 2 && (
 <motion.div
 key="step2"
 initial={{ opacity: 0, x: 20 }}
 animate={{ opacity: 1, x: 0 }}
 exit={{ opacity: 0, x: -20 }}
 transition={{ duration: 0.25 }}
 className="space-y-4 md:space-y-6"
 >
 {/* Parámetros iniciales */}
 <div className="space-y-3">
 <h3 className="text-h3 text-[#ededed]">Parámetros Iniciales</h3>
 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
 <div>
 <label className="block text-body-sm font-medium text-[#a1a1a1] mb-1.5">Turno Laboral</label>
 <select
 value={form.turno}
 onChange={(e) => update('turno', e.target.value)}
 className="w-full px-3.5 py-2.5 #0a0a0a border #1f1f1f rounded-lg text-body text-[#ededed] focus:border-[#d4a373] focus:ring-2 focus:ring-#d4a373/15 outline-none transition-all"
 >
 <option value="7x7">7x7</option>
 <option value="5x2">5x2</option>
 <option value="14x7">14x7</option>
 </select>
 </div>
 <div>
 <label className="block text-body-sm font-medium text-[#a1a1a1] mb-1.5">% Indirectos</label>
 <input
 type="number"
 value={form.indirectos}
 onChange={(e) => update('indirectos', e.target.value)}
 className="w-full px-3.5 py-2.5 #0a0a0a border #1f1f1f rounded-lg text-body text-[#ededed] focus:border-[#d4a373] focus:ring-2 focus:ring-#d4a373/15 outline-none transition-all font-mono"
 />
 </div>
 <div>
 <label className="block text-body-sm font-medium text-[#a1a1a1] mb-1.5">% Utilidad</label>
 <input
 type="number"
 value={form.utilidad}
 onChange={(e) => update('utilidad', e.target.value)}
 className="w-full px-3.5 py-2.5 #0a0a0a border #1f1f1f rounded-lg text-body text-[#ededed] focus:border-[#d4a373] focus:ring-2 focus:ring-#d4a373/15 outline-none transition-all font-mono"
 />
 </div>
 </div>
 </div>

 {/* Moneda */}
 <div className="space-y-3">
 <h3 className="text-h3 text-[#ededed]">Moneda</h3>
 <div className="flex gap-3">
 {(['CLP', 'USD'] as const).map((m) => (
 <button
 key={m}
 onClick={() => update('moneda', m)}
 className={cn(
 'px-5 py-2.5 rounded-lg text-body-sm font-medium border transition-all',
 form.moneda === m
 ? 'border-[#d4a373] bg-[#d4a373]/10 text-#d4a373'
 : '#1f1f1f #0a0a0a text-[#a1a1a1] hover:#171717'
 )}
 >
 {m}
 </button>
 ))}
 </div>
 </div>

 {/* Template */}
 <div className="space-y-3">
 <h3 className="text-h3 text-[#ededed]">Plantilla WBS</h3>
 <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
 {[
 { value: 'blank', label: 'En Blanco', desc: 'Estructura vacía' },
 { value: 'mining', label: 'Mining Standard', desc: 'Estructura típica minería' },
 { value: 'industrial', label: 'Industrial Standard', desc: 'Para plantas industriales' },
 ].map((t) => (
 <button
 key={t.value}
 onClick={() => update('template', t.value)}
 className={cn(
 'p-4 rounded-lg border text-left transition-all',
 form.template === t.value
 ? 'border-[#d4a373] bg-[#d4a373]/10'
 : '#1f1f1f #0a0a0a hover:#171717'
 )}
 >
 <div className={cn('text-body-sm font-semibold', form.template === t.value ? 'text-#d4a373' : 'text-[#ededed]')}>
 {t.label}
 </div>
 <div className="text-caption text-[#a1a1a1] mt-1">{t.desc}</div>
 </button>
 ))}
 </div>
 </div>
 </motion.div>
 )}

 {step === 3 && (
 <motion.div
 key="step3"
 initial={{ opacity: 0, x: 20 }}
 animate={{ opacity: 1, x: 0 }}
 exit={{ opacity: 0, x: -20 }}
 transition={{ duration: 0.25 }}
 className="space-y-4"
 >
 <div className="#0a0a0a border #1f1f1f rounded-xl p-5 space-y-4">
 <h3 className="text-h3 text-[#ededed]">Resumen del Proyecto</h3>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 md:gap-x-6 gap-y-3">
 <div>
 <span className="text-caption text-[#666666] uppercase">Nombre</span>
 <p className="text-body-sm text-[#ededed] font-medium">{form.name || '—'}</p>
 </div>
 <div>
 <span className="text-caption text-[#666666] uppercase">Cliente</span>
 <p className="text-body-sm text-[#ededed] font-medium">{form.client || '—'}</p>
 </div>
 <div>
 <span className="text-caption text-[#666666] uppercase">Código</span>
 <p className="text-body-sm text-[#ededed] font-medium font-mono">{form.code || '—'}</p>
 </div>
 <div>
 <span className="text-caption text-[#666666] uppercase">Tipo</span>
 <p className="text-body-sm text-[#ededed] font-medium">{form.type || '—'}</p>
 </div>
 <div>
 <span className="text-caption text-[#666666] uppercase">Ubicación</span>
 <p className="text-body-sm text-[#ededed] font-medium">
 {form.comuna ? `${form.comuna}, ${form.region}` : '—'}
 {form.altitude && ` · ${form.altitude} msnm`}
 </p>
 </div>
 <div>
 <span className="text-caption text-[#666666] uppercase">Fecha Límite</span>
 <p className="text-body-sm text-[#ededed] font-medium">
 {form.deadline ? new Date(form.deadline).toLocaleDateString('es-CL') : '—'}
 </p>
 </div>
 <div>
 <span className="text-caption text-[#666666] uppercase">Moneda</span>
 <p className="text-body-sm text-[#ededed] font-medium">{form.moneda}</p>
 </div>
 <div>
 <span className="text-caption text-[#666666] uppercase">Plantilla</span>
 <p className="text-body-sm text-[#ededed] font-medium capitalize">{form.template}</p>
 </div>
 </div>
 {form.description && (
 <div>
 <span className="text-caption text-[#666666] uppercase">Descripción</span>
 <p className="text-body-sm text-[#a1a1a1] mt-1">{form.description}</p>
 </div>
 )}
 </div>
 </motion.div>
 )}
 </AnimatePresence>
 </div>

 {/* Modal Footer */}
 <div className="flex items-center justify-between px-6 py-4 border-t #1f1f1f">
 {step > 1 ? (
 <button
 onClick={() => setStep(step - 1)}
 className="px-4 py-2.5 rounded-lg text-body font-medium text-[#a1a1a1] hover:#171717 hover:text-[#ededed] transition-all"
 >
 ← Anterior
 </button>
 ) : (
 <button
 onClick={onClose}
 className="px-4 py-2.5 rounded-lg text-body font-medium text-[#a1a1a1] hover:#171717 hover:text-[#ededed] transition-all"
 >
 Cancelar
 </button>
 )}

 {step < 3 ? (
 <button
 onClick={() => setStep(step + 1)}
 className="px-5 py-2.5 rounded-lg text-body font-semibold text-white hover: transition-all"
 >
 Siguiente →
 </button>
 ) : (
 <motion.button
 initial={{ scale: 0.95 }}
 animate={{ scale: 1 }}
 onClick={() => {
 setStep(4)
 setTimeout(onClose, 1500)
 }}
 className="px-6 py-2.5 rounded-lg text-body font-semibold text-white hover: transition-all"
 >
 {step === 4 ? '✓ Proyecto creado exitosamente' : 'Crear Proyecto'}
 </motion.button>
 )}
 </div>
 </motion.div>
 </motion.div>
 )
}
