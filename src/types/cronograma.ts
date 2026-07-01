export type TipoDocumento = 'calidad' | 'hse' | 'medio_ambiente' | 'revision_presupuesto' | 'aprobacion_presupuesto';
export type EstadoItem = 'pendiente' | 'en_progreso' | 'en_revision' | 'aprobado' | 'rechazado' | 'completado' | 'atrasado';
export type Prioridad = 'baja' | 'media' | 'alta' | 'critica';
export type EtapaFlujo = 'elaboracion' | 'revision' | 'aprobacion' | 'completado' | 'atrasado';

export interface CronogramaItem {
  id: number;
  projectId: number | null;
  tipoDocumento: TipoDocumento;
  nombre: string;
  descripcion: string | null;
  responsable: string | null;
  responsableEmail: string | null;
  etapa: EtapaFlujo;
  fechaInicio: string;
  fechaLimite: string;
  fechaCompletado: string | null;
  diasAlertar: number;
  dependenciaId: number | null;
  prioridad: Prioridad;
  estado: EstadoItem;
  progresoPorcentaje: number;
  notas: string | null;
  createdAt: string;
  updatedAt: string;
}

export const TIPO_DOCUMENTO_LABELS: Record<TipoDocumento, string> = {
  calidad: 'Calidad',
  hse: 'HSE',
  medio_ambiente: 'Medio Ambiente',
  revision_presupuesto: 'Revisión Presupuesto',
  aprobacion_presupuesto: 'Aprobación Presupuesto'
};

export const ESTADO_LABELS: Record<EstadoItem, string> = {
  pendiente: 'Pendiente',
  en_progreso: 'En Progreso',
  en_revision: 'En Revisión',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
  completado: 'Completado',
  atrasado: 'Atrasado'
};

export const ESTADO_COLORS: Record<EstadoItem, string> = {
  pendiente: '#333333',
  en_progreso: '#d4a373',
  en_revision: '#60a5fa',
  aprobado: '#4ade80',
  rechazado: '#f87171',
  completado: '#4ade80',
  atrasado: '#f87171'
};

export const ESTADO_BG_COLORS: Record<EstadoItem, string> = {
  pendiente: 'rgba(102,102,102,0.1)',
  en_progreso: 'rgba(212,163,115,0.1)',
  en_revision: 'rgba(96,165,250,0.1)',
  aprobado: 'rgba(74,222,128,0.1)',
  rechazado: 'rgba(248,113,113,0.1)',
  completado: 'rgba(74,222,128,0.1)',
  atrasado: 'rgba(248,113,113,0.15)'
};
