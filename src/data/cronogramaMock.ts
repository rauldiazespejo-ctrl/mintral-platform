import type { CronogramaItem } from '@/types/cronograma';

export const cronogramaMockData: CronogramaItem[] = [
  {
    id: 1, projectId: 1, tipoDocumento: 'calidad', nombre: 'ISO 9001', descripcion: 'Certificación sistema de gestión de calidad', responsable: 'Carlos Méndez', responsableEmail: 'cmendez@minera.cl', etapa: 'completado', fechaInicio: '2025-07-01', fechaLimite: '2025-07-08', fechaCompletado: '2025-07-08', diasAlertar: 2, dependenciaId: null, prioridad: 'alta', estado: 'completado', progresoPorcentaje: 100, notas: 'Documento certificado y aprobado', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-08T00:00:00Z',
  },
  {
    id: 2, projectId: 1, tipoDocumento: 'medio_ambiente', nombre: 'ISO 14001', descripcion: 'Certificación sistema de gestión ambiental', responsable: 'Carlos Méndez', responsableEmail: 'cmendez@minera.cl', etapa: 'completado', fechaInicio: '2025-07-08', fechaLimite: '2025-07-11', fechaCompletado: '2025-07-11', diasAlertar: 2, dependenciaId: 1, prioridad: 'alta', estado: 'completado', progresoPorcentaje: 100, notas: 'Auditoría externa aprobada', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-11T00:00:00Z',
  },
  {
    id: 3, projectId: 1, tipoDocumento: 'hse', nombre: 'Plan SSO', descripcion: 'Plan de Seguridad y Salud Ocupacional', responsable: 'Pedro Vega', responsableEmail: 'pvega@minera.cl', etapa: 'elaboracion', fechaInicio: '2025-07-15', fechaLimite: '2025-07-25', fechaCompletado: null, diasAlertar: 3, dependenciaId: null, prioridad: 'critica', estado: 'en_progreso', progresoPorcentaje: 45, notas: 'En revisión por el comité de seguridad', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-20T00:00:00Z',
  },
  {
    id: 4, projectId: 1, tipoDocumento: 'medio_ambiente', nombre: 'DIA/EIA', descripcion: 'Declaración de Impacto Ambiental / Estudio de Impacto Ambiental', responsable: 'Ana Rojas', responsableEmail: 'arojas@minera.cl', etapa: 'elaboracion', fechaInicio: '2025-07-10', fechaLimite: '2025-07-28', fechaCompletado: null, diasAlertar: 3, dependenciaId: 2, prioridad: 'critica', estado: 'en_progreso', progresoPorcentaje: 30, notas: 'Pendiente información de fauna y flora', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-18T00:00:00Z',
  },
  {
    id: 5, projectId: 1, tipoDocumento: 'revision_presupuesto', nombre: 'Elaboración Presupuesto', descripcion: 'Elaboración del presupuesto base del proyecto', responsable: 'Carlos Méndez', responsableEmail: 'cmendez@minera.cl', etapa: 'completado', fechaInicio: '2025-07-01', fechaLimite: '2025-07-12', fechaCompletado: '2025-07-12', diasAlertar: 2, dependenciaId: null, prioridad: 'alta', estado: 'completado', progresoPorcentaje: 100, notas: 'Presupuesto aprobado internamente', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-12T00:00:00Z',
  },
  {
    id: 6, projectId: 1, tipoDocumento: 'revision_presupuesto', nombre: 'Revisión Técnica', descripcion: 'Revisión técnica del presupuesto por ingeniería', responsable: 'Pedro Vega', responsableEmail: 'pvega@minera.cl', etapa: 'completado', fechaInicio: '2025-07-13', fechaLimite: '2025-07-16', fechaCompletado: '2025-07-16', diasAlertar: 1, dependenciaId: 5, prioridad: 'alta', estado: 'completado', progresoPorcentaje: 100, notas: 'Revisión técnica completada sin observaciones', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-16T00:00:00Z',
  },
  {
    id: 7, projectId: 1, tipoDocumento: 'aprobacion_presupuesto', nombre: 'Ajuste Parámetros Variables', descripcion: 'Ajuste de parámetros variables del presupuesto', responsable: 'Carlos Méndez', responsableEmail: 'cmendez@minera.cl', etapa: 'revision', fechaInicio: '2025-07-17', fechaLimite: '2025-07-23', fechaCompletado: null, diasAlertar: 2, dependenciaId: 6, prioridad: 'media', estado: 'en_progreso', progresoPorcentaje: 70, notas: 'Ajustando índices de precios y materiales', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-21T00:00:00Z',
  },
  {
    id: 8, projectId: 1, tipoDocumento: 'hse', nombre: 'Plan Cierre Faena', descripcion: 'Plan de cierre de faena minera', responsable: 'Pedro Vega', responsableEmail: 'pvega@minera.cl', etapa: 'elaboracion', fechaInicio: '2025-07-28', fechaLimite: '2025-08-06', fechaCompletado: null, diasAlertar: 3, dependenciaId: null, prioridad: 'alta', estado: 'pendiente', progresoPorcentaje: 0, notas: 'Pendiente inicio de elaboración', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-01T00:00:00Z',
  },
  {
    id: 9, projectId: 1, tipoDocumento: 'calidad', nombre: 'Manual de Calidad', descripcion: 'Manual del sistema de gestión de calidad', responsable: 'Ana Rojas', responsableEmail: 'arojas@minera.cl', etapa: 'elaboracion', fechaInicio: '2025-07-12', fechaLimite: '2025-07-22', fechaCompletado: null, diasAlertar: 2, dependenciaId: 1, prioridad: 'media', estado: 'en_progreso', progresoPorcentaje: 60, notas: 'Redactando procedimientos principales', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-19T00:00:00Z',
  },
  {
    id: 10, projectId: 1, tipoDocumento: 'calidad', nombre: 'Procedimientos Calidad', descripcion: 'Procedimientos operacionales de calidad', responsable: 'Ana Rojas', responsableEmail: 'arojas@minera.cl', etapa: 'elaboracion', fechaInicio: '2025-07-25', fechaLimite: '2025-08-03', fechaCompletado: null, diasAlertar: 2, dependenciaId: 9, prioridad: 'media', estado: 'pendiente', progresoPorcentaje: 0, notas: 'Esperando aprobación del manual de calidad', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-01T00:00:00Z',
  },
  {
    id: 11, projectId: 1, tipoDocumento: 'medio_ambiente', nombre: 'ARMP', descripcion: 'Acta de Recepción de Medioambiente del Proyecto', responsable: 'Pedro Vega', responsableEmail: 'pvega@minera.cl', etapa: 'elaboracion', fechaInicio: '2025-07-26', fechaLimite: '2025-08-02', fechaCompletado: null, diasAlertar: 3, dependenciaId: 4, prioridad: 'alta', estado: 'pendiente', progresoPorcentaje: 0, notas: 'Depende de la aprobación del DIA/EIA', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-01T00:00:00Z',
  },
  {
    id: 12, projectId: 1, tipoDocumento: 'hse', nombre: 'ARMP HSE', descripcion: 'Acta de Recepción de Medioambiente HSE', responsable: 'Laura Díaz', responsableEmail: 'ldiaz@minera.cl', etapa: 'elaboracion', fechaInicio: '2025-07-20', fechaLimite: '2025-07-30', fechaCompletado: null, diasAlertar: 3, dependenciaId: null, prioridad: 'media', estado: 'pendiente', progresoPorcentaje: 0, notas: 'En preparación inicial', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-01T00:00:00Z',
  },
  {
    id: 13, projectId: 1, tipoDocumento: 'medio_ambiente', nombre: 'SERNAGEOMIN', descripcion: 'Presentación ante SERNAGEOMIN', responsable: 'Carlos Méndez', responsableEmail: 'cmendez@minera.cl', etapa: 'completado', fechaInicio: '2025-07-05', fechaLimite: '2025-07-07', fechaCompletado: '2025-07-07', diasAlertar: 1, dependenciaId: null, prioridad: 'critica', estado: 'completado', progresoPorcentaje: 100, notas: 'Presentación exitosa ante el servicio', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-07T00:00:00Z',
  },
  {
    id: 14, projectId: 1, tipoDocumento: 'hse', nombre: 'Plan Emergencias', descripcion: 'Plan de respuesta a emergencias', responsable: 'Laura Díaz', responsableEmail: 'ldiaz@minera.cl', etapa: 'elaboracion', fechaInicio: '2025-08-01', fechaLimite: '2025-08-08', fechaCompletado: null, diasAlertar: 2, dependenciaId: null, prioridad: 'alta', estado: 'pendiente', progresoPorcentaje: 0, notas: 'Programado para inicio de agosto', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-01T00:00:00Z',
  },
  {
    id: 15, projectId: 1, tipoDocumento: 'medio_ambiente', nombre: 'Plan Manejo Residuos', descripcion: 'Plan de manejo de residuos peligrosos y no peligrosos', responsable: 'Ana Rojas', responsableEmail: 'arojas@minera.cl', etapa: 'elaboracion', fechaInicio: '2025-07-29', fechaLimite: '2025-08-07', fechaCompletado: null, diasAlertar: 3, dependenciaId: null, prioridad: 'media', estado: 'pendiente', progresoPorcentaje: 0, notas: 'Recopilando información de proveedores', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-01T00:00:00Z',
  },
  {
    id: 16, projectId: 1, tipoDocumento: 'medio_ambiente', nombre: 'Plan Prevención Impactos', descripcion: 'Plan de prevención de impactos ambientales', responsable: 'Pedro Vega', responsableEmail: 'pvega@minera.cl', etapa: 'elaboracion', fechaInicio: '2025-08-01', fechaLimite: '2025-08-10', fechaCompletado: null, diasAlertar: 3, dependenciaId: null, prioridad: 'media', estado: 'pendiente', progresoPorcentaje: 0, notas: 'Programado para agosto', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-01T00:00:00Z',
  },
  {
    id: 17, projectId: 1, tipoDocumento: 'revision_presupuesto', nombre: 'Revisión Comercial', descripcion: 'Revisión comercial del presupuesto', responsable: 'Ana Rojas', responsableEmail: 'arojas@minera.cl', etapa: 'revision', fechaInicio: '2025-07-24', fechaLimite: '2025-07-28', fechaCompletado: null, diasAlertar: 2, dependenciaId: 7, prioridad: 'alta', estado: 'pendiente', progresoPorcentaje: 0, notas: 'Esperando ajuste de parámetros', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-01T00:00:00Z',
  },
  {
    id: 18, projectId: 1, tipoDocumento: 'aprobacion_presupuesto', nombre: 'Aprobación Final', descripcion: 'Aprobación final del presupuesto del proyecto', responsable: null, responsableEmail: null, etapa: 'aprobacion', fechaInicio: '2025-08-04', fechaLimite: '2025-08-07', fechaCompletado: null, diasAlertar: 1, dependenciaId: 17, prioridad: 'critica', estado: 'pendiente', progresoPorcentaje: 0, notas: 'Pendiente asignación de aprobador', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-01T00:00:00Z',
  },
  {
    id: 19, projectId: 1, tipoDocumento: 'hse', nombre: 'Protocolos Altura', descripcion: 'Protocolos de trabajo en altura', responsable: 'Laura Díaz', responsableEmail: 'ldiaz@minera.cl', etapa: 'elaboracion', fechaInicio: '2025-08-01', fechaLimite: '2025-08-06', fechaCompletado: null, diasAlertar: 2, dependenciaId: null, prioridad: 'media', estado: 'pendiente', progresoPorcentaje: 0, notas: 'Elaboración programada', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-01T00:00:00Z',
  },
  {
    id: 20, projectId: 1, tipoDocumento: 'hse', nombre: 'Seguros RC', descripcion: 'Pólizas de seguros de responsabilidad civil', responsable: 'Carlos Méndez', responsableEmail: 'cmendez@minera.cl', etapa: 'completado', fechaInicio: '2025-07-03', fechaLimite: '2025-07-05', fechaCompletado: '2025-07-05', diasAlertar: 1, dependenciaId: null, prioridad: 'alta', estado: 'completado', progresoPorcentaje: 100, notas: 'Pólizas contratadas y validadas', createdAt: '2025-07-01T00:00:00Z', updatedAt: '2025-07-05T00:00:00Z',
  },
];
