import { useState, useMemo, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  type ColumnDef,
  type SortingState,
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table'
import {
  Search, Plus, Upload, X, Pencil, Eye, FileText, Archive, ArchiveRestore,
  Mountain, HardHat, Factory, Route, Send, Trophy,
  ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { trpc } from '@/lib/trpc'
import { useAuth } from '@/hooks/useAuth'
import { parseProjectCsv } from '@/lib/projectCsv'
import { toast } from 'sonner'

type ProjectStatus = 'Borrador' | 'En Revisión' | 'Enviado' | 'Ganado' | 'Perdido' | 'Archivado'
type ProjectType = 'Superficie' | 'Subterránea' | 'Industrial' | 'Obra Civil' | 'Pendiente'

interface Project {
  id: string; code: string; name: string; client: string; type: ProjectType
  region: string; comuna: string; altitude: number; status: ProjectStatus
  amount: number | null; actualCost: number | null; deadline: string; description: string
  rawStatus: 'borrador' | 'en_revision' | 'enviado' | 'ganado' | 'perdido' | 'archivado'
}

const statusLabels = { borrador: 'Borrador', en_revision: 'En Revisión', enviado: 'Enviado', ganado: 'Ganado', perdido: 'Perdido', archivado: 'Archivado' } as const
const typeLabels = { superficie: 'Superficie', subterranea: 'Subterránea', industrial: 'Industrial', obra_civil: 'Obra Civil' } as const

const formatCLP = (n: number) => `$ ${n.toLocaleString('es-CL', { minimumFractionDigits: 0 })}`

const statusConfig: Record<ProjectStatus, { bg: string; text: string; icon: React.ElementType }> = {
  'Borrador': { bg: 'bg-[#0a2540]/40', text: 'text-[#38bdf8]', icon: Pencil },
  'En Revisión': { bg: 'bg-[#2d1b00]/40', text: 'text-[#f59e0b]', icon: Eye },
  'Enviado': { bg: 'bg-[#c8753d]/15', text: 'text-[#c8753d]', icon: Send },
  'Ganado': { bg: 'bg-[#0a2f1e]/40', text: 'text-[#4ade80]', icon: Trophy },
  'Perdido': { bg: 'bg-[#3a0a0a]/40', text: 'text-[#f87171]', icon: X },
  'Archivado': { bg: 'bg-[#131a1e]', text: 'text-[#748188]', icon: FileText },
}

const typeConfig: Record<ProjectType, { icon: React.ElementType; color: string; label: string }> = {
  'Superficie': { icon: Mountain, color: 'text-[#c8753d]', label: 'Minería Superficie' },
  'Subterránea': { icon: HardHat, color: 'text-[#38bdf8]', label: 'Minería Subterránea' },
  'Industrial': { icon: Factory, color: 'text-[#4ade80]', label: 'Industrial' },
  'Obra Civil': { icon: Route, color: 'text-[#a78bfa]', label: 'Infraestructura' },
  'Pendiente': { icon: FileText, color: 'text-[#748188]', label: 'Pendiente de información' },
}

const allStatuses: ProjectStatus[] = ['Borrador', 'En Revisión', 'Enviado', 'Ganado', 'Perdido', 'Archivado']
const allTypes: { value: ProjectType | 'Todas'; label: string }[] = [
  { value: 'Todas', label: 'Todas' },
  { value: 'Superficie', label: 'Minería Superficie' },
  { value: 'Subterránea', label: 'Minería Subterránea' },
  { value: 'Industrial', label: 'Industrial' },
  { value: 'Obra Civil', label: 'Infraestructura' },
  { value: 'Pendiente', label: 'Pendiente de información' },
]

function StatusBadge({ status }: { status: ProjectStatus }) {
  const cfg = statusConfig[status]
  const Icon = cfg.icon
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider', cfg.bg, cfg.text)}>
      <Icon className="w-3 h-3" strokeWidth={2} />
      {status}
    </span>
  )
}

function TypeBadge({ type }: { type: ProjectType }) {
  const cfg = typeConfig[type]
  const Icon = cfg.icon
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#edf1f2]">
      <Icon className={cn('w-4 h-4', cfg.color)} strokeWidth={1.5} />
      {cfg.label}
    </span>
  )
}

export default function Proyectos() {
  const { organization } = useAuth()
  const projectsQuery = trpc.projects.list.useQuery()
  const utils = trpc.useUtils()
  const createProject = trpc.projects.create.useMutation()
  const updateProject = trpc.projects.update.useMutation()
  const deleteProject = trpc.projects.delete.useMutation()
  const importProjects = trpc.projects.import.useMutation()
  const archiveProject = trpc.projects.archive.useMutation()
  const restoreProject = trpc.projects.restore.useMutation()
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newClient, setNewClient] = useState('')
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [editName, setEditName] = useState('')
  const [editClient, setEditClient] = useState('')
  const [editStatus, setEditStatus] = useState<Project['rawStatus']>('borrador')
  const [editAmount, setEditAmount] = useState('0')
  const [editActualCost, setEditActualCost] = useState('')
  const [editDeadline, setEditDeadline] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const data = useMemo<Project[]>(() => (projectsQuery.data ?? []).map((project) => ({
    id: String(project.id),
    code: project.code ?? 'Sin código de fuente',
    name: project.name,
    client: project.client ?? 'Sin cliente',
    type: project.type ? typeLabels[project.type] : 'Pendiente',
    region: project.region ?? 'Sin región',
    comuna: project.comuna ?? 'Sin comuna',
    altitude: project.altitud === null ? 0 : Number(project.altitud),
    status: statusLabels[project.status],
    amount: project.montoTotal === null ? null : Number(project.montoTotal),
    actualCost: project.costoReal === null ? null : Number(project.costoReal),
    deadline: project.fechaLimite ? new Date(project.fechaLimite).toISOString() : '',
    description: project.description ?? '',
    rawStatus: project.status,
  })), [projectsQuery.data])
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<ProjectStatus[]>([])
  const [typeFilter, setTypeFilter] = useState<ProjectType | 'Todas'>('Todas')

  const filteredData = useMemo(() => {
    return data.filter((row) => {
      if (statusFilter.length > 0 && !statusFilter.includes(row.status)) return false
      if (typeFilter !== 'Todas' && row.type !== typeFilter) return false
      if (globalFilter) {
        const term = globalFilter.toLowerCase()
        return row.name.toLowerCase().includes(term) || row.client.toLowerCase().includes(term) || row.region.toLowerCase().includes(term) || row.comuna.toLowerCase().includes(term)
      }
      return true
    })
  }, [data, statusFilter, typeFilter, globalFilter])

  const beginEdit = useCallback((project: Project) => {
    setEditingProject(project)
    setEditName(project.name)
    setEditClient(project.client === 'Sin cliente' ? '' : project.client)
    setEditStatus(project.rawStatus)
    setEditAmount(project.amount === null ? '' : String(project.amount))
    setEditActualCost(project.actualCost === null ? '' : String(project.actualCost))
    setEditDeadline(project.deadline ? project.deadline.slice(0, 10) : '')
  }, [])

  const handleImport = async (file: File | undefined) => {
    if (!file) return
    try {
      const rows = parseProjectCsv(await file.text())
      const result = await importProjects.mutateAsync({ rows })
      await utils.projects.list.invalidate()
      toast.success(`${result.count} proyectos importados`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No fue posible importar el CSV')
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const columns = useMemo<ColumnDef<Project>[]>(() => [
    { accessorKey: 'code', header: 'Código', cell: ({ getValue }) => <span className="font-mono text-[10px] text-[#748188]">{getValue<string>()}</span>, size: 100 },
    { accessorKey: 'name', header: 'Proyecto', cell: ({ row }) => <div><div className="text-xs font-medium text-[#edf1f2]">{row.original.name}</div><div className="text-[10px] text-[#aeb9be]">{row.original.client}</div></div> },
    { accessorKey: 'type', header: 'Tipo', cell: ({ getValue }) => <TypeBadge type={getValue<ProjectType>()} />, size: 160 },
    { accessorKey: 'region', header: 'Ubicación', cell: ({ row }) => <span className="text-xs text-[#edf1f2]">{row.original.comuna}, {row.original.altitude.toLocaleString('es-CL')} msnm</span>, size: 160 },
    { accessorKey: 'status', header: 'Estado', cell: ({ getValue }) => <StatusBadge status={getValue<ProjectStatus>()} />, size: 140 },
    { accessorKey: 'amount', header: 'Monto Total', cell: ({ getValue }) => { const value = getValue<number | null>(); return <span className="font-mono text-xs text-[#edf1f2] text-right block">{value === null ? 'Pendiente de cotización' : formatCLP(value)}</span> }, size: 160 },
    { accessorKey: 'actualCost', header: 'Costo Real', cell: ({ getValue }) => { const value = getValue<number | null>(); return <span className="font-mono text-xs text-[#edf1f2] text-right block">{value === null ? 'Sin registrar' : formatCLP(value)}</span> }, size: 160 },
    { accessorKey: 'deadline', header: 'Fecha Límite', cell: ({ getValue }) => {
      const raw = getValue<string>()
      if (!raw) return <span className="text-[10px] text-[#748188]">Sin fecha</span>
      const date = new Date(raw)
      const now = new Date()
      const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      return <div className="text-right"><span className="text-[10px] text-[#aeb9be]">{date.toLocaleDateString('es-CL')}</span>{diffDays <= 7 && diffDays > 0 && <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold bg-[#2d1b00]/60 text-[#f59e0b] uppercase">Pronto</span>}</div>
    }, size: 120 },
    { id: 'actions', header: '', cell: ({ row }) => <div className="flex items-center justify-center gap-1"><button title="Editar" onClick={() => beginEdit(row.original)} className="p-1.5 rounded-md hover:bg-[#1a2328] text-[#aeb9be] hover:text-[#edf1f2]"><Pencil className="w-4 h-4" /></button><button title={row.original.status === 'Archivado' ? 'Restaurar' : 'Archivar'} onClick={async () => { const id = Number(row.original.id); try { if (row.original.status === 'Archivado') await restoreProject.mutateAsync({ id }); else await archiveProject.mutateAsync({ id }); await utils.projects.list.invalidate(); toast.success(row.original.status === 'Archivado' ? 'Proyecto restaurado' : 'Proyecto archivado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible cambiar el estado'); } }} className="p-1.5 rounded-md hover:bg-[#1a2328] text-[#aeb9be] hover:text-[#edf1f2] transition-colors">{row.original.status === 'Archivado' ? <ArchiveRestore className="w-4 h-4" /> : <Archive className="w-4 h-4" />}</button>{(organization?.role === 'owner' || organization?.role === 'admin') && <button title="Eliminar definitivamente" onClick={async () => { if (!window.confirm(`¿Eliminar definitivamente "${row.original.name}" y todos sus datos?`)) return; try { await deleteProject.mutateAsync({ id: Number(row.original.id) }); await utils.projects.list.invalidate(); toast.success('Proyecto eliminado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible eliminar el proyecto'); } }} className="p-1.5 rounded-md hover:bg-red-950/50 text-red-500"><X className="w-4 h-4" /></button>}</div>, size: 130 },
  ], [archiveProject, beginEdit, deleteProject, organization?.role, restoreProject, utils.projects.list])

  const table = useReactTable({
    data: filteredData, columns, state: { sorting }, onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(), getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  })

  const activeFilterCount = statusFilter.length + (typeFilter !== 'Todas' ? 1 : 0) + (globalFilter ? 1 : 0)
  const clearFilters = useCallback(() => { setGlobalFilter(''); setStatusFilter([]); setTypeFilter('Todas') }, [])

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }} className="space-y-4 md:space-y-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2">
        <div>
          <h1 className="text-xl font-semibold text-[#edf1f2]">Proyectos y Licitaciones</h1>
          <p className="text-xs text-[#aeb9be] mt-1">Gestiona tus proyectos, licitaciones y oportunidades de negocio</p>
        </div>
        <div className="flex items-center gap-3">
          <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => void handleImport(event.target.files?.[0])} />
          <button disabled={importProjects.isPending} onClick={() => fileInputRef.current?.click()} title="Importar hasta 500 proyectos desde CSV" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium text-[#aeb9be] hover:text-[#edf1f2] disabled:opacity-50"><Upload className="w-4 h-4" strokeWidth={1.5} />{importProjects.isPending ? 'Importando…' : 'Importar CSV'}</button>
          <button onClick={() => setShowCreate((value) => !value)} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold text-white bg-[#c8753d] hover:bg-[#c49365] transition-all"><Plus className="w-4 h-4" strokeWidth={2} />Nuevo Proyecto</button>
        </div>
      </motion.div>

      {showCreate && <form onSubmit={async (event) => { event.preventDefault(); try { await createProject.mutateAsync({ name: newName, client: newClient || undefined }); await utils.projects.list.invalidate(); setNewName(''); setNewClient(''); setShowCreate(false); toast.success('Proyecto creado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible crear el proyecto'); } }} className="grid sm:grid-cols-3 gap-3 border border-[#2a353a] rounded-xl p-4">
        <input required value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="Nombre del proyecto" className="bg-[#090d0f] border border-[#2a353a] rounded-lg px-3 py-2 text-sm" />
        <input value={newClient} onChange={(event) => setNewClient(event.target.value)} placeholder="Cliente" className="bg-[#090d0f] border border-[#2a353a] rounded-lg px-3 py-2 text-sm" />
        <button disabled={createProject.isPending} className="rounded-lg bg-[#c8753d] text-white text-sm font-semibold">{createProject.isPending ? 'Guardando…' : 'Crear proyecto'}</button>
      </form>}

      {editingProject && <form onSubmit={async (event) => { event.preventDefault(); try { await updateProject.mutateAsync({ id: Number(editingProject.id), name: editName, client: editClient || null, status: editStatus, montoTotal: editAmount || null, costoReal: editActualCost || null, fechaLimite: editDeadline || null }); await utils.projects.list.invalidate(); await utils.projects.stats.invalidate(); setEditingProject(null); toast.success('Proyecto actualizado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible actualizar el proyecto'); } }} className="grid md:grid-cols-7 gap-3 border border-[#2a353a] rounded-xl p-4">
        <input required value={editName} onChange={(event) => setEditName(event.target.value)} aria-label="Nombre del proyecto" className="md:col-span-2 bg-[#090d0f] border border-[#2a353a] rounded-lg px-3 py-2 text-sm" />
        <input value={editClient} onChange={(event) => setEditClient(event.target.value)} aria-label="Cliente" className="bg-[#090d0f] border border-[#2a353a] rounded-lg px-3 py-2 text-sm" />
        <select value={editStatus} onChange={(event) => setEditStatus(event.target.value as Project['rawStatus'])} aria-label="Estado" className="bg-[#090d0f] border border-[#2a353a] rounded-lg px-3 py-2 text-sm"><option value="borrador">Borrador</option><option value="en_revision">En revisión</option><option value="enviado">Enviado</option><option value="ganado">Ganado</option><option value="perdido">Perdido</option><option value="archivado">Archivado</option></select>
        <input type="number" min="0" step="0.01" value={editAmount} onChange={(event) => setEditAmount(event.target.value)} aria-label="Monto total" className="bg-[#090d0f] border border-[#2a353a] rounded-lg px-3 py-2 text-sm" />
        <input type="number" min="0" step="0.01" value={editActualCost} onChange={(event) => setEditActualCost(event.target.value)} aria-label="Costo real" placeholder="Costo real" className="bg-[#090d0f] border border-[#2a353a] rounded-lg px-3 py-2 text-sm" />
        <input type="date" value={editDeadline} onChange={(event) => setEditDeadline(event.target.value)} aria-label="Fecha límite" className="bg-[#090d0f] border border-[#2a353a] rounded-lg px-3 py-2 text-sm" />
        <button disabled={updateProject.isPending} className="md:col-span-6 rounded-lg bg-[#c8753d] text-white py-2 text-sm font-semibold">{updateProject.isPending ? 'Guardando…' : 'Guardar cambios'}</button>
        <button type="button" onClick={() => setEditingProject(null)} className="rounded-lg border border-[#2a353a] py-2 text-sm">Cancelar</button>
      </form>}

      <div className="flex flex-wrap items-center gap-3 p-4 bg-[#090d0f] border border-[#2a353a] rounded-xl">
        <div className="relative flex-grow min-w-[240px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#748188]" strokeWidth={1.5} />
          <input type="text" value={globalFilter} onChange={(e) => setGlobalFilter(e.target.value)} placeholder="Buscar por nombre, cliente o ubicación..." className="w-full pl-10 pr-4 py-2.5 bg-[#090d0f] border border-[#2a353a] rounded-lg text-xs text-[#edf1f2] placeholder:text-[#748188] focus:border-[#c8753d] outline-none transition-all" />
        </div>
        <div className="relative group">
          <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#090d0f] border border-[#2a353a] rounded-lg text-xs text-[#edf1f2] hover:bg-[#1a2328] transition-all min-w-[160px]">
            <span>Estado</span>{statusFilter.length > 0 && <span className="ml-1 px-1.5 py-0.5 rounded-full bg-[#c8753d] text-white text-[10px] font-bold">{statusFilter.length}</span>}<ChevronDown className="w-4 h-4 text-[#748188] ml-auto" strokeWidth={1.5} />
          </button>
          <div className="absolute top-full left-0 mt-1 w-52 bg-[#131a1e] border border-[#2a353a] rounded-lg shadow-lg z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150">
            <div className="p-2 space-y-1">
              {allStatuses.map((s) => { const cfg = statusConfig[s]; const Icon = cfg.icon; const count = data.filter((d) => d.status === s).length; return (
                <label key={s} className="flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:bg-[#1a2328] cursor-pointer transition-colors">
                  <input type="checkbox" checked={statusFilter.includes(s)} onChange={(e) => { if (e.target.checked) setStatusFilter((prev) => [...prev, s]); else setStatusFilter((prev) => prev.filter((x) => x !== s)) }} className="w-4 h-4 rounded border-[#2a353a] bg-[#090d0f] accent-[#c8753d]" />
                  <Icon className={cn('w-3.5 h-3.5', cfg.text)} strokeWidth={2} /><span className="text-xs text-[#edf1f2] flex-1">{s}</span><span className="text-[10px] text-[#748188]">{count}</span>
                </label>
              )})}
            </div>
          </div>
        </div>
        <div className="relative group">
          <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#090d0f] border border-[#2a353a] rounded-lg text-xs text-[#edf1f2] hover:bg-[#1a2328] transition-all min-w-[160px]">
            <span>Tipo de Faena</span><span className="text-[#748188]">{typeFilter !== 'Todas' ? `: ${typeFilter}` : ''}</span><ChevronDown className="w-4 h-4 text-[#748188] ml-auto" strokeWidth={1.5} />
          </button>
          <div className="absolute top-full left-0 mt-1 w-56 bg-[#131a1e] border border-[#2a353a] rounded-lg shadow-lg z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150">
            <div className="p-1.5 space-y-0.5">
              {allTypes.map((t) => (
                <button key={t.value} onClick={() => setTypeFilter(t.value)} className={cn('w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs transition-colors', typeFilter === t.value ? 'bg-[#c8753d]/10 text-[#c8753d]' : 'text-[#edf1f2] hover:bg-[#1a2328]')}>
                  {t.value !== 'Todas' ? <span className={cn('w-2 h-2 rounded-full', typeConfig[t.value as ProjectType]?.color)} /> : <span className="w-2 h-2 rounded-full bg-[#748188]" />}{t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <AnimatePresence>
          {activeFilterCount > 0 && (
            <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.15 }} onClick={clearFilters} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs text-[#aeb9be] hover:bg-[#1a2328] hover:text-[#edf1f2] transition-all">
              <X className="w-4 h-4" strokeWidth={1.5} />Limpiar<span className="px-1.5 py-0.5 rounded-full bg-[#131a1e] text-[#748188] text-[10px] font-bold">{activeFilterCount}</span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] as [number, number, number, number], delay: 0.15 }} className="bg-[#090d0f] border border-[#2a353a] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="bg-[#131a1e] border-b border-[#2a353a]">
                  {hg.headers.map((h) => (
                    <th key={h.id} className={cn('px-4 py-3 text-[10px] text-[#748188] uppercase tracking-wider font-semibold select-none', h.column.getCanSort() && 'cursor-pointer hover:text-[#edf1f2] transition-colors')} style={{ width: h.getSize() }} onClick={h.column.getToggleSortingHandler()}>
                      <div className="flex items-center gap-1">{flexRender(h.column.columnDef.header, h.getContext())}{h.column.getIsSorted() === 'asc' && <ChevronDown className="w-3 h-3 rotate-180" strokeWidth={2} />}{h.column.getIsSorted() === 'desc' && <ChevronDown className="w-3 h-3" strokeWidth={2} />}</div>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              <AnimatePresence mode="wait">
                {projectsQuery.isLoading ? (
                  <tr><td colSpan={columns.length} className="px-4 py-16 text-center text-xs text-[#aeb9be]">Cargando proyectos…</td></tr>
                ) : projectsQuery.error ? (
                  <tr><td colSpan={columns.length} className="px-4 py-16 text-center text-xs text-red-400">No fue posible cargar los proyectos: {projectsQuery.error.message}</td></tr>
                ) : table.getRowModel().rows.length === 0 ? (
                  <tr key="empty"><td colSpan={columns.length} className="px-4 py-16 text-center"><div className="flex flex-col items-center justify-center"><div className="w-16 h-16 rounded-xl bg-[#131a1e] border border-[#2a353a] flex items-center justify-center mb-4"><Search className="w-8 h-8 text-[#748188]" strokeWidth={1.5} /></div><h3 className="text-sm font-semibold text-[#edf1f2] mb-1">No se encontraron proyectos</h3><p className="text-xs text-[#aeb9be]">Intenta ajustar los filtros o crea un nuevo proyecto.</p></div></td></tr>
                ) : (
                  table.getRowModel().rows.map((row, i) => (
                    <motion.tr key={row.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: i * 0.03, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }} className="border-b border-[#2a353a] hover:bg-[#1a2328] transition-colors duration-150">
                      {row.getVisibleCells().map((cell) => (<td key={cell.id} className="px-4 py-3.5">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>))}
                    </motion.tr>
                  ))
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-[#2a353a] bg-[#090d0f]">
          <span className="text-[10px] text-[#aeb9be]">Mostrando {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}-{Math.min((table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize, filteredData.length)} de {filteredData.length} proyectos</span>
          <div className="flex items-center gap-2">
            <button onClick={() => table.setPageIndex(0)} disabled={!table.getCanPreviousPage()} className="p-1.5 rounded-md hover:bg-[#1a2328] text-[#aeb9be] hover:text-[#edf1f2] disabled:opacity-30 transition-colors"><ChevronsLeft className="w-4 h-4" strokeWidth={1.5} /></button>
            <button onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} className="p-1.5 rounded-md hover:bg-[#1a2328] text-[#aeb9be] hover:text-[#edf1f2] disabled:opacity-30 transition-colors"><ChevronLeft className="w-4 h-4" strokeWidth={1.5} /></button>
            {Array.from({ length: table.getPageCount() }, (_, i) => i + 1).map((page) => (<button key={page} onClick={() => table.setPageIndex(page - 1)} className={cn('w-8 h-8 rounded-md text-[10px] font-medium transition-colors', table.getState().pagination.pageIndex === page - 1 ? 'bg-[#c8753d] text-white' : 'text-[#aeb9be] hover:bg-[#1a2328] hover:text-[#edf1f2]')}>{page}</button>))}
            <button onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} className="p-1.5 rounded-md hover:bg-[#1a2328] text-[#aeb9be] hover:text-[#edf1f2] disabled:opacity-30 transition-colors"><ChevronRight className="w-4 h-4" strokeWidth={1.5} /></button>
            <button onClick={() => table.setPageIndex(table.getPageCount() - 1)} disabled={!table.getCanNextPage()} className="p-1.5 rounded-md hover:bg-[#1a2328] text-[#aeb9be] hover:text-[#edf1f2] disabled:opacity-30 transition-colors"><ChevronsRight className="w-4 h-4" strokeWidth={1.5} /></button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
