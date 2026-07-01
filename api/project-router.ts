import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { projects, priceAlerts, activities } from "../db/schema";
import { eq, desc, count } from "drizzle-orm";

export const projectRouter = createRouter({
  list: publicQuery.query(async () => {
    const db = getDb();
    return db.select().from(projects).orderBy(desc(projects.createdAt));
  }),

  getById: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const [project] = await db.select().from(projects).where(eq(projects.id, input.id));
      return project ?? null;
    }),

  create: publicQuery
    .input(z.object({
      name: z.string().min(1),
      client: z.string().optional(),
      description: z.string().optional(),
      type: z.enum(["superficie", "subterranea", "industrial", "obra_civil"]).default("superficie"),
      status: z.enum(["borrador", "en_revision", "enviado", "ganado", "perdido", "archivado"]).default("borrador"),
      region: z.string().optional(),
      comuna: z.string().optional(),
      altitud: z.string().optional(),
      distanciaSantiago: z.string().optional(),
      turno: z.enum(["7x7", "5x2", "4x3", "14x14"]).default("7x7"),
      montoTotal: z.string().optional(),
      fechaLimite: z.string().optional(),
      fechaInicio: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const [result] = await db.insert(projects).values({
        ...input,
        fechaLimite: input.fechaLimite ? new Date(input.fechaLimite) : undefined,
        fechaInicio: input.fechaInicio ? new Date(input.fechaInicio) : undefined,
      }).$returningId();
      return { id: result.id };
    }),

  stats: publicQuery.query(async () => {
    const db = getDb();
    const allProjects = await db.select().from(projects);
    const totalPresupuestos = allProjects.length;
    const totalMonto = allProjects.reduce((sum, p) => {
      const monto = parseFloat(p.montoTotal?.replace(/\./g, "") || "0");
      return sum + monto;
    }, 0);
    const enviados = allProjects.filter(p => p.status === "enviado").length;
    const ganados = allProjects.filter(p => p.status === "ganado").length;
    const tasaGanancia = enviados > 0 ? Math.round((ganados / enviados) * 100 * 10) / 10 : 0;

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
  list: publicQuery.query(async () => {
    const db = getDb();
    return db.select().from(priceAlerts).orderBy(desc(priceAlerts.createdAt));
  }),
});

export const activityRouter = createRouter({
  list: publicQuery.query(async () => {
    const db = getDb();
    return db.select().from(activities).orderBy(desc(activities.createdAt));
  }),
});
