import { useState, useEffect } from 'react';
import { TIPO_DOCUMENTO_LABELS, ESTADO_LABELS } from '@/types/cronograma';
import type { CronogramaItem, TipoDocumento, EstadoItem } from '@/types/cronograma';
import { X } from 'lucide-react';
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
  onSave: (item: Partial<CronogramaItem>) => void;
  item?: CronogramaItem | null;
}

const tipoOptions: TipoDocumento[] = ['calidad', 'hse', 'medio_ambiente', 'revision_presupuesto', 'aprobacion_presupuesto'];
const estadoOptions: EstadoItem[] = ['pendiente', 'en_progreso', 'en_revision', 'aprobado', 'rechazado', 'completado', 'atrasado'];

export default function TaskEditModal({ isOpen, onClose, onSave, item }: TaskEditModalProps) {
  const isEditing = !!item;

  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState<TipoDocumento>('calidad');
  const [responsable, setResponsable] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaLimite, setFechaLimite] = useState('');
  const [estado, setEstado] = useState<EstadoItem>('pendiente');
  const [progreso, setProgreso] = useState(0);
  const [notas, setNotas] = useState('');

  useEffect(() => {
    if (item) {
      setNombre(item.nombre);
      setTipo(item.tipoDocumento);
      setResponsable(item.responsable || '');
      setFechaInicio(item.fechaInicio);
      setFechaLimite(item.fechaLimite);
      setEstado(item.estado);
      setProgreso(item.progresoPorcentaje);
      setNotas(item.notas || '');
    } else {
      setNombre('');
      setTipo('calidad');
      setResponsable('');
      setFechaInicio('');
      setFechaLimite('');
      setEstado('pendiente');
      setProgreso(0);
      setNotas('');
    }
  }, [item, isOpen]);

  const handleSave = () => {
    onSave({
      nombre,
      tipoDocumento: tipo,
      responsable: responsable || null,
      fechaInicio,
      fechaLimite,
      estado,
      progresoPorcentaje: progreso,
      notas: notas || null,
    });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="sm:max-w-lg border border-[#1f1f1f] p-0 overflow-hidden gap-0"
        style={{ background: '#111111' }}
      >
        {/* Header */}
        <DialogHeader className="px-5 py-4 border-b border-[#1f1f1f]">
          <DialogTitle className="text-sm font-medium text-[#ededed]">
            {isEditing ? 'Editar Documento' : 'Nuevo Documento'}
          </DialogTitle>
        </DialogHeader>

        {/* Form */}
        <div className="px-5 py-4 space-y-4 max-h-[60vh] overflow-y-auto">
          {/* Nombre */}
          <div className="space-y-1.5">
            <Label className="text-xs text-[#a1a1a1]">Nombre</Label>
            <Input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Nombre del documento"
              className="h-9 text-sm bg-[#0e0e0e] border-[#1f1f1f] text-[#ededed] placeholder:text-[#666666] focus:border-[#d4a373] focus:ring-[#d4a373]"
            />
          </div>

          {/* Tipo & Estado */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-[#a1a1a1]">Tipo</Label>
              <Select value={tipo} onValueChange={(v) => setTipo(v as TipoDocumento)}>
                <SelectTrigger className="h-9 text-sm bg-[#0e0e0e] border-[#1f1f1f] text-[#ededed]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#111111] border-[#1f1f1f]">
                  {tipoOptions.map((t) => (
                    <SelectItem key={t} value={t} className="text-xs text-[#ededed]">
                      {TIPO_DOCUMENTO_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-[#a1a1a1]">Estado</Label>
              <Select value={estado} onValueChange={(v) => setEstado(v as EstadoItem)}>
                <SelectTrigger className="h-9 text-sm bg-[#0e0e0e] border-[#1f1f1f] text-[#ededed]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#111111] border-[#1f1f1f]">
                  {estadoOptions.map((s) => (
                    <SelectItem key={s} value={s} className="text-xs text-[#ededed]">
                      {ESTADO_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Responsable */}
          <div className="space-y-1.5">
            <Label className="text-xs text-[#a1a1a1]">Responsable</Label>
            <Input
              value={responsable}
              onChange={(e) => setResponsable(e.target.value)}
              placeholder="Nombre del responsable"
              className="h-9 text-sm bg-[#0e0e0e] border-[#1f1f1f] text-[#ededed] placeholder:text-[#666666] focus:border-[#d4a373] focus:ring-[#d4a373]"
            />
          </div>

          {/* Fechas */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-[#a1a1a1]">Fecha Inicio</Label>
              <Input
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="h-9 text-sm bg-[#0e0e0e] border-[#1f1f1f] text-[#ededed] focus:border-[#d4a373] focus:ring-[#d4a373]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-[#a1a1a1]">Fecha Límite</Label>
              <Input
                type="date"
                value={fechaLimite}
                onChange={(e) => setFechaLimite(e.target.value)}
                className="h-9 text-sm bg-[#0e0e0e] border-[#1f1f1f] text-[#ededed] focus:border-[#d4a373] focus:ring-[#d4a373]"
              />
            </div>
          </div>

          {/* Progreso */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-[#a1a1a1]">Progreso</Label>
              <span className="text-xs text-[#d4a373] font-medium">{progreso}%</span>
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
            <Label className="text-xs text-[#a1a1a1]">Notas</Label>
            <Textarea
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Notas adicionales..."
              rows={3}
              className="text-sm bg-[#0e0e0e] border-[#1f1f1f] text-[#ededed] placeholder:text-[#666666] focus:border-[#d4a373] focus:ring-[#d4a373] resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-[#1f1f1f]">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150"
            style={{ background: '#111111', border: '1px solid #1f1f1f', color: '#a1a1a1' }}
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all duration-150"
            style={{ background: '#d4a373' }}
          >
            Guardar
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
