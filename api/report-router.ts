import { TRPCError } from '@trpc/server';
import { and, asc, eq, lt, lte, or } from 'drizzle-orm';
import { z } from 'zod';
import { budgetItems, projects, reportJobs } from '../db/schema';
import { createBudgetPdf } from './lib/report';
import { authedQuery, createRouter, reviewerProcedure } from './middleware';
import { getDb } from './queries/connection';

async function buildBudgetReport(projectId: number, organizationId: number) {
  const [project] = await getDb().select({ name: projects.name, client: projects.client }).from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.organizationId, organizationId)));
  if (!project) throw new TRPCError({ code: 'NOT_FOUND', message: 'Proyecto no encontrado' });
  const items = await getDb().select({
    description: budgetItems.description,
    unit: budgetItems.unit,
    quantity: budgetItems.quantity,
    unitPrice: budgetItems.unitPrice,
    totalPrice: budgetItems.totalPrice,
    currency: budgetItems.currency,
    source: budgetItems.source,
    validationStatus: budgetItems.validationStatus,
  }).from(budgetItems).where(eq(budgetItems.projectId, projectId));
  if (!items.length) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'El proyecto no tiene partidas para reportar' });
  const invalid = items.filter(item => item.validationStatus !== 'aprobado' || !item.unit || item.quantity === null || item.unitPrice === null || item.totalPrice === null || !item.currency || !item.source);
  if (invalid.length) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: `Reporte bloqueado: ${invalid.length} partidas están pendientes, incompletas o sin fuente aprobada` });
  if (new Set(items.map(item => item.currency)).size !== 1) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Reporte bloqueado: no se pueden totalizar monedas diferentes' });
  const bytes = await createBudgetPdf(project, items);
  const safeName = project.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || `proyecto-${projectId}`;
  return { fileName: `presupuesto-${safeName}.pdf`, mimeType: 'application/pdf' as const, base64: Buffer.from(bytes).toString('base64') };
}

const MAX_ATTEMPTS = 3;
const RETRY_BACKOFF_MS = [60_000, 5 * 60_000]; // 1 min, then 5 min

export async function processDueReportJobs(limit = 5) {
  const due = await getDb().select({ id: reportJobs.id }).from(reportJobs)
    .where(and(eq(reportJobs.status, 'queued'), lte(reportJobs.runAt, new Date())))
    .orderBy(asc(reportJobs.runAt)).limit(limit);
  let completed = 0;
  let failed = 0;
  for (const candidate of due) {
    const [claimed] = await getDb().update(reportJobs).set({ status: 'processing', startedAt: new Date(), errorMessage: null })
      .where(and(eq(reportJobs.id, candidate.id), eq(reportJobs.status, 'queued'))).returning();
    if (!claimed) continue;
    try {
      const file = await buildBudgetReport(claimed.projectId, claimed.organizationId);
      await getDb().update(reportJobs).set({ status: 'completed', fileName: file.fileName, mimeType: file.mimeType, resultBase64: file.base64, completedAt: new Date() }).where(eq(reportJobs.id, claimed.id));
      completed += 1;
    } catch (error) {
      const attempts = claimed.attempts + 1;
      const message = error instanceof Error ? error.message.slice(0, 2000) : 'Error desconocido';
      if (attempts < MAX_ATTEMPTS) {
        // Re-queue with backoff instead of failing permanently on the first error.
        await getDb().update(reportJobs).set({
          status: 'queued',
          attempts,
          errorMessage: message,
          runAt: new Date(Date.now() + RETRY_BACKOFF_MS[Math.min(attempts - 1, RETRY_BACKOFF_MS.length - 1)]),
        }).where(eq(reportJobs.id, claimed.id));
      } else {
        await getDb().update(reportJobs).set({ status: 'failed', attempts, errorMessage: message, completedAt: new Date() }).where(eq(reportJobs.id, claimed.id));
      }
      failed += 1;
    }
  }
  return { claimed: due.length, completed, failed };
}

/**
 * Housekeeping: drops finished jobs (and their base64 payloads) older than
 * `olderThanDays`, so report results don't bloat the database forever.
 */
export async function purgeOldReportJobs(olderThanDays = 30) {
  const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
  const removed = await getDb().delete(reportJobs)
    .where(and(
      or(eq(reportJobs.status, 'completed'), eq(reportJobs.status, 'failed')),
      lt(reportJobs.createdAt, cutoff),
    ))
    .returning({ id: reportJobs.id });
  return { removed: removed.length };
}

export const reportRouter = createRouter({
  budgetPdf: authedQuery.input(z.object({ projectId: z.number().int().positive() })).mutation(({ input, ctx }) => buildBudgetReport(input.projectId, ctx.organizationId!)),

  schedule: reviewerProcedure.input(z.object({ projectId: z.number().int().positive(), runAt: z.string().datetime() })).mutation(async ({ input, ctx }) => {
    const runAt = new Date(input.runAt);
    if (runAt.getTime() > Date.now() + 366 * 24 * 60 * 60 * 1000) throw new TRPCError({ code: 'BAD_REQUEST', message: 'La programación no puede superar un año' });
    const [project] = await getDb().select({ id: projects.id }).from(projects).where(and(eq(projects.id, input.projectId), eq(projects.organizationId, ctx.organizationId!)));
    if (!project) throw new TRPCError({ code: 'NOT_FOUND' });
    const [job] = await getDb().insert(reportJobs).values({ organizationId: ctx.organizationId!, projectId: input.projectId, runAt, createdBy: ctx.user!.id }).returning();
    return job;
  }),

  jobs: authedQuery.input(z.object({ projectId: z.number().int().positive().optional() }).optional()).query(({ input, ctx }) => {
    const conditions = [eq(reportJobs.organizationId, ctx.organizationId!)];
    if (input?.projectId) conditions.push(eq(reportJobs.projectId, input.projectId));
    return getDb().select({ id: reportJobs.id, projectId: reportJobs.projectId, reportType: reportJobs.reportType, runAt: reportJobs.runAt, status: reportJobs.status, fileName: reportJobs.fileName, mimeType: reportJobs.mimeType, errorMessage: reportJobs.errorMessage, createdAt: reportJobs.createdAt, completedAt: reportJobs.completedAt })
      .from(reportJobs).where(and(...conditions)).orderBy(asc(reportJobs.runAt));
  }),

  jobFile: authedQuery.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    const [job] = await getDb().select().from(reportJobs).where(and(eq(reportJobs.id, input.id), eq(reportJobs.organizationId, ctx.organizationId!)));
    if (!job) throw new TRPCError({ code: 'NOT_FOUND' });
    if (job.status !== 'completed' || !job.resultBase64 || !job.fileName || !job.mimeType) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'El reporte programado aún no está disponible' });
    return { fileName: job.fileName, mimeType: job.mimeType, base64: job.resultBase64 };
  }),
});
