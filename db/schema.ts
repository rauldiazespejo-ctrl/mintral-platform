import {
  pgTable,
  serial,
  varchar,
  text,
  timestamp,
  integer,
  decimal,
  boolean,
  jsonb,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

// ─── Enums ─────────────────────────────────────────────────
export const roleEnum = pgEnum("role", ["user", "admin"]);
export const organizationRoleEnum = pgEnum("organization_role", ["owner", "admin", "estimator", "reviewer", "viewer"]);
export const projectTypeEnum = pgEnum("project_type", ["superficie", "subterranea", "industrial", "obra_civil"]);
export const projectStatusEnum = pgEnum("project_status", ["borrador", "en_revision", "enviado", "ganado", "perdido", "archivado"]);
export const turnoEnum = pgEnum("turno", ["7x7", "5x2", "4x3", "14x14"]);
export const wbsTypeEnum = pgEnum("wbs_type", ["capitulo", "subcapitulo", "partida"]);
export const apuTypeEnum = pgEnum("apu_type", ["mano_obra", "material", "equipo", "subcontrato"]);
export const severityEnum = pgEnum("severity", ["alta", "media", "baja"]);
export const tipoDocEnum = pgEnum("tipo_documento", [
  "calidad", "hse", "medio_ambiente", "revision_presupuesto", "aprobacion_presupuesto"
]);
export const etapaEnum = pgEnum("etapa", ["elaboracion", "revision", "aprobacion", "completado", "atrasado"]);
export const prioridadEnum = pgEnum("prioridad", ["baja", "media", "alta", "critica"]);
export const estadoEnum = pgEnum("estado", [
  "pendiente", "en_progreso", "en_revision", "aprobado", "rechazado", "completado", "atrasado"
]);
export const accionLogEnum = pgEnum("accion_log", ["creo", "edito", "avanzo_etapa", "comento", "aprobo", "rechazo"]);
export const alertaTipoEnum = pgEnum("alerta_tipo", ["proximo_vencimiento", "vencido", "dependencia_bloqueada", "cambio_estado"]);
export const documentClassificationEnum = pgEnum("document_classification", ["publico", "interno", "confidencial", "desconocido"]);
export const validationStatusEnum = pgEnum("validation_status", ["borrador_validacion", "pendiente_revision", "aprobado", "rechazado"]);
export const provenanceKindEnum = pgEnum("provenance_kind", ["fuente", "derivado", "ingreso_usuario", "propuesta_ia"]);
export const issueSeverityEnum = pgEnum("issue_severity", ["informativa", "advertencia", "critica"]);

// ─── Users ─────────────────────────────────────────────────
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("union_id", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: roleEnum("role").default("user").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
  lastSignInAt: timestamp("last_sign_in_at").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Organizations and memberships ───────────────────────
export const organizations = pgTable("organizations", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => [uniqueIndex("organizations_slug_idx").on(table.slug)]);

export const organizationMembers = pgTable("organization_members", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: organizationRoleEnum("role").default("viewer").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [uniqueIndex("organization_members_org_user_idx").on(table.organizationId, table.userId)]);

// ─── Projects ──────────────────────────────────────────────
export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizations.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  code: varchar("code", { length: 100 }),
  client: varchar("client", { length: 255 }),
  description: text("description"),
  type: projectTypeEnum("type"),
  status: projectStatusEnum("status").default("borrador").notNull(),
  region: varchar("region", { length: 100 }),
  comuna: varchar("comuna", { length: 100 }),
  altitud: varchar("altitud", { length: 20 }),
  distanciaSantiago: varchar("distancia_santiago", { length: 50 }),
  turno: turnoEnum("turno"),
  montoTotal: decimal("monto_total", { precision: 18, scale: 2 }),
  costoReal: decimal("costo_real", { precision: 18, scale: 2 }),
  fechaLimite: timestamp("fecha_limite"),
  fechaInicio: timestamp("fecha_inicio"),
  fechaTermino: timestamp("fecha_termino"),
  createdBy: varchar("created_by", { length: 255 }),
  dataStatus: validationStatusEnum("data_status").default("pendiente_revision").notNull(),
  sourceLabel: varchar("source_label", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
});

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

// ─── WBS Nodes ─────────────────────────────────────────────
export const wbsNodes = pgTable("wbs_nodes", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  code: varchar("code", { length: 50 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  type: wbsTypeEnum("type").default("partida").notNull(),
  parentId: integer("parent_id"),
  order: integer("order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
});

export type WbsNode = typeof wbsNodes.$inferSelect;
export type InsertWbsNode = typeof wbsNodes.$inferInsert;

// ─── Budget Items ───────────────────────────────────────────
export const budgetItems = pgTable("budget_items", {
  id: serial("id").primaryKey(),
  wbsNodeId: integer("wbs_node_id").notNull().references(() => wbsNodes.id, { onDelete: "cascade" }),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  description: varchar("description", { length: 500 }),
  unit: varchar("unit", { length: 50 }),
  quantity: varchar("quantity", { length: 50 }),
  rendimiento: varchar("rendimiento", { length: 50 }),
  unitPrice: decimal("unit_price", { precision: 18, scale: 2 }),
  totalPrice: decimal("total_price", { precision: 18, scale: 2 }),
  formula: text("formula"),
  currency: varchar("currency", { length: 3 }),
  source: varchar("source", { length: 500 }),
  sourceDocumentId: integer("source_document_id"),
  sourcePage: integer("source_page"),
  validationStatus: validationStatusEnum("validation_status").default("pendiente_revision").notNull(),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
  reviewedBy: integer("reviewed_by").references(() => users.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
});

export type BudgetItem = typeof budgetItems.$inferSelect;
export type InsertBudgetItem = typeof budgetItems.$inferInsert;

// ─── APU Resources ──────────────────────────────────────────
export const apuResources = pgTable("apu_resources", {
  id: serial("id").primaryKey(),
  budgetItemId: integer("budget_item_id").notNull().references(() => budgetItems.id, { onDelete: "cascade" }),
  type: apuTypeEnum("type").notNull(),
  description: varchar("description", { length: 255 }).notNull(),
  unit: varchar("unit", { length: 50 }),
  quantity: varchar("quantity", { length: 50 }),
  unitPrice: decimal("unit_price", { precision: 18, scale: 2 }),
  totalPrice: decimal("total_price", { precision: 18, scale: 2 }),
  rendimiento: varchar("rendimiento", { length: 50 }),
  currency: varchar("currency", { length: 3 }),
  source: varchar("source", { length: 500 }),
  sourceDocumentId: integer("source_document_id"),
  sourcePage: integer("source_page"),
  validationStatus: validationStatusEnum("validation_status").default("pendiente_revision").notNull(),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
  reviewedBy: integer("reviewed_by").references(() => users.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ApuResource = typeof apuResources.$inferSelect;
export type InsertApuResource = typeof apuResources.$inferInsert;

// ─── Price Alerts ──────────────────────────────────────────
export const priceAlerts = pgTable("price_alerts", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }),
  resourceName: varchar("resource_name", { length: 255 }).notNull(),
  severity: severityEnum("severity").default("media").notNull(),
  currentPrice: decimal("current_price", { precision: 18, scale: 2 }),
  previousPrice: decimal("previous_price", { precision: 18, scale: 2 }),
  variation: decimal("variation", { precision: 10, scale: 2 }),
  message: text("message"),
  resolved: integer("resolved").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type PriceAlert = typeof priceAlerts.$inferSelect;
export type InsertPriceAlert = typeof priceAlerts.$inferInsert;

// ─── Activities ────────────────────────────────────────────
export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }),
  userName: varchar("user_name", { length: 255 }),
  action: varchar("action", { length: 100 }).notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Activity = typeof activities.$inferSelect;
export type InsertActivity = typeof activities.$inferInsert;

// ─── Cronograma Items ─────────────────────────────────────
export const cronogramaItems = pgTable("cronograma_items", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }),
  tipoDocumento: tipoDocEnum("tipo_documento").notNull(),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  descripcion: text("descripcion"),
  responsable: varchar("responsable", { length: 100 }),
  responsableEmail: varchar("responsable_email", { length: 100 }),
  etapa: etapaEnum("etapa").default("elaboracion").notNull(),
  fechaInicio: timestamp("fecha_inicio"),
  fechaLimite: timestamp("fecha_limite"),
  fechaCompletado: timestamp("fecha_completado"),
  diasAlertar: integer("dias_alertar").default(3),
  dependenciaId: integer("dependencia_id"),
  prioridad: prioridadEnum("prioridad").default("media").notNull(),
  estado: estadoEnum("estado").default("pendiente").notNull(),
  progresoPorcentaje: integer("progreso_porcentaje").default(0),
  notas: text("notas"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
});

export type CronogramaItem = typeof cronogramaItems.$inferSelect;
export type InsertCronogramaItem = typeof cronogramaItems.$inferInsert;

// ─── Cronograma Actividad Log ────────────────────────────
export const cronogramaActividadLog = pgTable("cronograma_actividad_log", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").notNull().references(() => cronogramaItems.id, { onDelete: "cascade" }),
  usuario: varchar("usuario", { length: 100 }),
  accion: accionLogEnum("accion").notNull(),
  descripcion: text("descripcion"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type CronogramaActividadLog = typeof cronogramaActividadLog.$inferSelect;

// ─── Cronograma Alertas ──────────────────────────────────
export const cronogramaAlertas = pgTable("cronograma_alertas", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").notNull().references(() => cronogramaItems.id, { onDelete: "cascade" }),
  tipo: alertaTipoEnum("tipo").notNull(),
  mensaje: varchar("mensaje", { length: 500 }),
  leida: integer("leida").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type CronogramaAlerta = typeof cronogramaAlertas.$inferSelect;

// ─── Organization parameters ─────────────────────────────
export const organizationParameters = pgTable("organization_parameters", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  category: varchar("category", { length: 100 }).notNull(),
  key: varchar("key", { length: 100 }).notNull(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => [uniqueIndex("organization_parameters_org_key_idx").on(table.organizationId, table.key)]);

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  originalFilename: varchar("original_filename", { length: 255 }),
  content: text("content").notNull(),
  status: validationStatusEnum("status").default("borrador_validacion").notNull(),
  classification: documentClassificationEnum("classification").default("desconocido").notNull(),
  checksumSha256: varchar("checksum_sha256", { length: 64 }),
  extractionMethod: varchar("extraction_method", { length: 100 }).default("manual").notNull(),
  externalProcessingAllowed: boolean("external_processing_allowed").default(false).notNull(),
  sourceType: varchar("source_type", { length: 100 }).default("text/plain").notNull(),
  sourceSize: integer("source_size").default(0).notNull(),
  pageCount: integer("page_count"),
  uploadedBy: integer("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  reviewedBy: integer("reviewed_by").references(() => users.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => [uniqueIndex("documents_org_checksum_idx").on(table.organizationId, table.checksumSha256)]);

export const documentPages = pgTable("document_pages", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  pageNumber: integer("page_number").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [uniqueIndex("document_pages_document_page_idx").on(table.documentId, table.pageNumber)]);

export const extractedFacts = pgTable("extracted_facts", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  documentId: integer("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "set null" }),
  entityType: varchar("entity_type", { length: 100 }).notNull(),
  fieldName: varchar("field_name", { length: 100 }).notNull(),
  valueJson: jsonb("value_json").notNull(),
  sourcePage: integer("source_page").notNull(),
  sourceSection: varchar("source_section", { length: 255 }),
  evidenceExcerpt: text("evidence_excerpt").notNull(),
  confidence: decimal("confidence", { precision: 5, scale: 4 }).notNull(),
  provenanceKind: provenanceKindEnum("provenance_kind").default("fuente").notNull(),
  validationStatus: validationStatusEnum("validation_status").default("pendiente_revision").notNull(),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
  reviewedBy: integer("reviewed_by").references(() => users.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("extracted_facts_document_idx").on(table.documentId),
  index("extracted_facts_project_idx").on(table.projectId),
]);

export const dataQualityIssues = pgTable("data_quality_issues", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  documentId: integer("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  sourcePage: integer("source_page"),
  category: varchar("category", { length: 100 }).notNull(),
  severity: issueSeverityEnum("severity").default("advertencia").notNull(),
  description: text("description").notNull(),
  originalValue: text("original_value"),
  status: varchar("status", { length: 30 }).default("abierta").notNull(),
  resolution: text("resolution"),
  resolvedBy: integer("resolved_by").references(() => users.id, { onDelete: "set null" }),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [index("data_quality_issues_document_idx").on(table.documentId)]);

export const historicalPrices = pgTable("historical_prices", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  resourceName: varchar("resource_name", { length: 255 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  unit: varchar("unit", { length: 50 }).notNull(),
  price: decimal("price", { precision: 18, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).default("CLP").notNull(),
  region: varchar("region", { length: 100 }),
  source: varchar("source", { length: 500 }).notNull(),
  sourceDocumentId: integer("source_document_id").references(() => documents.id, { onDelete: "set null" }),
  sourcePage: integer("source_page"),
  validationStatus: validationStatusEnum("validation_status").default("pendiente_revision").notNull(),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
  reviewedBy: integer("reviewed_by").references(() => users.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at"),
  observedAt: timestamp("observed_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("historical_prices_org_date_idx").on(table.organizationId, table.observedAt),
  index("historical_prices_org_resource_idx").on(table.organizationId, table.resourceName),
]);

// ─── Tender control, compliance and approval gates ─────────
export const tenderControls = pgTable("tender_controls", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  decision: varchar("decision", { length: 20 }).default("pendiente").notNull(),
  justification: text("justification"),
  decidedBy: integer("decided_by").references(() => users.id, { onDelete: "set null" }),
  decidedAt: timestamp("decided_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => [uniqueIndex("tender_controls_project_idx").on(table.projectId)]);

export const complianceRequirements = pgTable("compliance_requirements", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  code: varchar("code", { length: 100 }).notNull(),
  area: varchar("area", { length: 30 }).notNull(),
  requirement: text("requirement").notNull(),
  mandatory: boolean("mandatory").default(true).notNull(),
  status: validationStatusEnum("status").default("pendiente_revision").notNull(),
  evidence: text("evidence"),
  responsible: varchar("responsible", { length: 255 }),
  dueDate: timestamp("due_date"),
  sourceDocumentId: integer("source_document_id").references(() => documents.id, { onDelete: "set null" }),
  sourcePage: integer("source_page"),
  rfiQuestion: text("rfi_question"),
  rfiStatus: varchar("rfi_status", { length: 30 }).default("no_requerida").notNull(),
  rfiResponse: text("rfi_response"),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
  reviewedBy: integer("reviewed_by").references(() => users.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => [
  uniqueIndex("compliance_requirements_project_code_idx").on(table.projectId, table.code),
  index("compliance_requirements_project_idx").on(table.projectId),
]);

export const projectGates = pgTable("project_gates", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  gate: varchar("gate", { length: 2 }).notNull(),
  status: validationStatusEnum("status").default("pendiente_revision").notNull(),
  notes: text("notes"),
  reviewedBy: integer("reviewed_by").references(() => users.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => [uniqueIndex("project_gates_project_gate_idx").on(table.projectId, table.gate)]);

export const reportJobs = pgTable("report_jobs", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  reportType: varchar("report_type", { length: 50 }).default("budget_pdf").notNull(),
  runAt: timestamp("run_at").notNull(),
  status: varchar("status", { length: 30 }).default("queued").notNull(),
  fileName: varchar("file_name", { length: 255 }),
  mimeType: varchar("mime_type", { length: 100 }),
  resultBase64: text("result_base64"),
  errorMessage: text("error_message"),
  attempts: integer("attempts").default(0).notNull(),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [index("report_jobs_due_idx").on(table.status, table.runAt)]);
