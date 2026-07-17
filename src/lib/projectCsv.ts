export type ProjectImportRow = {
  name: string;
  client?: string;
  description?: string;
  type?: 'superficie' | 'subterranea' | 'industrial' | 'obra_civil';
  status?: 'borrador' | 'en_revision' | 'enviado' | 'ganado' | 'perdido' | 'archivado';
  region?: string;
  comuna?: string;
  altitud?: string;
  distanciaSantiago?: string;
  turno?: '7x7' | '5x2' | '4x3' | '14x14';
  montoTotal?: string;
  costoReal?: string;
  fechaLimite?: string;
  fechaInicio?: string;
};

function normalize(value: string) {
  return value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s_-]+/g, '');
}

function delimiterFor(text: string) {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  return (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
}

function parseRows(text: string): string[][] {
  const delimiter = delimiterFor(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') { field += '"'; index += 1; }
      else quoted = !quoted;
    } else if (character === delimiter && !quoted) {
      row.push(field.trim()); field = '';
    } else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && text[index + 1] === '\n') index += 1;
      row.push(field.trim()); field = '';
      if (row.some(Boolean)) rows.push(row);
      row = [];
    } else {
      field += character;
    }
  }
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);
  if (quoted) throw new Error('El CSV contiene una comilla sin cerrar');
  return rows;
}

function normalizeMoney(raw: string): string {
  const cleaned = raw.replace(/[$\s]/g, '');
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) normalized = cleaned.replace(/\./g, '').replace(',', '.');
  else if (cleaned.includes(',')) normalized = cleaned.replace(/\./g, '').replace(',', '.');
  else if ((cleaned.match(/\./g)?.length ?? 0) > 1 || /^\d{1,3}(?:\.\d{3})+$/.test(cleaned)) normalized = cleaned.replace(/\./g, '');
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) throw new Error(`Monto inválido: ${raw}`);
  return normalized;
}

const typeValues: Record<string, NonNullable<ProjectImportRow['type']>> = {
  superficie: 'superficie', subterranea: 'subterranea', industrial: 'industrial', obracivil: 'obra_civil',
};
const statusValues: Record<string, NonNullable<ProjectImportRow['status']>> = {
  borrador: 'borrador', enrevision: 'en_revision', enviado: 'enviado', ganado: 'ganado', perdido: 'perdido', archivado: 'archivado',
};

export function parseProjectCsv(text: string): ProjectImportRow[] {
  const rows = parseRows(text.replace(/^\uFEFF/, ''));
  if (rows.length < 2) throw new Error('El CSV debe incluir encabezados y al menos un proyecto');
  const headers = rows[0].map(normalize);
  const nameIndex = headers.findIndex((header) => ['name', 'nombre', 'proyecto'].includes(header));
  if (nameIndex < 0) throw new Error('Falta la columna obligatoria "nombre"');

  const value = (cells: string[], aliases: string[]) => {
    const index = headers.findIndex((header) => aliases.includes(header));
    return index >= 0 ? cells[index]?.trim() ?? '' : '';
  };

  return rows.slice(1).map((cells, index) => {
    const name = cells[nameIndex]?.trim();
    if (!name) throw new Error(`Fila ${index + 2}: el nombre es obligatorio`);
    const result: ProjectImportRow = { name };
    const client = value(cells, ['client', 'cliente']); if (client) result.client = client;
    const description = value(cells, ['description', 'descripcion']); if (description) result.description = description;
    const region = value(cells, ['region']); if (region) result.region = region;
    const comuna = value(cells, ['comuna']); if (comuna) result.comuna = comuna;
    const altitud = value(cells, ['altitud']); if (altitud) result.altitud = altitud;
    const distance = value(cells, ['distanciasantiago']); if (distance) result.distanciaSantiago = distance;
    const deadline = value(cells, ['fechalimite']); if (deadline) result.fechaLimite = deadline;
    const start = value(cells, ['fechainicio']); if (start) result.fechaInicio = start;
    const type = value(cells, ['type', 'tipo']);
    if (type) {
      result.type = typeValues[normalize(type)];
      if (!result.type) throw new Error(`Fila ${index + 2}: tipo inválido "${type}"`);
    }
    const status = value(cells, ['status', 'estado']);
    if (status) {
      result.status = statusValues[normalize(status)];
      if (!result.status) throw new Error(`Fila ${index + 2}: estado inválido "${status}"`);
    }
    const turno = value(cells, ['turno']);
    if (turno) {
      if (!['7x7', '5x2', '4x3', '14x14'].includes(turno)) throw new Error(`Fila ${index + 2}: turno inválido "${turno}"`);
      result.turno = turno as NonNullable<ProjectImportRow['turno']>;
    }
    const amount = value(cells, ['montototal', 'monto', 'amount']);
    if (amount) result.montoTotal = normalizeMoney(amount);
    const actualCost = value(cells, ['costoreal', 'real', 'actualcost']);
    if (actualCost) result.costoReal = normalizeMoney(actualCost);
    return result;
  });
}
