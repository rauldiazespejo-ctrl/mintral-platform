import { TRPCError } from '@trpc/server'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { budgetItems, documents, historicalPrices, wbsNodes } from '../db/schema'
import { requireOrganizationProject } from './lib/authorization'
import { extractItemizedWorkbook, MAX_ITEMIZED_BASE64 } from './lib/itemized-extractor'
import { createRouter, estimatorProcedure } from './middleware'
import { getDb } from './queries/connection'

const uploadInput = z.object({
  fileName: z.string().trim().min(1).max(255),
  base64: z.string().max(MAX_ITEMIZED_BASE64),
})

const dateInput = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD').refine(value => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), 'Fecha inválida')

export const itemizedRouter = createRouter({
  preview: estimatorProcedure.input(uploadInput).mutation(async ({ input }) => {
    const result = await extractItemizedWorkbook(input)
    return {
      checksumSha256: result.checksumSha256,
      sourceSize: result.sourceSize,
      sheets: result.sheets,
      budgetRows: result.budgetRows.length,
      valuedBudgetRows: result.budgetRows.filter(row => row.unitPrice !== null).length,
      priceReferences: result.priceReferences.length,
      wageReferences: result.priceReferences.filter(row => row.category === 'mano_obra').length,
      warnings: result.warnings,
      sampleBudgetRows: result.budgetRows.slice(0, 8),
      sampleReferences: result.priceReferences.slice(0, 8),
    }
  }),

  import: estimatorProcedure.input(uploadInput.extend({
    projectId: z.number().int().positive().optional(),
    observedAt: dateInput,
    region: z.string().trim().max(100).optional(),
  })).mutation(async ({ input, ctx }) => {
    if (input.projectId) await requireOrganizationProject(input.projectId, ctx.organizationId!)
    const result = await extractItemizedWorkbook(input)
    if (result.budgetRows.length > 500 || result.priceReferences.length > 500) throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'El itemizado supera 500 partidas o referencias; divídalo en archivos controlados' })
    return getDb().transaction(async tx => {
      let [document] = await tx.select().from(documents).where(and(eq(documents.organizationId, ctx.organizationId!), eq(documents.checksumSha256, result.checksumSha256)))
      if (!document) {
        [document] = await tx.insert(documents).values({
          organizationId: ctx.organizationId!, projectId: input.projectId, name: input.fileName, originalFilename: input.fileName,
          content: JSON.stringify({ sheets: result.sheets, budgetRows: result.budgetRows.length, priceReferences: result.priceReferences.length, warnings: result.warnings }),
          status: 'borrador_validacion', classification: 'interno', checksumSha256: result.checksumSha256, extractionMethod: 'local_xlsx_itemized_v1',
          externalProcessingAllowed: false, sourceType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', sourceSize: result.sourceSize, uploadedBy: ctx.user!.id,
        }).returning()
      } else if (input.projectId && !document.projectId) {
        [document] = await tx.update(documents).set({ projectId: input.projectId }).where(eq(documents.id, document.id)).returning()
      }

      const existingPrices = await tx.select({ id: historicalPrices.id }).from(historicalPrices).where(and(eq(historicalPrices.organizationId, ctx.organizationId!), eq(historicalPrices.sourceDocumentId, document.id)))
      let pricesImported = 0
      if (!existingPrices.length && result.priceReferences.length) {
        await tx.insert(historicalPrices).values(result.priceReferences.map(reference => ({
          organizationId: ctx.organizationId!, resourceName: reference.resourceName, category: reference.category, unit: reference.unit,
          price: reference.price.toFixed(2), currency: reference.currency, region: input.region || null,
          source: `${input.fileName} · ${reference.sheet}!${reference.valueColumn}${reference.row} · SHA-256 ${result.checksumSha256}`,
          sourceDocumentId: document.id, sourcePage: reference.row, validationStatus: 'pendiente_revision' as const,
          createdBy: ctx.user!.id, observedAt: new Date(`${input.observedAt}T00:00:00Z`),
        })))
        pricesImported = result.priceReferences.length
      }

      let budgetImported = 0
      if (input.projectId && result.budgetRows.length) {
        const existingBudget = await tx.select({ id: budgetItems.id }).from(budgetItems).where(and(eq(budgetItems.projectId, input.projectId), eq(budgetItems.sourceDocumentId, document.id)))
        if (!existingBudget.length) {
          const chapterIds = new Map<string, number>()
          for (const chapter of [...new Map(result.budgetRows.map(row => [row.chapterCode, { code: row.chapterCode, name: row.chapterName }])).values()]) {
            let [wbs] = await tx.select({ id: wbsNodes.id }).from(wbsNodes).where(and(eq(wbsNodes.projectId, input.projectId), eq(wbsNodes.code, chapter.code)))
            if (!wbs) [wbs] = await tx.insert(wbsNodes).values({ projectId: input.projectId, code: chapter.code, name: chapter.name, type: 'capitulo' }).returning({ id: wbsNodes.id })
            chapterIds.set(chapter.code, wbs.id)
          }
          await tx.insert(budgetItems).values(result.budgetRows.map(row => ({
            projectId: input.projectId!, wbsNodeId: chapterIds.get(row.chapterCode)!, description: `${row.code} · ${row.description}`,
            unit: row.unit, quantity: String(row.quantity), unitPrice: row.unitPrice?.toFixed(2) ?? null, totalPrice: row.totalPrice?.toFixed(2) ?? null,
            currency: row.unitPrice === null ? null : 'CLP', formula: row.unitPrice === null ? null : 'cantidad × precio unitario',
            source: `${input.fileName} · ${row.sheet}!fila ${row.row} · SHA-256 ${result.checksumSha256}`,
            sourceDocumentId: document.id, sourcePage: row.row, validationStatus: 'pendiente_revision' as const, createdBy: ctx.user!.id,
          })))
          budgetImported = result.budgetRows.length
        }
      }
      return { documentId: document.id, pricesImported, pricesSkipped: existingPrices.length ? result.priceReferences.length : 0, budgetImported, budgetSkipped: input.projectId && !budgetImported ? result.budgetRows.length : 0, warnings: result.warnings }
    })
  }),
})
