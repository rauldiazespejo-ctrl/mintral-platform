import { useState, useMemo, useRef, useCallback } from 'react';
import { Plus, Search, CalendarDays } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import {
  TIPO_DOCUMENTO_LABELS,
  ESTADO_LABELS,
  ESTADO_COLORS,
} from '@/types/cronograma';
import type { CronogramaItem, TipoDocumento, EstadoItem } from '@/types/cronograma';
import ProgressBar from '@/components/cronograma/ProgressBar';
import AlertBadge from '@/components/cronograma/AlertBadge';
import GanttBar from '@/components/cronograma/GanttBar';
import GanttTodayLine from '@/components/cronograma/GanttTodayLine';
import CategoryGroup from '@/components/cronograma/CategoryGroup';
import TaskDetailDrawer from '@/components/cronograma/TaskDetailDrawer';
import TaskEditModal from '@/components/cronograma/TaskEditModal';

/* ─── helpers ─────────────────────────────────────── */

function isWeekend(d: Date): boolean {
  const day = d.getDay();
  return day === 0 || day === 6;
}

const tipoOrder: TipoDocumento[] = ['calidad', 'hse', 'medio_ambiente', 'revision_presupuesto', 'aprobacion_presupuesto'];

/* ─── component ───────────────────────────────────── */

export default function Cronograma() {
  /* state */
  const projectsQuery = trpc.projects.list.useQuery();
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const effectiveProjectId = selectedProjectId ?? projectsQuery.data?.[0]?.id ?? null;
  const itemsQuery = trpc.cronograma.list.useQuery(
    effectiveProjectId ? { projectId: effectiveProjectId } : undefined,
    { enabled: effectiveProjectId !== null },
  );
  const utils = trpc.useUtils();
  const createItem = trpc.cronograma.create.useMutation();
  const updateItem = trpc.cronograma.update.useMutation();
  const deleteItem = trpc.cronograma.delete.useMutation();
  const items = useMemo<CronogramaItem[]>(() => (itemsQuery.data ?? []).map((item) => ({
    ...item,
    fechaInicio: item.fechaInicio ? new Date(item.fechaInicio).toISOString().slice(0, 10) : '',
    fechaLimite: item.fechaLimite ? new Date(item.fechaLimite).toISOString().slice(0, 10) : '',
    fechaCompletado: item.fechaCompletado ? new Date(item.fechaCompletado).toISOString().slice(0, 10) : null,
    createdAt: new Date(item.createdAt).toISOString(),
    updatedAt: new Date(item.updatedAt).toISOString(),
    progresoPorcentaje: item.progresoPorcentaje ?? 0,
    diasAlertar: item.diasAlertar ?? 3,
  })), [itemsQuery.data]);
  const [filterTipo, setFilterTipo] = useState<string>('todos');
  const [filterEstado, setFilterEstado] = useState<string>('todos');
  const [searchText, setSearchText] = useState('');
  const [selectedItem, setSelectedItem] = useState<CronogramaItem | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CronogramaItem | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    calidad: true,
    hse: true,
    medio_ambiente: true,
    revision_presupuesto: true,
    aprobacion_presupuesto: true,
  });

  const leftScrollRef = useRef<HTMLDivElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);

  /* gantt config derived from persisted task dates */
  const { ganttStartDate, ganttDaysVisible } = useMemo(() => {
    const starts = items.map((item) => Date.parse(`${item.fechaInicio}T00:00:00`)).filter(Number.isFinite);
    const ends = items.map((item) => Date.parse(`${item.fechaLimite}T00:00:00`)).filter(Number.isFinite);
    const start = new Date(starts.length ? Math.min(...starts) : Date.now());
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 3);
    const defaultEnd = new Date(start);
    defaultEnd.setDate(defaultEnd.getDate() + 34);
    const end = new Date(ends.length ? Math.max(...ends) : defaultEnd.getTime());
    const days = Math.max(35, Math.ceil((end.getTime() - start.getTime()) / 86_400_000) + 4);
    return { ganttStartDate: start, ganttDaysVisible: days };
  }, [items]);
  const dayWidth = 40;
  const ganttTotalWidth = ganttDaysVisible * dayWidth;

  /* scroll sync */
  const handleLeftScroll = useCallback(() => {
    if (leftScrollRef.current && rightScrollRef.current) {
      rightScrollRef.current.scrollTop = leftScrollRef.current.scrollTop;
    }
  }, []);

  const handleRightScroll = useCallback(() => {
    if (leftScrollRef.current && rightScrollRef.current) {
      leftScrollRef.current.scrollTop = rightScrollRef.current.scrollTop;
    }
  }, []);

  /* filtering */
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filterTipo !== 'todos' && item.tipoDocumento !== filterTipo) return false;
      if (filterEstado !== 'todos' && item.estado !== filterEstado) return false;
      if (searchText.trim()) {
        const q = searchText.toLowerCase();
        const matchNombre = item.nombre.toLowerCase().includes(q);
        const matchResponsable = (item.responsable || '').toLowerCase().includes(q);
        if (!matchNombre && !matchResponsable) return false;
      }
      return true;
    });
  }, [items, filterTipo, filterEstado, searchText]);

  /* group by tipo */
  const grouped = useMemo(() => {
    const map: Record<string, CronogramaItem[]> = {};
    for (const tipo of tipoOrder) {
      map[tipo] = [];
    }
    for (const item of filteredItems) {
      if (!map[item.tipoDocumento]) map[item.tipoDocumento] = [];
      map[item.tipoDocumento].push(item);
    }
    return map;
  }, [filteredItems]);

  /* stats */
  const stats = useMemo(() => {
    const total = filteredItems.length;
    const completados = filteredItems.filter(
      (i) => i.estado === 'completado' || i.estado === 'aprobado'
    ).length;
    const enProgreso = filteredItems.filter(
      (i) => i.estado === 'en_progreso' || i.estado === 'en_revision'
    ).length;
    const atrasados = filteredItems.filter((i) => i.estado === 'atrasado').length;
    return { total, completados, enProgreso, atrasados };
  }, [filteredItems]);

  /* handlers */
  const toggleGroup = (tipo: string) => {
    setExpandedGroups((prev) => ({ ...prev, [tipo]: !prev[tipo] }));
  };

  const handleItemClick = (item: CronogramaItem) => {
    setSelectedItem(item);
    setIsDrawerOpen(true);
  };

  const handleNewItem = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleSave = async (data: Partial<CronogramaItem>): Promise<boolean> => {
    if (!effectiveProjectId || !data.nombre) return false;
    try {
      if (editingItem) {
        await updateItem.mutateAsync({
          id: editingItem.id,
          nombre: data.nombre,
          responsable: data.responsable ?? undefined,
          fechaInicio: data.fechaInicio || undefined,
          fechaLimite: data.fechaLimite || undefined,
          estado: data.estado,
          progresoPorcentaje: data.progresoPorcentaje,
          notas: data.notas ?? undefined,
        });
      } else {
        await createItem.mutateAsync({
          projectId: effectiveProjectId,
          nombre: data.nombre,
          tipoDocumento: data.tipoDocumento ?? 'calidad',
          responsable: data.responsable ?? undefined,
          fechaInicio: data.fechaInicio || undefined,
          fechaLimite: data.fechaLimite || undefined,
          estado: data.estado ?? 'pendiente',
          progresoPorcentaje: data.progresoPorcentaje ?? 0,
          notas: data.notas ?? undefined,
        });
      }
      await utils.cronograma.list.invalidate({ projectId: effectiveProjectId });
      toast.success(editingItem ? 'Documento actualizado' : 'Documento creado');
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No fue posible guardar el documento');
      return false;
    }
  };

  const handleEdit = (item: CronogramaItem) => {
    setIsDrawerOpen(false);
    setSelectedItem(null);
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleDelete = async (item: CronogramaItem) => {
    if (!effectiveProjectId || !window.confirm(`¿Eliminar "${item.nombre}" y su historial?`)) return;
    try {
      await deleteItem.mutateAsync({ id: item.id });
      setIsDrawerOpen(false);
      setSelectedItem(null);
      await utils.cronograma.list.invalidate({ projectId: effectiveProjectId });
      toast.success('Documento eliminado');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No fue posible eliminar el documento');
    }
  };

  /* gantt header days */
  const dayColumns = Array.from({ length: ganttDaysVisible }, (_, i) => {
    const d = new Date(ganttStartDate);
    d.setDate(d.getDate() + i);
    return d;
  });

  /* row height for alignment */
  const ROW_HEIGHT = 40;

  return (
    <div className="flex flex-col h-full gap-4">
      {/* ─── Header ─── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#ededed]">Cronograma de Documentación</h1>
          <p className="text-xs text-[#666666] mt-0.5">
            Seguimiento de elaboración, revisión y aprobación
          </p>
        </div>
        <select
          value={effectiveProjectId ?? ''}
          onChange={(event) => setSelectedProjectId(Number(event.target.value))}
          className="bg-[#111] border border-[#1f1f1f] rounded-lg px-3 py-2 text-xs text-[#ededed]"
          disabled={!projectsQuery.data?.length}
          aria-label="Proyecto del cronograma"
        >
          {(projectsQuery.data ?? []).map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
        <button
          onClick={handleNewItem}
          disabled={!effectiveProjectId}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm text-white transition-all duration-150"
          style={{ background: '#d4a373' }}
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          Nuevo
        </button>
      </div>

      {/* ─── Stats ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Total</p>
          <p className="text-xl font-semibold text-[#ededed] mt-1">{stats.total}</p>
        </div>
        <div
          className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3"
          style={{ borderLeft: '2px solid #4ade80' }}
        >
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Completados</p>
          <p className="text-xl font-semibold mt-1" style={{ color: '#4ade80' }}>
            {stats.completados}
          </p>
        </div>
        <div
          className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3"
          style={{ borderLeft: '2px solid #d4a373' }}
        >
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">En Progreso</p>
          <p className="text-xl font-semibold mt-1" style={{ color: '#d4a373' }}>
            {stats.enProgreso}
          </p>
        </div>
        <div
          className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3"
          style={{ borderLeft: '2px solid #f87171' }}
        >
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Atrasados</p>
          <p className="text-xl font-semibold mt-1" style={{ color: '#f87171' }}>
            {stats.atrasados}
          </p>
        </div>
      </div>

      {/* ─── Filters ─── */}
      <div className="flex items-center gap-3">
        <select
          value={filterTipo}
          onChange={(e) => setFilterTipo(e.target.value)}
          className="h-8 px-3 rounded-lg text-xs font-medium bg-[#111111] border border-[#1f1f1f] text-[#ededed] focus:outline-none focus:border-[#d4a373] cursor-pointer"
        >
          <option value="todos">Todos los tipos</option>
          {tipoOrder.map((t) => (
            <option key={t} value={t}>
              {TIPO_DOCUMENTO_LABELS[t]}
            </option>
          ))}
        </select>
        <select
          value={filterEstado}
          onChange={(e) => setFilterEstado(e.target.value)}
          className="h-8 px-3 rounded-lg text-xs font-medium bg-[#111111] border border-[#1f1f1f] text-[#ededed] focus:outline-none focus:border-[#d4a373] cursor-pointer"
        >
          <option value="todos">Todos los estados</option>
          {(['pendiente', 'en_progreso', 'en_revision', 'aprobado', 'completado', 'atrasado'] as EstadoItem[]).map(
            (s) => (
              <option key={s} value={s}>
                {ESTADO_LABELS[s]}
              </option>
            )
          )}
        </select>
        <div className="flex items-center gap-2 flex-1 max-w-xs">
          <Search className="w-3.5 h-3.5 text-[#666666] shrink-0" strokeWidth={1.5} />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Buscar documento o responsable..."
            className="flex-1 h-8 px-3 rounded-lg text-xs bg-[#111111] border border-[#1f1f1f] text-[#ededed] placeholder:text-[#666666] focus:outline-none focus:border-[#d4a373]"
          />
        </div>
      </div>

      {/* ─── Main Area: Task List + Gantt ─── */}
      <div className="flex flex-col lg:flex-row flex-1 rounded-lg border border-[#1f1f1f] overflow-hidden min-h-0" style={{ background: '#0e0e0e' }}>
        {/* LEFT: Task list */}
        <div
          ref={leftScrollRef}
          onScroll={handleLeftScroll}
          className="w-full lg:w-[300px] shrink-0 overflow-y-auto border-b lg:border-b-0 lg:border-r border-[#1f1f1f]"
        >
          {tipoOrder.map((tipo) => {
            const groupItems = grouped[tipo] || [];
            if (groupItems.length === 0) return null;
            const completed = groupItems.filter(
              (i) => i.estado === 'completado' || i.estado === 'aprobado'
            ).length;
            const delayed = groupItems.filter((i) => i.estado === 'atrasado').length;

            return (
              <CategoryGroup
                key={tipo}
                title={TIPO_DOCUMENTO_LABELS[tipo]}
                count={groupItems.length}
                completed={completed}
                delayed={delayed}
                isOpen={expandedGroups[tipo]}
                onToggle={() => toggleGroup(tipo)}
              >
                {groupItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 px-3 py-2 border-b border-[#1f1f1f] hover:bg-[#141414] cursor-pointer transition-colors"
                    style={{ height: `${ROW_HEIGHT}px` }}
                    onClick={() => handleItemClick(item)}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-[#ededed] font-medium truncate">{item.nombre}</p>
                      <p className="text-[10px] text-[#666666] truncate">
                        {item.responsable || 'Sin responsable'}
                      </p>
                    </div>
                    <div className="shrink-0 w-16">
                      <ProgressBar value={item.progresoPorcentaje} height="h-1" />
                    </div>
                    <div className="shrink-0 w-20 text-right">
                      <AlertBadge fechaLimite={item.fechaLimite} estado={item.estado} />
                    </div>
                  </div>
                ))}
              </CategoryGroup>
            );
          })}
        </div>

        {/* RIGHT: Gantt chart */}
        <div className="flex-1 flex flex-col min-w-0 overflow-x-auto overflow-y-hidden">
          {/* Gantt header */}
          <div className="shrink-0 overflow-hidden border-b border-[#1f1f1f]" style={{ background: '#0a0a0a' }}>
            <div className="flex" style={{ width: `${ganttTotalWidth}px` }}>
              {dayColumns.map((d, i) => {
                const isWknd = isWeekend(d);
                return (
                  <div
                    key={i}
                    className="shrink-0 flex flex-col items-center justify-center border-r border-[#1f1f1f]"
                    style={{
                      width: `${dayWidth}px`,
                      height: '40px',
                      background: isWknd ? 'rgba(255,255,255,0.02)' : 'transparent',
                    }}
                  >
                    <span
                      className="text-[9px] font-medium"
                      style={{ color: isWknd ? '#333333' : '#666666' }}
                    >
                      {d.toLocaleDateString('es-CL', { weekday: 'narrow' })}
                    </span>
                    <span
                      className="text-[10px] font-medium"
                      style={{ color: isWknd ? '#333333' : '#a1a1a1' }}
                    >
                      {d.getDate()}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Gantt bars area */}
          <div
            ref={rightScrollRef}
            onScroll={handleRightScroll}
            className="flex-1 overflow-auto relative"
          >
            <div className="relative" style={{ width: `${ganttTotalWidth}px` }}>
              {/* Today line */}
              <GanttTodayLine startDate={ganttStartDate} dayWidth={dayWidth} />

              {/* Day grid + bars */}
              {tipoOrder.map((tipo) => {
                const groupItems = grouped[tipo] || [];
                if (groupItems.length === 0 || !expandedGroups[tipo]) return null;

                return groupItems.map((item) => {
                  return (
                    <div
                      key={item.id}
                      className="relative border-b border-[#1f1f1f]"
                      style={{ height: `${ROW_HEIGHT}px` }}
                    >
                      {/* Day grid lines */}
                      <div className="absolute inset-0 flex">
                        {dayColumns.map((d, i) => (
                          <div
                            key={i}
                            className="shrink-0 border-r border-[#1f1f1f]"
                            style={{
                              width: `${dayWidth}px`,
                              background: isWeekend(d)
                                ? 'rgba(255,255,255,0.015)'
                                : 'transparent',
                            }}
                          />
                        ))}
                      </div>
                      {/* Gantt bar */}
                      <GanttBar
                        item={item}
                        startDate={ganttStartDate}
                        dayWidth={dayWidth}
                        onClick={handleItemClick}
                      />
                    </div>
                  );
                });
              })}

              {/* Empty state at bottom */}
              {filteredItems.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16">
                  <CalendarDays className="w-8 h-8 text-[#333333] mb-3" strokeWidth={1.5} />
                  <p className="text-sm text-[#666666]">No hay documentos que coincidan</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Legend ─── */}
      <div className="flex items-center gap-5 px-1">
        {(
          [
            ['pendiente', 'Pendiente'],
            ['en_progreso', 'En Progreso'],
            ['en_revision', 'En Revisión'],
            ['aprobado', 'Aprobado'],
            ['completado', 'Completado'],
            ['atrasado', 'Atrasado'],
          ] as [EstadoItem, string][]
        ).map(([estado, label]) => (
          <div key={estado} className="flex items-center gap-1.5">
            <div
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ background: ESTADO_COLORS[estado] }}
            />
            <span className="text-[11px] text-[#666666]">{label}</span>
          </div>
        ))}
      </div>

      {/* ─── Task Detail Drawer ─── */}
      <TaskDetailDrawer
        item={selectedItem}
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedItem(null);
        }}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* ─── Task Edit Modal ─── */}
      <TaskEditModal
        key={`${editingItem?.id ?? 'new'}-${isModalOpen}`}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSave}
        item={editingItem}
      />
    </div>
  );
}
