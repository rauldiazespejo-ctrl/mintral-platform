import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  timestamp,
  bigint,
  decimal,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Projects ──────────────────────────────────────────────
export const projects = mysqlTable("projects", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  client: varchar("client", { length: 255 }),
  description: text("description"),
  type: mysqlEnum("type", ["superficie", "subterranea", "industrial", "obra_civil"]).default("superficie").notNull(),
  status: mysqlEnum("status", ["borrador", "en_revision", "enviado", "ganado", "perdido", "archivado"]).default("borrador").notNull(),
  region: varchar("region", { length: 100 }),
  comuna: varchar("comuna", { length: 100 }),
  altitud: varchar("altitud", { length: 20 }),
  distanciaSantiago: varchar("distancia_santiago", { length: 50 }),
  turno: mysqlEnum("turno", ["7x7", "5x2", "4x3", "14x14"]).default("7x7"),
  montoTotal: decimal("monto_total", { precision: 18, scale: 2 }),
  fechaLimite: timestamp("fecha_limite"),
  fechaInicio: timestamp("fecha_inicio"),
  fechaTermino: timestamp("fecha_termino"),
  createdBy: varchar("created_by", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
});

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

// ─── WBS Nodes ─────────────────────────────────────────────
export const wbsNodes = mysqlTable("wbs_nodes", {
  id: serial("id").primaryKey(),
  projectId: bigint("project_id", { mode: "number", unsigned: true }).notNull(),
  code: varchar("code", { length: 50 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  type: mysqlEnum("type", ["capitulo", "subcapitulo", "partida"]).default("partida").notNull(),
  parentId: bigint("parent_id", { mode: "number", unsigned: true }),
  order: bigint("order", { mode: "number" }).default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
});

export type WbsNode = typeof wbsNodes.$inferSelect;
export type InsertWbsNode = typeof wbsNodes.$inferInsert;

// ─── Budget Items (Partidas) ───────────────────────────────
export const budgetItems = mysqlTable("budget_items", {
  id: serial("id").primaryKey(),
  wbsNodeId: bigint("wbs_node_id", { mode: "number", unsigned: true }).notNull(),
  projectId: bigint("project_id", { mode: "number", unsigned: true }).notNull(),
  description: varchar("description", { length: 500 }),
  unit: varchar("unit", { length: 50 }),
  quantity: varchar("quantity", { length: 50 }),
  rendimiento: varchar("rendimiento", { length: 50 }),
  unitPrice: decimal("unit_price", { precision: 18, scale: 2 }),
  totalPrice: decimal("total_price", { precision: 18, scale: 2 }),
  formula: text("formula"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
});

export type BudgetItem = typeof budgetItems.$inferSelect;
export type InsertBudgetItem = typeof budgetItems.$inferInsert;

// ─── APU Resources ─────────────────────────────────────────
export const apuResources = mysqlTable("apu_resources", {
  id: serial("id").primaryKey(),
  budgetItemId: bigint("budget_item_id", { mode: "number", unsigned: true }).notNull(),
  type: mysqlEnum("type", ["mano_obra", "material", "equipo", "subcontrato"]).notNull(),
  description: varchar("description", { length: 255 }).notNull(),
  unit: varchar("unit", { length: 50 }),
  quantity: varchar("quantity", { length: 50 }),
  unitPrice: decimal("unit_price", { precision: 18, scale: 2 }),
  totalPrice: decimal("total_price", { precision: 18, scale: 2 }),
  rendimiento: varchar("rendimiento", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ApuResource = typeof apuResources.$inferSelect;
export type InsertApuResource = typeof apuResources.$inferInsert;

// ─── Price Alerts ──────────────────────────────────────────
export const priceAlerts = mysqlTable("price_alerts", {
  id: serial("id").primaryKey(),
  projectId: bigint("project_id", { mode: "number", unsigned: true }),
  resourceName: varchar("resource_name", { length: 255 }).notNull(),
  severity: mysqlEnum("severity", ["alta", "media", "baja"]).default("media").notNull(),
  currentPrice: decimal("current_price", { precision: 18, scale: 2 }),
  previousPrice: decimal("previous_price", { precision: 18, scale: 2 }),
  variation: decimal("variation", { precision: 10, scale: 2 }),
  message: text("message"),
  resolved: bigint("resolved", { mode: "number" }).default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type PriceAlert = typeof priceAlerts.$inferSelect;
export type InsertPriceAlert = typeof priceAlerts.$inferInsert;

// ─── Activities ────────────────────────────────────────────
export const activities = mysqlTable("activities", {
  id: serial("id").primaryKey(),
  projectId: bigint("project_id", { mode: "number", unsigned: true }),
  userName: varchar("user_name", { length: 255 }),
  action: varchar("action", { length: 100 }).notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Activity = typeof activities.$inferSelect;
export type InsertActivity = typeof activities.$inferInsert;
//
// Example:
// export const posts = mysqlTable("posts", {
//   id: serial("id").primaryKey(),
//   title: varchar("title", { length: 255 }).notNull(),
//   content: text("content"),
//   createdAt: timestamp("created_at").notNull().defaultNow(),
// });
// ─── Cronograma Items ─────────────────────────────────────
export const cronogramaItems = mysqlTable("cronograma_items", {
  id: serial("id").primaryKey(),
  projectId: bigint("project_id", { mode: "number", unsigned: true }),
  tipoDocumento: mysqlEnum("tipo_documento", [
    "calidad", "hse", "medio_ambiente", "revision_presupuesto", "aprobacion_presupuesto"
  ]).notNull(),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  descripcion: text("descripcion"),
  responsable: varchar("responsable", { length: 100 }),
  responsableEmail: varchar("responsable_email", { length: 100 }),
  etapa: mysqlEnum("etapa", ["elaboracion", "revision", "aprobacion", "completado", "atrasado"])
    .default("elaboracion").notNull(),
  fechaInicio: timestamp("fecha_inicio"),
  fechaLimite: timestamp("fecha_limite"),
  fechaCompletado: timestamp("fecha_completado"),
  diasAlertar: bigint("dias_alertar", { mode: "number" }).default(3),
  dependenciaId: bigint("dependencia_id", { mode: "number", unsigned: true }),
  prioridad: mysqlEnum("prioridad", ["baja", "media", "alta", "critica"]).default("media").notNull(),
  estado: mysqlEnum("estado", [
    "pendiente", "en_progreso", "en_revision", "aprobado", "rechazado", "completado", "atrasado"
  ]).default("pendiente").notNull(),
  progresoPorcentaje: bigint("progreso_porcentaje", { mode: "number" }).default(0),
  notas: text("notas"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
});

export type CronogramaItem = typeof cronogramaItems.$inferSelect;
export type InsertCronogramaItem = typeof cronogramaItems.$inferInsert;

// ─── Cronograma Actividad Log ────────────────────────────
export const cronogramaActividadLog = mysqlTable("cronograma_actividad_log", {
  id: serial("id").primaryKey(),
  itemId: bigint("item_id", { mode: "number", unsigned: true }).notNull(),
  usuario: varchar("usuario", { length: 100 }),
  accion: mysqlEnum("accion", ["creo", "edito", "avanzo_etapa", "comento", "aprobo", "rechazo"]).notNull(),
  descripcion: text("descripcion"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type CronogramaActividadLog = typeof cronogramaActividadLog.$inferSelect;

// ─── Cronograma Alertas ──────────────────────────────────
export const cronogramaAlertas = mysqlTable("cronograma_alertas", {
  id: serial("id").primaryKey(),
  itemId: bigint("item_id", { mode: "number", unsigned: true }).notNull(),
  tipo: mysqlEnum("tipo", ["proximo_vencimiento", "vencido", "dependencia_bloqueada", "cambio_estado"]).notNull(),
  mensaje: varchar("mensaje", { length: 500 }),
  leida: bigint("leida", { mode: "number" }).default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type CronogramaAlerta = typeof cronogramaAlertas.$inferSelect;

//
// Note: FK columns referencing a serial() PK must use:
//   bigint("columnName", { mode: "number", unsigned: true }).notNull()
