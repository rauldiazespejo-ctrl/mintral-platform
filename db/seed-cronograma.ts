import { getDb } from "../api/queries/connection";
import { cronogramaItems, cronogramaActividadLog, cronogramaAlertas, projects } from "./schema";

async function seedCronograma() {
  const db = getDb();

  // Find the project "Proyecto Rajo Norte — Fase II"
  const allProjects = await db.select().from(projects);
  const project = allProjects.find(p => p.name === "Proyecto Rajo Norte — Fase II");

  if (!project) {
    console.error("❌ Proyecto 'Proyecto Rajo Norte — Fase II' no encontrado. Ejecuta seed.ts primero.");
    process.exit(1);
  }

  const projectId = project.id;
  console.log(`✅ Project found: ${project.name} (id=${projectId})`);

  // Helper to insert a single item and return its id
  const insertItem = async (data: typeof cronogramaItems.$inferInsert) => {
    const [result] = await db.insert(cronogramaItems).values(data).returning({ id: cronogramaItems.id });
    return result.id;
  };

  // ─── Calidad items (5) ──────────────────────────────────
  const idIso9001 = await insertItem({
    projectId,
    tipoDocumento: "calidad",
    nombre: "Certificado ISO 9001",
    descripcion: "Certificación del sistema de gestión de calidad para el proyecto minero. Incluye auditoría interna y externa.",
    responsable: "Carlos Méndez",
    responsableEmail: "cmendez@empresa.cl",
    etapa: "completado",
    fechaInicio: new Date("2025-07-01"),
    fechaLimite: new Date("2025-07-15"),
    fechaCompletado: new Date("2025-07-12"),
    diasAlertar: 3,
    prioridad: "alta",
    estado: "completado",
    progresoPorcentaje: 100,
    notas: "Auditoría externa aprobada sin observaciones mayores.",
  });

  const idIso14001 = await insertItem({
    projectId,
    tipoDocumento: "calidad",
    nombre: "Certificado ISO 14001",
    descripcion: "Certificación del sistema de gestión ambiental. Requisito obligatorio para faenas mineras.",
    responsable: "Carlos Méndez",
    responsableEmail: "cmendez@empresa.cl",
    etapa: "completado",
    fechaInicio: new Date("2025-07-01"),
    fechaLimite: new Date("2025-07-20"),
    fechaCompletado: new Date("2025-07-18"),
    diasAlertar: 3,
    prioridad: "alta",
    estado: "completado",
    progresoPorcentaje: 100,
    notas: "Certificado emitido por organismo acreditado.",
  });

  const idManualCalidad = await insertItem({
    projectId,
    tipoDocumento: "calidad",
    nombre: "Manual de Calidad",
    descripcion: "Documento rector del sistema de gestión de calidad del proyecto Rajo Norte Fase II.",
    responsable: "Ana Rojas",
    responsableEmail: "arojas@empresa.cl",
    etapa: "elaboracion",
    fechaInicio: new Date("2025-07-15"),
    fechaLimite: new Date("2025-08-05"),
    diasAlertar: 3,
    prioridad: "media",
    estado: "en_progreso",
    progresoPorcentaje: 60,
    notas: "Sección 3 y 4 completadas. Pendiente revisión de procedimientos operativos.",
  });

  const idProcCalidad = await insertItem({
    projectId,
    tipoDocumento: "calidad",
    nombre: "Procedimientos de Control de Calidad",
    descripcion: "Procedimientos específicos de inspección, ensayos y control dimensional para cada partida del proyecto.",
    responsable: "Ana Rojas",
    responsableEmail: "arojas@empresa.cl",
    etapa: "elaboracion",
    fechaInicio: new Date("2025-07-22"),
    fechaLimite: new Date("2025-08-12"),
    diasAlertar: 5,
    prioridad: "media",
    estado: "pendiente",
    progresoPorcentaje: 0,
    notas: "En espera de finalización del Manual de Calidad.",
  });

  const idPlanCalidad = await insertItem({
    projectId,
    tipoDocumento: "calidad",
    nombre: "Plan de Calidad del Proyecto",
    descripcion: "Plan maestro de calidad que define objetivos, responsabilidades, recursos y cronograma de actividades de calidad.",
    responsable: "Pedro Vega",
    responsableEmail: "pvega@empresa.cl",
    etapa: "elaboracion",
    fechaInicio: new Date("2025-07-18"),
    fechaLimite: new Date("2025-08-02"),
    diasAlertar: 3,
    prioridad: "alta",
    estado: "pendiente",
    progresoPorcentaje: 0,
    notas: "Pendiente aprobación del presupuesto para asignación de recursos.",
  });

  // ─── HSE items (6) ──────────────────────────────────────
  const idPlanSSO = await insertItem({
    projectId,
    tipoDocumento: "hse",
    nombre: "Plan de Seguridad y Salud Ocupacional",
    descripcion: "Plan de seguridad y salud ocupacional conforme a D.S. 594 y normativa minera vigente.",
    responsable: "Pedro Vega",
    responsableEmail: "pvega@empresa.cl",
    etapa: "elaboracion",
    fechaInicio: new Date("2025-07-05"),
    fechaLimite: new Date("2025-08-10"),
    diasAlertar: 3,
    prioridad: "critica",
    estado: "en_progreso",
    progresoPorcentaje: 45,
    notas: "Matriz de riesgos completada. Pendiente definición de protocolos específicos.",
  });

  const idARMP = await insertItem({
    projectId,
    tipoDocumento: "hse",
    nombre: "Análisis de Riesgos (ARMP)",
    descripcion: "Análisis de Riesgos de la Actividad Minera y sus Partes asociado al proyecto.",
    responsable: "Pedro Vega",
    responsableEmail: "pvega@empresa.cl",
    etapa: "elaboracion",
    fechaInicio: new Date("2025-07-20"),
    fechaLimite: new Date("2025-08-15"),
    diasAlertar: 5,
    prioridad: "critica",
    estado: "pendiente",
    progresoPorcentaje: 0,
    dependenciaId: idProcCalidad, // depende de Procedimientos de Control de Calidad
    notas: "Bloqueado hasta completar los procedimientos operativos.",
  });

  const idSernageomin = await insertItem({
    projectId,
    tipoDocumento: "hse",
    nombre: "Registro SERNAGEOMIN",
    descripcion: "Inscripción del proyecto en el Registro de Proveedores y Contratistas de SERNAGEOMIN.",
    responsable: "Carlos Méndez",
    responsableEmail: "cmendez@empresa.cl",
    etapa: "completado",
    fechaInicio: new Date("2025-06-15"),
    fechaLimite: new Date("2025-07-10"),
    fechaCompletado: new Date("2025-07-08"),
    diasAlertar: 3,
    prioridad: "alta",
    estado: "completado",
    progresoPorcentaje: 100,
    notas: "Registro aprobado. N° de inscripción: SGM-2025-08472.",
  });

  const idPlanEmergencias = await insertItem({
    projectId,
    tipoDocumento: "hse",
    nombre: "Plan de Emergencias",
    descripcion: "Plan de preparación y respuesta a emergencias incluyendo evacuación, incendio y derrames.",
    responsable: "Laura Díaz",
    responsableEmail: "ldiaz@empresa.cl",
    etapa: "elaboracion",
    fechaInicio: new Date("2025-07-25"),
    fechaLimite: new Date("2025-08-20"),
    diasAlertar: 3,
    prioridad: "alta",
    estado: "pendiente",
    progresoPorcentaje: 0,
    notas: "Se requiere levantamiento de áreas de evacuación en terreno.",
  });

  const idProtocolosAltura = await insertItem({
    projectId,
    tipoDocumento: "hse",
    nombre: "Protocolos Trabajo en Altura",
    descripcion: "Protocolos de trabajo seguro en altura para instalación de estructuras y equipos.",
    responsable: "Laura Díaz",
    responsableEmail: "ldiaz@empresa.cl",
    etapa: "elaboracion",
    fechaInicio: new Date("2025-07-28"),
    fechaLimite: new Date("2025-08-15"),
    diasAlertar: 5,
    prioridad: "alta",
    estado: "pendiente",
    progresoPorcentaje: 0,
    notas: "Pendiente definición de altitudes críticas del proyecto.",
  });

  const idSegurosRC = await insertItem({
    projectId,
    tipoDocumento: "hse",
    nombre: "Seguros Responsabilidad Civil",
    descripcion: "Contratación de pólizas de seguro de responsabilidad civil y daños a terceros.",
    responsable: "Carlos Méndez",
    responsableEmail: "cmendez@empresa.cl",
    etapa: "completado",
    fechaInicio: new Date("2025-06-20"),
    fechaLimite: new Date("2025-07-15"),
    fechaCompletado: new Date("2025-07-10"),
    diasAlertar: 3,
    prioridad: "alta",
    estado: "completado",
    progresoPorcentaje: 100,
    notas: "Póliza vigente hasta 31/12/2026. Cobertura: $5.000M CLP.",
  });

  // ─── Medio Ambiente items (4) ───────────────────────────
  const idDIA = await insertItem({
    projectId,
    tipoDocumento: "medio_ambiente",
    nombre: "Declaración de Impacto Ambiental (DIA)",
    descripcion: "Declaración de Impacto Ambiental presentada ante el Servicio de Evaluación Ambiental (SEA).",
    responsable: "Ana Rojas",
    responsableEmail: "arojas@empresa.cl",
    etapa: "elaboracion",
    fechaInicio: new Date("2025-06-01"),
    fechaLimite: new Date("2025-08-30"),
    diasAlertar: 7,
    prioridad: "critica",
    estado: "en_progreso",
    progresoPorcentaje: 30,
    notas: "Estudios de línea base completados. Pendiente modelaje de impacto acústico.",
  });

  const idPlanCierre = await insertItem({
    projectId,
    tipoDocumento: "medio_ambiente",
    nombre: "Plan de Cierre de Faena",
    descripcion: "Plan de cierre, post-cierre y abandono de la faena minera conforme a Ley 20.551.",
    responsable: "Pedro Vega",
    responsableEmail: "pvega@empresa.cl",
    etapa: "elaboracion",
    fechaInicio: new Date("2025-07-20"),
    fechaLimite: new Date("2025-09-15"),
    diasAlertar: 5,
    prioridad: "alta",
    estado: "pendiente",
    progresoPorcentaje: 0,
    notas: "Requiere estimaciones de reservas actualizadas.",
  });

  const idPlanResiduos = await insertItem({
    projectId,
    tipoDocumento: "medio_ambiente",
    nombre: "Plan de Manejo de Residuos",
    descripcion: "Plan de manejo de residuos peligrosos, no peligrosos y valorizables generados en la faena.",
    responsable: "Laura Díaz",
    responsableEmail: "ldiaz@empresa.cl",
    etapa: "elaboracion",
    fechaInicio: new Date("2025-07-22"),
    fechaLimite: new Date("2025-08-25"),
    diasAlertar: 3,
    prioridad: "media",
    estado: "pendiente",
    progresoPorcentaje: 0,
    notas: "Caracterización de residuos en curso.",
  });

  const idPlanPrevencion = await insertItem({
    projectId,
    tipoDocumento: "medio_ambiente",
    nombre: "Plan de Prevención de Impactos",
    descripcion: "Plan de prevención, mitigación y compensación de impactos ambientales del proyecto.",
    responsable: "Ana Rojas",
    responsableEmail: "arojas@empresa.cl",
    etapa: "elaboracion",
    fechaInicio: new Date("2025-08-01"),
    fechaLimite: new Date("2025-08-30"),
    diasAlertar: 5,
    prioridad: "alta",
    estado: "pendiente",
    progresoPorcentaje: 0,
    dependenciaId: idDIA, // depende de DIA
    notas: "Depende de la aprobación preliminar de la DIA.",
  });

  // ─── Presupuesto items (5) ──────────────────────────────
  const idPresBase = await insertItem({
    projectId,
    tipoDocumento: "revision_presupuesto",
    nombre: "Elaboración Presupuesto Base",
    descripcion: "Elaboración del presupuesto base del proyecto con precios unitarios y cantidades de obra.",
    responsable: "Carlos Méndez",
    responsableEmail: "cmendez@empresa.cl",
    etapa: "completado",
    fechaInicio: new Date("2025-06-15"),
    fechaLimite: new Date("2025-07-15"),
    fechaCompletado: new Date("2025-07-10"),
    diasAlertar: 3,
    prioridad: "critica",
    estado: "completado",
    progresoPorcentaje: 100,
    notas: "Presupuesto base aprobado internamente. Monto: $4.250M CLP.",
  });

  const idRevTecnica = await insertItem({
    projectId,
    tipoDocumento: "revision_presupuesto",
    nombre: "Revisión Técnica Ingeniería",
    descripcion: "Revisión técnica del presupuesto por el equipo de ingeniería de minas, civil y eléctrica.",
    responsable: "Pedro Vega",
    responsableEmail: "pvega@empresa.cl",
    etapa: "completado",
    fechaInicio: new Date("2025-07-10"),
    fechaLimite: new Date("2025-07-25"),
    fechaCompletado: new Date("2025-07-22"),
    diasAlertar: 3,
    prioridad: "alta",
    estado: "completado",
    progresoPorcentaje: 100,
    notas: "Sin observaciones críticas. 2 comentarios menores resueltos.",
  });

  const idAjusteVars = await insertItem({
    projectId,
    tipoDocumento: "revision_presupuesto",
    nombre: "Ajuste por Parámetros Variables",
    descripcion: "Ajuste del presupuesto por variables de mercado (combustible, acero, cemento, tipo de cambio).",
    responsable: "Carlos Méndez",
    responsableEmail: "cmendez@empresa.cl",
    etapa: "revision",
    fechaInicio: new Date("2025-07-22"),
    fechaLimite: new Date("2025-08-10"),
    diasAlertar: 3,
    prioridad: "alta",
    estado: "en_progreso",
    progresoPorcentaje: 70,
    notas: "Actualización de índices IPC y variación de combustible pendiente.",
  });

  const idRevComercial = await insertItem({
    projectId,
    tipoDocumento: "aprobacion_presupuesto",
    nombre: "Revisión Comercial",
    descripcion: "Revisión comercial del presupuesto incluyendo condiciones de pago, garantías y cláusulas contractuales.",
    responsable: "Ana Rojas",
    responsableEmail: "arojas@empresa.cl",
    etapa: "elaboracion",
    fechaInicio: new Date("2025-08-05"),
    fechaLimite: new Date("2025-08-20"),
    diasAlertar: 3,
    prioridad: "media",
    estado: "pendiente",
    progresoPorcentaje: 0,
    dependenciaId: idAjusteVars, // depende de Ajuste por Parámetros Variables
    notas: "En espera de finalización del ajuste por parámetros variables.",
  });

  const idAprobFinal = await insertItem({
    projectId,
    tipoDocumento: "aprobacion_presupuesto",
    nombre: "Aprobación Final y Firma",
    descripcion: "Aprobación final del presupuesto por la dirección y firma del contrato con el cliente.",
    responsable: "Carlos Méndez",
    responsableEmail: "cmendez@empresa.cl",
    etapa: "elaboracion",
    fechaInicio: new Date("2025-08-15"),
    fechaLimite: new Date("2025-08-25"),
    diasAlertar: 5,
    prioridad: "critica",
    estado: "pendiente",
    progresoPorcentaje: 0,
    dependenciaId: idRevComercial, // depende de Revisión Comercial
    notas: "Requiere firma del Gerente Comercial y Directorio.",
  });

  // ─── Activity Log entries ───────────────────────────────
  await db.insert(cronogramaActividadLog).values([
    { itemId: idIso9001, usuario: "Carlos Méndez", accion: "creo", descripcion: "Documento creado y asignado" },
    { itemId: idIso9001, usuario: "Carlos Méndez", accion: "avanzo_etapa", descripcion: "Etapa avanzada a 'completado' - Progreso: 100%" },
    { itemId: idIso14001, usuario: "Carlos Méndez", accion: "creo", descripcion: "Documento creado y asignado" },
    { itemId: idIso14001, usuario: "Carlos Méndez", accion: "avanzo_etapa", descripcion: "Etapa avanzada a 'completado' - Progreso: 100%" },
    { itemId: idManualCalidad, usuario: "Ana Rojas", accion: "creo", descripcion: "Documento creado y asignado" },
    { itemId: idManualCalidad, usuario: "Ana Rojas", accion: "comento", descripcion: "Iniciada sección de procedimientos de inspección. Pendiente validación de ingeniería." },
    { itemId: idPlanSSO, usuario: "Pedro Vega", accion: "creo", descripcion: "Documento creado y asignado" },
    { itemId: idPlanSSO, usuario: "Pedro Vega", accion: "comento", descripcion: "Matriz de riesgos completada con 42 riesgos identificados." },
    { itemId: idSernageomin, usuario: "Carlos Méndez", accion: "avanzo_etapa", descripcion: "Registro SERNAGEOMIN aprobado - N° SGM-2025-08472" },
    { itemId: idDIA, usuario: "Ana Rojas", accion: "comento", descripcion: "Estudios de línea base presentados. Pendiente modelaje acústico por consultora externa." },
    { itemId: idPresBase, usuario: "Carlos Méndez", accion: "avanzo_etapa", descripcion: "Presupuesto base aprobado internamente - $4.250M CLP" },
    { itemId: idAjusteVars, usuario: "Carlos Méndez", accion: "comento", descripcion: "Índice IPC actualizado al 95.3%. Variación combustible: +8.2%." },
  ]);

  // ─── Alertas ────────────────────────────────────────────
  await db.insert(cronogramaAlertas).values([
    {
      itemId: idManualCalidad,
      tipo: "proximo_vencimiento",
      mensaje: "Manual de Calidad vence en 3 días (05/08/2025). Progreso: 60%.",
      leida: 0,
    },
    {
      itemId: idPlanSSO,
      tipo: "proximo_vencimiento",
      mensaje: "Plan de SSO vence en 10 días (10/08/2025). Progreso: 45%.",
      leida: 0,
    },
    {
      itemId: idDIA,
      tipo: "proximo_vencimiento",
      mensaje: "DIA tiene plazo crítico: 30/08/2025. Progreso: 30%.",
      leida: 0,
    },
    {
      itemId: idAjusteVars,
      tipo: "cambio_estado",
      mensaje: "Ajuste por Parámetros Variables avanzó a etapa de revisión (70%).",
      leida: 0,
    },
    {
      itemId: idARMP,
      tipo: "dependencia_bloqueada",
      mensaje: "ARMP bloqueado: depende de 'Procedimientos de Control de Calidad'.",
      leida: 0,
    },
  ]);

  console.log("✅ Cronograma seed data inserted successfully");
  console.log("   5 calidad items");
  console.log("   6 HSE items");
  console.log("   4 medio ambiente items");
  console.log("   5 presupuesto items");
  console.log("   12 activity log entries");
  console.log("   5 alertas");
}

seedCronograma().catch(console.error);
