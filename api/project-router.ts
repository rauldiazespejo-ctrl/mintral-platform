import { z } from "zod";
import { createRouter, authedQuery, estimatorProcedure, organizationAdminProcedure, reviewerProcedure } from "./middleware";
import { getDb } from "./queries/connection";
import { projects, priceAlerts, activities } from "../db/schema";
import { and, desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { calculateCostTracking } from "./lib/project-stats";

const inOrganization = (organizationId: number) => eq(projects.organizationId, organizationId);
const dateInput = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "Invalid date");
const decimalInput = z.string().regex(/^\d+(?:\.\d{1,2})?$/, "Use a positive number with up to two decimals");
const projectInput = z.object({
  name: z.string().min(1).max(255),
  client: z.string().max(255).optional(),
  description: z.string().max(5000).optional(),
  type: z.enum(["superficie", "subterranea", "industrial", "obra_civil"]).optional(),
  status: z.enum(["borrador", "en_revision", "enviado", "ganado", "perdido", "archivado"]).default("borrador"),
  region: z.string().max(255).optional(),
  comuna: z.string().max(255).optional(),
  altitud: z.string().max(255).optional(),
  distanciaSantiago: z.string().max(255).optional(),
  turno: z.enum(["7x7", "5x2", "4x3", "14x14"]).optional(),
  montoTotal: decimalInput.optional(),
  costoReal: decimalInput.optional(),
  fechaLimite: dateInput.optional(),
  fechaInicio: dateInput.optional(),
});

export const projectRouter = createRouter({
  list: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    return db.select().from(projects).where(inOrganization(ctx.organizationId!)).orderBy(desc(projects.createdAt));
  }),

  getById: authedQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = getDb();
      const [project] = await db.select().from(projects).where(and(eq(projects.id, input.id), inOrganization(ctx.organizationId!)));
      return project ?? null;
    }),

  create: estimatorProcedure
    .input(projectInput)
    .mutation(async ({ input, ctx }) => {
      const db = getDb();
      return db.transaction(async (tx) => {
        const [result] = await tx.insert(projects).values({
          ...input,
          organizationId: ctx.organizationId,
          createdBy: ctx.user!.unionId,
          dataStatus: "pendiente_revision",
          sourceLabel: `Ingreso manual autenticado por ${ctx.user!.unionId}`,
          fechaLimite: input.fechaLimite ? new Date(input.fechaLimite) : undefined,
          fechaInicio: input.fechaInicio ? new Date(input.fechaInicio) : undefined,
        }).returning({ id: projects.id });
        await tx.insert(activities).values({ projectId: result.id, userName: ctx.user!.name, action: "created", description: `Proyecto "${input.name}" creado` });
        return { id: result.id };
      });
    }),

  import: estimatorProcedure.input(z.object({ rows: z.array(projectInput).min(1).max(500) })).mutation(async ({ input, ctx }) => {
    return getDb().transaction(async (tx) => {
      const inserted = await tx.insert(projects).values(input.rows.map((row) => ({
        ...row,
        organizationId: ctx.organizationId,
        createdBy: ctx.user!.unionId,
        dataStatus: "pendiente_revision" as const,
        sourceLabel: `Importación CSV autenticada por ${ctx.user!.unionId}`,
        fechaLimite: row.fechaLimite ? new Date(row.fechaLimite) : undefined,
        fechaInicio: row.fechaInicio ? new Date(row.fechaInicio) : undefined,
      }))).returning({ id: projects.id });
      await tx.insert(activities).values(inserted.map((project, index) => ({
        projectId: project.id,
        userName: ctx.user!.name,
        action: "created",
        description: `Proyecto "${input.rows[index].name}" importado`,
      })));
      return { count: inserted.length, ids: inserted.map((row) => row.id) };
    });
  }),

  update: estimatorProcedure
    .input(z.object({
      id: z.number().int().positive(), name: z.string().min(1).max(255).optional(), client: z.string().max(255).nullable().optional(),
      description: z.string().max(5000).nullable().optional(), status: z.enum(["borrador", "en_revision", "enviado", "ganado", "perdido", "archivado"]).optional(),
      montoTotal: decimalInput.nullable().optional(), costoReal: decimalInput.nullable().optional(), fechaLimite: dateInput.nullable().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, fechaLimite, ...values } = input;
      return getDb().transaction(async (tx) => {
        const [project] = await tx.update(projects).set({
          ...values,
          ...(fechaLimite !== undefined ? { fechaLimite: fechaLimite ? new Date(fechaLimite) : null } : {}),
        }).where(and(eq(projects.id, id), inOrganization(ctx.organizationId!))).returning();
        if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
        await tx.insert(activities).values({ projectId: id, userName: ctx.user!.name, action: "updated", description: `Proyecto "${project.name}" actualizado` });
        return project;
      });
    }),

  archive: estimatorProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    return getDb().transaction(async (tx) => {
      const [project] = await tx.update(projects).set({ status: "archivado" }).where(and(eq(projects.id, input.id), inOrganization(ctx.organizationId!))).returning({ id: projects.id, name: projects.name });
      if (!project) throw new TRPCError({ code: "NOT_FOUND" });
      await tx.insert(activities).values({ projectId: project.id, userName: ctx.user!.name, action: "archived", description: `Proyecto "${project.name}" archivado` });
      return { success: true };
    });
  }),

  restore: estimatorProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    return getDb().transaction(async (tx) => {
      const [project] = await tx.update(projects).set({ status: "borrador" }).where(and(eq(projects.id, input.id), inOrganization(ctx.organizationId!))).returning({ id: projects.id, name: projects.name });
      if (!project) throw new TRPCError({ code: "NOT_FOUND" });
      await tx.insert(activities).values({ projectId: project.id, userName: ctx.user!.name, action: "restored", description: `Proyecto "${project.name}" restaurado` });
      return { success: true };
    });
  }),

  delete: organizationAdminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    const [project] = await getDb().delete(projects).where(and(eq(projects.id, input.id), inOrganization(ctx.organizationId!))).returning({ id: projects.id });
    if (!project) throw new TRPCError({ code: "NOT_FOUND" }); return { success: true };
  }),

  stats: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const allProjects = await db.select().from(projects).where(inOrganization(ctx.organizationId!));
    const totalPresupuestos = allProjects.length;
    const projectsWithAmount = allProjects.filter(p => p.montoTotal !== null);
    const totalMonto = projectsWithAmount.length > 0
      ? projectsWithAmount.reduce((sum, p) => sum + Number(p.montoTotal), 0)
      : null;
    const costTracking = calculateCostTracking(allProjects);
    const enviados = allProjects.filter(p => p.status === "enviado").length;
    const ganados = allProjects.filter(p => p.status === "ganado").length;
    const adjudicados = ganados + allProjects.filter(p => p.status === "perdido").length;
    const tasaGanancia = adjudicados > 0 ? Math.round((ganados / adjudicados) * 1000) / 10 : null;

    return {
      totalPresupuestos,
      totalMonto,
      proyectosConMonto: projectsWithAmount.length,
      ...costTracking,
      enviados,
      ganados,
      adjudicados,
      perdidos: allProjects.filter(p => p.status === "perdido").length,
      borradores: allProjects.filter(p => p.status === "borrador").length,
      enRevision: allProjects.filter(p => p.status === "en_revision").length,
      tasaGanancia,
    };
  }),
});

export const alertRouter = createRouter({
  list: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    return db.select({ alert: priceAlerts }).from(priceAlerts)
      .innerJoin(projects, and(eq(priceAlerts.projectId, projects.id), inOrganization(ctx.organizationId!)))
      .where(eq(priceAlerts.resolved, 0))
      .orderBy(desc(priceAlerts.createdAt)).then(rows => rows.map(({ alert }) => alert));
  }),
  resolve: reviewerProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    const [owned] = await getDb().select({ id: priceAlerts.id }).from(priceAlerts)
      .innerJoin(projects, and(eq(priceAlerts.projectId, projects.id), inOrganization(ctx.organizationId!)))
      .where(eq(priceAlerts.id, input.id));
    if (!owned) throw new TRPCError({ code: "NOT_FOUND" });
    await getDb().update(priceAlerts).set({ resolved: 1 }).where(eq(priceAlerts.id, input.id));
    return { success: true };
  }),
});

export const activityRouter = createRouter({
  list: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    return db.select({ activity: activities }).from(activities)
      .innerJoin(projects, and(eq(activities.projectId, projects.id), inOrganization(ctx.organizationId!)))
      .orderBy(desc(activities.createdAt)).then(rows => rows.map(({ activity }) => activity));
  }),
});
