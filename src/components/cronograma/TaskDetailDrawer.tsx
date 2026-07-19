import { TIPO_DOCUMENTO_LABELS, ESTADO_LABELS, ESTADO_COLORS, ESTADO_BG_COLORS } from '@/types/cronograma';
import type { CronogramaItem } from '@/types/cronograma';
import { X, User, Calendar, FileText, MessageSquare, Activity, Pencil, Trash2 } from 'lucide-react';
import ProgressBar from './ProgressBar';
import { trpc } from '@/lib/trpc';

interface TaskDetailDrawerProps {
  item: CronogramaItem | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (item: CronogramaItem) => void;
  onDelete: (item: CronogramaItem) => void;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return 'Sin fecha';
  const d = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return 'Sin fecha';
  return d.toLocaleDateString('es-CL', { month: 'short', day: 'numeric' });
}

export default function TaskDetailDrawer({ item, isOpen, onClose, onEdit, onDelete }: TaskDetailDrawerProps) {
  const activityQuery = trpc.cronograma.actividadLog.useQuery(
    { itemId: item?.id ?? 0 },
    { enabled: Boolean(item?.id && isOpen) },
  );
  if (!item) return null;

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className="fixed top-0 right-0 h-full z-50 transition-transform duration-300 ease-out flex flex-col"
        style={{
          width: 'min(400px, 100vw)',
          background: '#131a1e',
          borderLeft: '1px solid #2a353a',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a353a] shrink-0">
          <h2 className="font-medium text-[#edf1f2] text-sm truncate pr-4">{item.nombre}</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#2a353a] transition-colors text-[#748188] hover:text-[#edf1f2]"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Tipo & Estado badges */}
          <div className="flex items-center gap-2">
            <span
              className="text-xs font-medium px-2.5 py-1 rounded-md"
              style={{ background: '#2a353a', color: '#aeb9be' }}
            >
              {TIPO_DOCUMENTO_LABELS[item.tipoDocumento]}
            </span>
            <span
              className="text-xs font-medium px-2.5 py-1 rounded-md"
              style={{
                background: ESTADO_BG_COLORS[item.estado],
                color: ESTADO_COLORS[item.estado],
              }}
            >
              {ESTADO_LABELS[item.estado]}
            </span>
          </div>

          {/* Fechas */}
          <div className="space-y-3">
            <h3 className="text-xs font-medium text-[#748188] uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
              Fechas
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#101619] rounded-lg p-3 border border-[#2a353a]">
                <p className="text-[10px] text-[#748188] uppercase">Inicio</p>
                <p className="text-sm text-[#edf1f2] font-medium mt-0.5">{formatDate(item.fechaInicio)}</p>
              </div>
              <div className="bg-[#101619] rounded-lg p-3 border border-[#2a353a]">
                <p className="text-[10px] text-[#748188] uppercase">Límite</p>
                <p className="text-sm text-[#edf1f2] font-medium mt-0.5">{formatDate(item.fechaLimite)}</p>
              </div>
            </div>
            {item.fechaCompletado && (
              <div className="bg-[#101619] rounded-lg p-3 border border-[#2a353a]">
                <p className="text-[10px] text-[#748188] uppercase">Completado</p>
                <p className="text-sm font-medium mt-0.5" style={{ color: '#4ade80' }}>
                  {formatDate(item.fechaCompletado)}
                </p>
              </div>
            )}
          </div>

          {/* Responsable */}
          <div className="space-y-3">
            <h3 className="text-xs font-medium text-[#748188] uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" strokeWidth={1.5} />
              Responsable
            </h3>
            <div className="flex items-center gap-3 bg-[#101619] rounded-lg p-3 border border-[#2a353a]">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium shrink-0"
                style={{ background: 'rgba(200,117,61,0.15)', color: '#c8753d' }}
              >
                {item.responsable
                  ? item.responsable.split(' ').map((n) => n[0]).join('')
                  : '?'}
              </div>
              <div className="min-w-0">
                <p className="text-sm text-[#edf1f2] font-medium truncate">
                  {item.responsable || 'Sin asignar'}
                </p>
                {item.responsableEmail && (
                  <p className="text-xs text-[#748188] truncate">{item.responsableEmail}</p>
                )}
              </div>
            </div>
          </div>

          {/* Progreso */}
          <div className="space-y-3">
            <h3 className="text-xs font-medium text-[#748188] uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
              Progreso
            </h3>
            <div className="bg-[#101619] rounded-lg p-3 border border-[#2a353a]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-[#aeb9be]">{item.progresoPorcentaje}% completado</span>
                <span className="text-xs text-[#748188]">{item.etapa}</span>
              </div>
              <ProgressBar value={item.progresoPorcentaje} height="h-2" />
            </div>
          </div>

          {/* Notas */}
          {item.notas && (
            <div className="space-y-3">
              <h3 className="text-xs font-medium text-[#748188] uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.5} />
                Notas
              </h3>
              <div className="bg-[#101619] rounded-lg p-3 border border-[#2a353a]">
                <p className="text-xs text-[#aeb9be] leading-relaxed">{item.notas}</p>
              </div>
            </div>
          )}

          {/* Activity Log */}
          <div className="space-y-3">
            <h3 className="text-xs font-medium text-[#748188] uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" strokeWidth={1.5} />
              Historial
            </h3>
            <div className="space-y-2">
              {(activityQuery.data ?? []).map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-2.5 bg-[#101619] rounded-lg p-3 border border-[#2a353a]"
                >
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-medium shrink-0 mt-0.5"
                    style={{ background: 'rgba(200,117,61,0.15)', color: '#c8753d' }}
                  >
                    {(log.usuario ?? 'S').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-[#edf1f2]">
                      <span className="font-medium">{log.usuario ?? 'Sistema'}</span>{' '}
                      <span className="text-[#aeb9be]">{log.accion}</span>
                      {log.descripcion && (
                        <span className="font-medium" style={{ color: '#c8753d' }}> {log.descripcion}</span>
                      )}
                    </p>
                    <p className="text-[10px] text-[#748188] mt-0.5">{new Date(log.createdAt).toLocaleString('es-CL')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-2 px-5 py-4 border-t border-[#2a353a] shrink-0">
          <button onClick={() => onEdit(item)} className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-[#2a353a] px-3 py-2 text-sm text-[#edf1f2] hover:bg-[#2a353a]">
            <Pencil className="w-4 h-4" /> Editar
          </button>
          <button onClick={() => onDelete(item)} className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-red-950/40 px-3 py-2 text-sm text-red-400 hover:bg-red-950/70">
            <Trash2 className="w-4 h-4" /> Eliminar
          </button>
        </div>
      </div>
    </>
  );
}
