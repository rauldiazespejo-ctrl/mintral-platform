import { TRPCError } from '@trpc/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { budgetItems, projects } from '../db/schema';
import { createBudgetPdf } from './lib/report';
import { authedQuery, createRouter } from './middleware';
import { getDb } from './queries/connection';

export const reportRouter = createRouter({
  budgetPdf: authedQuery.input(z.object({ projectId: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    const [project] = await getDb().select({ name: projects.name, client: projects.client }).from(projects)
      .where(and(eq(projects.id, input.projectId), eq(projects.organizationId, ctx.organizationId!)));
    if (!project) throw new TRPCError({ code: 'NOT_FOUND', message: 'Project not found' });
    const items = await getDb().select({
      description: budgetItems.description,
      unit: budgetItems.unit,
      quantity: budgetItems.quantity,
      unitPrice: budgetItems.unitPrice,
      totalPrice: budgetItems.totalPrice,
    }).from(budgetItems).where(eq(budgetItems.projectId, input.projectId));
    const bytes = await createBudgetPdf(project, items);
    const safeName = project.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || `proyecto-${input.projectId}`;
    return { fileName: `presupuesto-${safeName}.pdf`, mimeType: 'application/pdf' as const, base64: Buffer.from(bytes).toString('base64') };
  }),
});
