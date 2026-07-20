import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

type BudgetReportProject = { name: string; client?: string | null };
type BudgetReportItem = { description?: string | null; unit?: string | null; quantity?: string | null; unitPrice?: string | null; totalPrice?: string | null; currency?: string | null };

const money = (value: string | null | undefined, currency?: string | null) => value === null || value === undefined
  ? 'No informado'
  : `${currency ?? 'SIN MONEDA'} ${Number(value).toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function fitText(value: string, font: PDFFont, size: number, width: number) {
  if (font.widthOfTextAtSize(value, size) <= width) return value;
  let result = value;
  while (result.length > 1 && font.widthOfTextAtSize(`${result}...`, size) > width) result = result.slice(0, -1);
  return `${result}...`;
}

function drawTableHeader(page: PDFPage, bold: PDFFont, y: number) {
  page.drawRectangle({ x: 42, y: y - 4, width: 511, height: 22, color: rgb(0.12, 0.12, 0.12) });
  const labels: Array<[string, number]> = [['Descripción', 48], ['Unidad', 300], ['Cantidad', 355], ['P. unitario', 418], ['Total', 497]];
  labels.forEach(([label, x]) => page.drawText(label, { x, y: y + 3, size: 8, font: bold, color: rgb(1, 1, 1) }));
}

export async function createBudgetPdf(project: BudgetReportProject, items: BudgetReportItem[]) {
  const document = await PDFDocument.create();
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  let page = document.addPage([595.28, 841.89]);
  let y = 785;

  const drawTitle = (continued = false) => {
    page.drawText(continued ? 'Presupuesto - continuación' : 'Presupuesto de proyecto', { x: 42, y, size: 20, font: bold, color: rgb(0.16, 0.16, 0.16) });
    y -= 28;
    page.drawText(fitText(project.name, bold, 12, 500), { x: 42, y, size: 12, font: bold });
    y -= 17;
    page.drawText(`Cliente: ${project.client || 'No informado'}`, { x: 42, y, size: 9, font: regular, color: rgb(0.35, 0.35, 0.35) });
    y -= 15;
    page.drawText(`Generado: ${new Date().toLocaleDateString('es-CL')}`, { x: 42, y, size: 9, font: regular, color: rgb(0.35, 0.35, 0.35) });
    y -= 31;
    drawTableHeader(page, bold, y);
    y -= 18;
  };

  drawTitle();
  for (const item of items) {
    if (y < 70) {
      page = document.addPage([595.28, 841.89]);
      y = 785;
      drawTitle(true);
    }
    page.drawLine({ start: { x: 42, y: y - 7 }, end: { x: 553, y: y - 7 }, thickness: 0.4, color: rgb(0.85, 0.85, 0.85) });
    page.drawText(fitText(item.description || 'Sin descripción', regular, 8, 238), { x: 48, y, size: 8, font: regular });
    page.drawText(fitText(item.unit || '-', regular, 8, 45), { x: 300, y, size: 8, font: regular });
    page.drawText(fitText(item.quantity || 'No informado', regular, 8, 52), { x: 355, y, size: 8, font: regular });
    page.drawText(fitText(money(item.unitPrice, item.currency), regular, 8, 70), { x: 418, y, size: 8, font: regular });
    page.drawText(fitText(money(item.totalPrice, item.currency), regular, 8, 52), { x: 497, y, size: 8, font: regular });
    y -= 20;
  }

  const currencies = new Set(items.map(item => item.currency).filter((value): value is string => Boolean(value)));
  const complete = items.length > 0 && items.every(item => item.totalPrice !== null && item.totalPrice !== undefined && Boolean(item.currency));
  const total = complete && currencies.size === 1 ? items.reduce((sum, item) => sum + Number(item.totalPrice), 0) : null;
  if (y < 75) { page = document.addPage([595.28, 841.89]); y = 785; }
  page.drawRectangle({ x: 377, y: y - 8, width: 176, height: 28, color: rgb(0.83, 0.64, 0.45) });
  page.drawText('TOTAL', { x: 389, y: y + 1, size: 10, font: bold, color: rgb(1, 1, 1) });
  page.drawText(fitText(money(total === null ? null : String(total), currencies.size === 1 ? [...currencies][0] : null), bold, 10, 105), { x: 445, y: y + 1, size: 10, font: bold, color: rgb(1, 1, 1) });

  const pages = document.getPages();
  pages.forEach((current, index) => current.drawText(`Página ${index + 1} de ${pages.length}`, { x: 480, y: 25, size: 8, font: regular, color: rgb(0.45, 0.45, 0.45) }));
  document.setTitle(`Presupuesto - ${project.name}`);
  document.setCreator('Mintral Platform');
  return document.save();
}
