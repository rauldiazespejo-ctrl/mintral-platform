import { useState } from 'react';
import { TIPO_DOCUMENTO_LABELS, ESTADO_LABELS } from '@/types/cronograma';
import type { CronogramaItem, TipoDocumento, EstadoItem } from '@/types/cronograma';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface TaskEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: Partial<CronogramaItem>) => Promise<boolean>;
  item?: CronogramaItem | null;
}

const tipoOptions: TipoDocumento[] = ['calidad', 'hse', 'medio_ambiente', 'revision_presupuesto', 'aprobacion_presupuesto'];
const estadoOptions: EstadoItem[] = ['pendiente', 'en_progreso', 'en_revision', 'aprobado', 'rechazado', 'completado', 'atrasado'];

export default function TaskEditModal({ isOpen, onClose, onSave, item }: TaskEditModalProps) {
  const isEditing = !!item;

  const [nombre, setNombre] = useState(item?.nombre ?? '');
  const [tipo, setTipo] = useState<TipoDocumento>(item?.tipoDocumento ?? 'calidad');
  const [responsable, setResponsable] = useState(item?.responsable ?? '');
  const [fechaInicio, setFechaInicio] = useState(item?.fechaInicio ?? '');
  const [fechaLimite, setFechaLimite] = useState(item?.fechaLimite ?? '');
  const [estado, setEstado] = useState<EstadoItem>(item?.estado ?? 'pendiente');
  const [progreso, setProgreso] = useState(item?.progresoPorcentaje ?? 0);
  const [notas, setNotas] = useState(item?.notas ?? '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!nombre.trim() || isSaving) return;
    setIsSaving(true);
    const saved = await onSave({
      nombre,
      tipoDocumento: tipo,
      responsable: responsable || null,
      fechaInicio,
      fechaLimite,
      estado,
      progresoPorcentaje: progreso,
      notas: notas || null,
    });
    setIsSaving(false);
    if (saved) onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="sm:max-w-lg border border-[#2a353a] p-0 overflow-hidden gap-0"
        style={{ background: '#131a1e' }}
      >
        {/* Header */}
        <DialogHeader className="px-5 py-4 border-b border-[#2a353a]">
          <DialogTitle className="text-sm font-medium text-[#edf1f2]">
            {isEditing ? 'Editar Documento' : 'Nuevo Documento'}
          </DialogTitle>
        </DialogHeader>

        {/* Form */}
        <div className="px-5 py-4 space-y-4 max-h-[60vh] overflow-y-auto">
          {/* Nombre */}
          <div className="space-y-1.5">
            <Label className="text-xs text-[#aeb9be]">Nombre</Label>
            <Input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Nombre del documento"
              className="h-9 text-sm bg-[#101619] border-[#2a353a] text-[#edf1f2] placeholder:text-[#748188] focus:border-[#c8753d] focus:ring-[#c8753d]"
            />
          </div>

          {/* Tipo & Estado */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-[#aeb9be]">Tipo</Label>
              <Select value={tipo} onValueChange={(v) => setTipo(v as TipoDocumento)}>
                <SelectTrigger className="h-9 text-sm bg-[#101619] border-[#2a353a] text-[#edf1f2]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#131a1e] border-[#2a353a]">
                  {tipoOptions.map((t) => (
                    <SelectItem key={t} value={t} className="text-xs text-[#edf1f2]">
                      {TIPO_DOCUMENTO_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-[#aeb9be]">Estado</Label>
              <Select value={estado} onValueChange={(v) => setEstado(v as EstadoItem)}>
                <SelectTrigger className="h-9 text-sm bg-[#101619] border-[#2a353a] text-[#edf1f2]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#131a1e] border-[#2a353a]">
                  {estadoOptions.map((s) => (
                    <SelectItem key={s} value={s} className="text-xs text-[#edf1f2]">
                      {ESTADO_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Responsable */}
          <div className="space-y-1.5">
            <Label className="text-xs text-[#aeb9be]">Responsable</Label>
            <Input
              value={responsable}
              onChange={(e) => setResponsable(e.target.value)}
              placeholder="Nombre del responsable"
              className="h-9 text-sm bg-[#101619] border-[#2a353a] text-[#edf1f2] placeholder:text-[#748188] focus:border-[#c8753d] focus:ring-[#c8753d]"
            />
          </div>

          {/* Fechas */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-[#aeb9be]">Fecha Inicio</Label>
              <Input
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="h-9 text-sm bg-[#101619] border-[#2a353a] text-[#edf1f2] focus:border-[#c8753d] focus:ring-[#c8753d]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-[#aeb9be]">Fecha Límite</Label>
              <Input
                type="date"
                value={fechaLimite}
                onChange={(e) => setFechaLimite(e.target.value)}
                className="h-9 text-sm bg-[#101619] border-[#2a353a] text-[#edf1f2] focus:border-[#c8753d] focus:ring-[#c8753d]"
              />
            </div>
          </div>

          {/* Progreso */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-[#aeb9be]">Progreso</Label>
              <span className="text-xs text-[#c8753d] font-medium">{progreso}%</span>
            </div>
            <Slider
              value={[progreso]}
              onValueChange={(v) => setProgreso(v[0])}
              min={0}
              max={100}
              step={5}
              className="py-1"
            />
          </div>

          {/* Notas */}
          <div className="space-y-1.5">
            <Label className="text-xs text-[#aeb9be]">Notas</Label>
            <Textarea
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Notas adicionales..."
              rows={3}
              className="text-sm bg-[#101619] border-[#2a353a] text-[#edf1f2] placeholder:text-[#748188] focus:border-[#c8753d] focus:ring-[#c8753d] resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-[#2a353a]">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150"
            style={{ background: '#131a1e', border: '1px solid #2a353a', color: '#aeb9be' }}
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={!nombre.trim() || isSaving}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all duration-150"
            style={{ background: '#c8753d' }}
          >
            {isSaving ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
