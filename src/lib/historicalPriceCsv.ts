export type HistoricalPriceImportRow = {
  resourceName: string;
  category: string;
  unit: string;
  price: string;
  currency: string;
  region?: string;
  source: string;
  observedAt: string;
};

function normalize(value: string) {
  return value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s_-]+/g, '');
}

function parseRows(text: string) {
  const first = text.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = []; let row: string[] = []; let field = ''; let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"') { if (quoted && text[index + 1] === '"') { field += '"'; index += 1; } else quoted = !quoted; }
    else if (char === delimiter && !quoted) { row.push(field.trim()); field = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) { if (char === '\r' && text[index + 1] === '\n') index += 1; row.push(field.trim()); field = ''; if (row.some(Boolean)) rows.push(row); row = []; }
    else field += char;
  }
  row.push(field.trim()); if (row.some(Boolean)) rows.push(row);
  if (quoted) throw new Error('El CSV contiene una comilla sin cerrar');
  return rows;
}

function money(value: string) {
  const cleaned = value.replace(/[$\s]/g, '');
  const normalized = cleaned.includes(',') ? cleaned.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(?:\.\d{3})+$/.test(cleaned) ? cleaned.replace(/\./g, '') : cleaned;
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) throw new Error(`Precio inválido: ${value}`);
  return normalized;
}

export function parseHistoricalPriceCsv(text: string): HistoricalPriceImportRow[] {
  const rows = parseRows(text.replace(/^\uFEFF/, ''));
  if (rows.length < 2) throw new Error('El CSV debe incluir encabezados y al menos un precio');
  const headers = rows[0].map(normalize);
  const read = (cells: string[], aliases: string[]) => { const index = headers.findIndex((header) => aliases.includes(header)); return index < 0 ? '' : cells[index]?.trim() ?? ''; };
  return rows.slice(1).map((cells, index) => {
    const resourceName = read(cells, ['recurso', 'resource', 'resourcename', 'nombre']);
    const category = read(cells, ['categoria', 'category']);
    const unit = read(cells, ['unidad', 'unit']);
    const rawPrice = read(cells, ['precio', 'price']);
    const source = read(cells, ['fuente', 'source']);
    const observedAt = read(cells, ['fecha', 'observedat', 'fechaprecio']);
    if (!resourceName || !category || !unit || !rawPrice || !source || !/^\d{4}-\d{2}-\d{2}$/.test(observedAt)) throw new Error(`Fila ${index + 2}: faltan campos obligatorios o la fecha no usa YYYY-MM-DD`);
    const currency = (read(cells, ['moneda', 'currency']) || 'CLP').toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) throw new Error(`Fila ${index + 2}: moneda inválida`);
    const region = read(cells, ['region']);
    return { resourceName, category, unit, price: money(rawPrice), currency, source, observedAt, ...(region ? { region } : {}) };
  });
}
