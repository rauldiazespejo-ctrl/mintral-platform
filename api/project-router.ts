import { z } from "zod";
import { createRouter, authedQuery, estimatorProcedure, organizationAdminProcedure } from "./middleware";
import { getDb } from "./queries/connection";
import { projects, priceAlerts, activities } from "../db/schema";
import { and, desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

const inOrganization = (organizationId: number) => eq(projects.organizationId, organizationId);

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
    .input(z.object({
      name: z.string().min(1).max(255),
      client: z.string().max(255).optional(),
      description: z.string().max(255).optional(),
      type: z.enum(["superficie", "subterranea", "industrial", "obra_civil"]).default("superficie"),
      status: z.enum(["borrador", "en_revision", "enviado", "ganado", "perdido", "archivado"]).default("borrador"),
      region: z.string().max(255).optional(),
      comuna: z.string().max(255).optional(),
      altitud: z.string().max(255).optional(),
      distanciaSantiago: z.string().max(255).optional(),
      turno: z.enum(["7x7", "5x2", "4x3", "14x14"]).default("7x7"),
      montoTotal: z.string().max(255).optional(),
      fechaLimite: z.string().max(255).optional(),
      fechaInicio: z.string().max(255).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = getDb();
      const [result] = await db.insert(projects).values({
        ...input,
        organizationId: ctx.organizationId,
        createdBy: ctx.user!.unionId,
        fechaLimite: input.fechaLimite ? new Date(input.fechaLimite) : undefined,
        fechaInicio: input.fechaInicio ? new Date(input.fechaInicio) : undefined,
      }).returning({ id: projects.id });
      return { id: result.id };
    }),

  update: estimatorProcedure
    .input(z.object({
      id: z.number().int().positive(), name: z.string().min(1).max(255).optional(), client: z.string().max(255).nullable().optional(),
      description: z.string().max(5000).nullable().optional(), status: z.enum(["borrador", "en_revision", "enviado", "ganado", "perdido", "archivado"]).optional(),
      montoTotal: z.string().max(255).nullable().optional(), fechaLimite: z.string().nullable().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, fechaLimite, ...values } = input;
      const [project] = await getDb().update(projects).set({
        ...values,
        ...(fechaLimite !== undefined ? { fechaLimite: fechaLimite ? new Date(fechaLimite) : null } : {}),
      }).where(and(eq(projects.id, id), inOrganization(ctx.organizationId!))).returning();
      if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      return project;
    }),

  archive: estimatorProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    const [project] = await getDb().update(projects).set({ status: "archivado" }).where(and(eq(projects.id, input.id), inOrganization(ctx.organizationId!))).returning({ id: projects.id });
    if (!project) throw new TRPCError({ code: "NOT_FOUND" }); return { success: true };
  }),

  restore: estimatorProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    const [project] = await getDb().update(projects).set({ status: "borrador" }).where(and(eq(projects.id, input.id), inOrganization(ctx.organizationId!))).returning({ id: projects.id });
    if (!project) throw new TRPCError({ code: "NOT_FOUND" }); return { success: true };
  }),

  delete: organizationAdminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    const [project] = await getDb().delete(projects).where(and(eq(projects.id, input.id), inOrganization(ctx.organizationId!))).returning({ id: projects.id });
    if (!project) throw new TRPCError({ code: "NOT_FOUND" }); return { success: true };
  }),

  stats: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const allProjects = await db.select().from(projects).where(inOrganization(ctx.organizationId!));
    const totalPresupuestos = allProjects.length;
    const totalMonto = allProjects.reduce((sum, p) => {
      const monto = parseFloat(p.montoTotal?.replace(/\./g, "") || "0");
      return sum + monto;
    }, 0);
    const enviados = allProjects.filter(p => p.status === "enviado").length;
    const ganados = allProjects.filter(p => p.status === "ganado").length;
    const adjudicados = ganados + allProjects.filter(p => p.status === "perdido").length;
    const tasaGanancia = adjudicados > 0 ? Math.round((ganados / adjudicados) * 1000) / 10 : 0;

    return {
      totalPresupuestos,
      totalMonto,
      enviados,
      ganados,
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
      .orderBy(desc(priceAlerts.createdAt)).then(rows => rows.map(({ alert }) => alert));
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
