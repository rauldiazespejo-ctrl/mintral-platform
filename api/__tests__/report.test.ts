import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { createBudgetPdf } from '../lib/report';

describe('budget PDF report', () => {
  it('creates a valid single-page PDF from persisted budget values', async () => {
    const bytes = await createBudgetPdf({ name: 'Proyecto Norte', client: 'Cliente Uno' }, [
      { description: 'Suministro de acero', unit: 'kg', quantity: '10', unitPrice: '1200', totalPrice: '12000' },
    ]);
    expect(Buffer.from(bytes).subarray(0, 5).toString()).toBe('%PDF-');
    const document = await PDFDocument.load(bytes);
    expect(document.getPageCount()).toBe(1);
    expect(document.getTitle()).toBe('Presupuesto - Proyecto Norte');
  });

  it('paginates large budgets', async () => {
    const items = Array.from({ length: 90 }, (_, index) => ({ description: `Partida ${index + 1}`, unit: 'un', quantity: '1', unitPrice: '100', totalPrice: '100' }));
    const document = await PDFDocument.load(await createBudgetPdf({ name: 'Proyecto extenso' }, items));
    expect(document.getPageCount()).toBeGreaterThan(1);
  });
});
