import { z } from "zod";
import { createRouter, authedQuery, estimatorProcedure, reviewerProcedure } from "./middleware";
import { getDb } from "./queries/connection";
import { cronogramaItems, cronogramaActividadLog, cronogramaAlertas } from "../db/schema";
import { eq, and, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { projects } from "../db/schema";

const dateInput = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "Invalid date");

async function requireOrganizationProject(projectId: number | undefined, organizationId: number) {
  if (projectId === undefined) throw new TRPCError({ code: "BAD_REQUEST", message: "projectId is required" });
  const [project] = await getDb().select({ id: projects.id }).from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.organizationId, organizationId)));
  if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
  return projectId;
}

async function requireOrganizationItem(itemId: number, organizationId: number) {
  const [row] = await getDb().select({
    id: cronogramaItems.id,
    projectId: cronogramaItems.projectId,
    fechaInicio: cronogramaItems.fechaInicio,
    fechaLimite: cronogramaItems.fechaLimite,
  }).from(cronogramaItems)
    .innerJoin(projects, and(eq(cronogramaItems.projectId, projects.id), eq(projects.organizationId, organizationId)))
    .where(eq(cronogramaItems.id, itemId));
  if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Cronograma item not found" });
  return row;
}

async function requireProjectItem(itemId: number, projectId: number, organizationId: number) {
  const item = await requireOrganizationItem(itemId, organizationId);
  if (item.projectId !== projectId) throw new TRPCError({ code: "BAD_REQUEST", message: "Dependency must belong to the same project" });
}

export const cronogramaRouter = createRouter({
  // List items by project with optional filters
  list: authedQuery
    .input(z.object({
      projectId: z.number().int().positive(),
      tipoDocumento: z.enum(["calidad", "hse", "medio_ambiente", "revision_presupuesto", "aprobacion_presupuesto", "todos"]).optional(),
      estado: z.enum(["pendiente", "en_progreso", "en_revision", "aprobado", "rechazado", "completado", "atrasado", "todos"]).optional(),
    }).optional())
    .query(async ({ input, ctx }) => {
      const db = getDb();
      const projectId = await requireOrganizationProject(input?.projectId, ctx.organizationId!);
      const conditions = [];
      conditions.push(eq(cronogramaItems.projectId, projectId));
      if (input?.tipoDocumento && input.tipoDocumento !== "todos") conditions.push(eq(cronogramaItems.tipoDocumento, input.tipoDocumento));
      if (input?.estado && input.estado !== "todos") conditions.push(eq(cronogramaItems.estado, input.estado));

      return db.select().from(cronogramaItems)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(cronogramaItems.fechaLimite);
    }),

  // Get single item by ID
  getById: authedQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = getDb();
      await requireOrganizationItem(input.id, ctx.organizationId!);
      const [item] = await db.select().from(cronogramaItems).where(eq(cronogramaItems.id, input.id));
      return item ?? null;
    }),

  // Create item
  create: estimatorProcedure
    .input(z.object({
      projectId: z.number().int().positive(),
      tipoDocumento: z.enum(["calidad", "hse", "medio_ambiente", "revision_presupuesto", "aprobacion_presupuesto"]),
      nombre: z.string().min(1).max(255),
      descripcion: z.string().max(255).optional(),
      responsable: z.string().max(255).optional(),
      responsableEmail: z.string().email().optional(),
      fechaInicio: dateInput.optional(),
      fechaLimite: dateInput.optional(),
      diasAlertar: z.number().int().min(0).max(365).default(3),
      dependenciaId: z.number().int().positive().optional(),
      prioridad: z.enum(["baja", "media", "alta", "critica"]).default("media"),
      estado: z.enum(["pendiente", "en_progreso", "en_revision", "aprobado", "rechazado", "completado", "atrasado"]).default("pendiente"),
      progresoPorcentaje: z.number().int().min(0).max(100).default(0),
      notas: z.string().max(255).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = getDb();
      await requireOrganizationProject(input.projectId, ctx.organizationId!);
      if (input.dependenciaId) await requireProjectItem(input.dependenciaId, input.projectId, ctx.organizationId!);
      if (input.fechaInicio && input.fechaLimite && input.fechaInicio > input.fechaLimite) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "La fecha de inicio no puede ser posterior a la fecha límite" });
      }
      return db.transaction(async (tx) => {
        const [item] = await tx.insert(cronogramaItems).values({
          ...input,
          fechaInicio: input.fechaInicio ? new Date(input.fechaInicio) : undefined,
          fechaLimite: input.fechaLimite ? new Date(input.fechaLimite) : undefined,
        }).returning({ id: cronogramaItems.id });
        await tx.insert(cronogramaActividadLog).values({
          itemId: item.id,
          accion: "creo",
          descripcion: `Documento "${input.nombre}" creado`,
        });
        return { id: item.id };
      });
    }),

  // Update item
  update: estimatorProcedure
    .input(z.object({
      id: z.number().int().positive(),
      nombre: z.string().max(255).optional(),
      descripcion: z.string().max(255).optional(),
      responsable: z.string().max(255).optional(),
      responsableEmail: z.string().email().optional(),
      etapa: z.enum(["elaboracion", "revision", "aprobacion", "completado", "atrasado"]).optional(),
      fechaInicio: dateInput.optional(),
      fechaLimite: dateInput.optional(),
      diasAlertar: z.number().int().min(0).max(365).optional(),
      prioridad: z.enum(["baja", "media", "alta", "critica"]).optional(),
      estado: z.enum(["pendiente", "en_progreso", "en_revision", "aprobado", "rechazado", "completado", "atrasado"]).optional(),
      progresoPorcentaje: z.number().int().min(0).max(100).optional(),
      notas: z.string().max(255).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = getDb();
      const { id, fechaInicio, fechaLimite, ...data } = input;
      const existing = await requireOrganizationItem(id, ctx.organizationId!);
      const nextStart = fechaInicio ? new Date(fechaInicio) : existing.fechaInicio;
      const nextEnd = fechaLimite ? new Date(fechaLimite) : existing.fechaLimite;
      if (nextStart && nextEnd && nextStart > nextEnd) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "La fecha de inicio no puede ser posterior a la fecha límite" });
      }
      return db.transaction(async (tx) => {
        await tx.update(cronogramaItems).set({
          ...data,
          ...(fechaInicio ? { fechaInicio: new Date(fechaInicio) } : {}),
          ...(fechaLimite ? { fechaLimite: new Date(fechaLimite) } : {}),
          ...(data.estado === "completado" || data.estado === "aprobado" ? { fechaCompletado: new Date() } : {}),
        }).where(eq(cronogramaItems.id, id));
        await tx.insert(cronogramaActividadLog).values({
          itemId: id,
          accion: "edito",
          descripcion: "Documento actualizado",
        });
        return { success: true };
      });
    }),

  // Delete item
  delete: estimatorProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      const db = getDb();
      await requireOrganizationItem(input.id, ctx.organizationId!);
      const [deleted] = await db.delete(cronogramaItems).where(eq(cronogramaItems.id, input.id)).returning({ id: cronogramaItems.id });
      if (!deleted) throw new TRPCError({ code: "NOT_FOUND" });
      return { success: true };
    }),

  // Update progress / advance stage
  avanzarEtapa: reviewerProcedure
    .input(z.object({
      id: z.number().int().positive(),
      nuevaEtapa: z.enum(["elaboracion", "revision", "aprobacion", "completado"]),
      progresoPorcentaje: z.number().int().min(0).max(100).optional(),
      notas: z.string().max(255).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = getDb();
      const { id, nuevaEtapa, progresoPorcentaje, notas } = input;
      await requireOrganizationItem(id, ctx.organizationId!);

      const updates: Record<string, unknown> = { etapa: nuevaEtapa };
      if (progresoPorcentaje !== undefined) updates.progresoPorcentaje = progresoPorcentaje;
      if (notas !== undefined) updates.notas = notas;
      if (nuevaEtapa === "completado") {
        updates.estado = "completado";
        updates.fechaCompletado = new Date();
      }

      await db.update(cronogramaItems).set(updates).where(eq(cronogramaItems.id, id));

      await db.insert(cronogramaActividadLog).values({
        itemId: id,
        accion: "avanzo_etapa",
        descripcion: `Etapa avanzada a "${nuevaEtapa}"${progresoPorcentaje !== undefined ? ` - Progreso: ${progresoPorcentaje}%` : ""}`,
      });

      return { success: true };
    }),

  // Add comment to item
  comentar: reviewerProcedure
    .input(z.object({
      itemId: z.number().int().positive(),
      comentario: z.string().min(1).max(255),
      usuario: z.string().max(255).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = getDb();
      await requireOrganizationItem(input.itemId, ctx.organizationId!);
      await db.insert(cronogramaActividadLog).values({
        itemId: input.itemId,
        usuario: input.usuario,
        accion: "comento",
        descripcion: input.comentario,
      });
      return { success: true };
    }),

  // Get alerts for project
  alertas: authedQuery
    .input(z.object({ projectId: z.number().int().positive() }))
    .query(async ({ input, ctx }) => {
      const db = getDb();
      const projectId = await requireOrganizationProject(input?.projectId, ctx.organizationId!);
      return db.select({ alert: cronogramaAlertas }).from(cronogramaAlertas)
        .innerJoin(cronogramaItems, and(eq(cronogramaAlertas.itemId, cronogramaItems.id), eq(cronogramaItems.projectId, projectId)))
        .orderBy(desc(cronogramaAlertas.createdAt)).then(rows => rows.map(({ alert }) => alert));
    }),

  // Mark alert as read
  marcarAlertaLeida: reviewerProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      const db = getDb();
      const [alert] = await db.select({ itemId: cronogramaAlertas.itemId }).from(cronogramaAlertas).where(eq(cronogramaAlertas.id, input.id));
      if (!alert) throw new TRPCError({ code: "NOT_FOUND" });
      await requireOrganizationItem(alert.itemId, ctx.organizationId!);
      await db.update(cronogramaAlertas).set({ leida: 1 }).where(eq(cronogramaAlertas.id, input.id));
      return { success: true };
    }),

  // Get activity log for item
  actividadLog: authedQuery
    .input(z.object({ itemId: z.number().int().positive() }))
    .query(async ({ input, ctx }) => {
      const db = getDb();
      await requireOrganizationItem(input.itemId, ctx.organizationId!);
      return db.select().from(cronogramaActividadLog)
        .where(eq(cronogramaActividadLog.itemId, input.itemId))
        .orderBy(desc(cronogramaActividadLog.createdAt));
    }),

  // Get stats summary
  stats: authedQuery
    .input(z.object({ projectId: z.number() }))
    .query(async ({ input, ctx }) => {
    const db = getDb();
    const projectId = await requireOrganizationProject(input.projectId, ctx.organizationId!);
    const items = await db.select().from(cronogramaItems).where(eq(cronogramaItems.projectId, projectId));
    return {
      total: items.length,
      completados: items.filter(i => i.estado === "completado").length,
      enProgreso: items.filter(i => i.estado === "en_progreso").length,
      pendientes: items.filter(i => i.estado === "pendiente").length,
      atrasados: items.filter(i => i.estado === "atrasado").length,
      enRevision: items.filter(i => i.estado === "en_revision").length,
      porTipo: {
        calidad: items.filter(i => i.tipoDocumento === "calidad").length,
        hse: items.filter(i => i.tipoDocumento === "hse").length,
        medioAmbiente: items.filter(i => i.tipoDocumento === "medio_ambiente").length,
        revisionPresupuesto: items.filter(i => i.tipoDocumento === "revision_presupuesto").length,
        aprobacionPresupuesto: items.filter(i => i.tipoDocumento === "aprobacion_presupuesto").length,
      },
      alertasActivas: 0,
    };
  }),
});
