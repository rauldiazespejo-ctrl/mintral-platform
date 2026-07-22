import { createHash } from 'node:crypto'
import { TRPCError } from '@trpc/server'
import ExcelJS from 'exceljs'

export const MAX_ITEMIZED_BYTES = 10 * 1024 * 1024
export const MAX_ITEMIZED_BASE64 = Math.ceil(MAX_ITEMIZED_BYTES / 3) * 4 + 4
const MAX_WORKSHEETS = 30
const MAX_ROWS_PER_SHEET = 20_000

export type ItemizedBudgetRow = {
  code: string
  chapterCode: string
  chapterName: string
  description: string
  unit: string
  quantity: number
  unitPrice: number | null
  totalPrice: number | null
  sheet: string
  row: number
}

export type ItemizedPriceReference = {
  resourceName: string
  category: 'partida' | 'mano_obra'
  unit: string
  price: number
  currency: 'CLP'
  sheet: string
  row: number
  valueColumn: string
}

export type ItemizedWorkbookResult = {
  checksumSha256: string
  sourceSize: number
  sheets: string[]
  budgetRows: ItemizedBudgetRow[]
  priceReferences: ItemizedPriceReference[]
  warnings: string[]
}

function decodeBase64(value: string) {
  if (!value || value.length > MAX_ITEMIZED_BASE64 || value.length % 4 !== 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'El archivo Excel no contiene Base64 válido' })
  const paddingStart = value.endsWith('==') ? value.length - 2 : value.endsWith('=') ? value.length - 1 : value.length
  for (let index = 0; index < paddingStart; index += 1) {
    const code = value.charCodeAt(index)
    if (!((code >= 65 && code <= 90) || (code >= 97 && code <= 122) || (code >= 48 && code <= 57) || code === 43 || code === 47)) throw new TRPCError({ code: 'BAD_REQUEST', message: 'El archivo Excel no contiene Base64 válido' })
  }
  for (let index = paddingStart; index < value.length; index += 1) if (value.charCodeAt(index) !== 61) throw new TRPCError({ code: 'BAD_REQUEST', message: 'El archivo Excel no contiene Base64 válido' })
  const bytes = Buffer.from(value, 'base64')
  if (!bytes.length || bytes.length > MAX_ITEMIZED_BYTES) throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'El itemizado debe pesar como máximo 10 MB' })
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new TRPCError({ code: 'BAD_REQUEST', message: 'El archivo no tiene una estructura XLSX válida' })
  return bytes
}

function normalized(value: unknown) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
}

function cellText(cell: ExcelJS.Cell) {
  try {
    return cell.text.trim()
  } catch {
    const value = cell.value
    return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : ''
  }
}

function numericCell(cell: ExcelJS.Cell): number | null {
  const value = cell.value
  const candidate = typeof value === 'object' && value !== null && 'formula' in value ? value.result : value
  if (typeof candidate === 'number' && Number.isFinite(candidate)) return candidate
  if (typeof candidate === 'string') {
    const cleaned = candidate.trim().replace(/\s/g, '').replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.')
    const parsed = Number(cleaned)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function findHeader(sheet: ExcelJS.Worksheet, required: string[]) {
  for (let rowNumber = 1; rowNumber <= Math.min(sheet.rowCount, 40); rowNumber += 1) {
    const row = sheet.getRow(rowNumber)
    const labels = Array.from({ length: Math.min(sheet.columnCount, 40) }, (_, index) => normalized(cellText(row.getCell(index + 1))))
    if (required.every(term => labels.some(label => label.includes(term)))) return { rowNumber, labels }
  }
  return null
}

function parseBudgetSheet(sheet: ExcelJS.Worksheet, warnings: string[]) {
  const header = findHeader(sheet, ['descripcion', 'unidad', 'cantidad'])
  if (!header) return []
  const findColumn = (term: string) => header.labels.findIndex(label => label.includes(term)) + 1
  const firstColumn = (...terms: string[]) => terms.map(findColumn).find(column => column > 0) ?? 0
  const columns = {
    code: firstColumn('item', 'codigo'),
    description: findColumn('descripcion'),
    unit: findColumn('unidad'),
    quantity: findColumn('cantidad'),
    unitPrice: firstColumn('pu total', 'precio unitario'),
    total: firstColumn('total [clp]', 'total clp'),
  }
  if (Object.values(columns).some(column => column <= 0)) return []
  const rows: ItemizedBudgetRow[] = []
  let chapterCode = 'GENERAL'
  let chapterName = 'General'
  for (let rowNumber = header.rowNumber + 1; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber)
    const code = cellText(row.getCell(columns.code))
    const description = cellText(row.getCell(columns.description))
    const unit = cellText(row.getCell(columns.unit))
    const quantity = numericCell(row.getCell(columns.quantity))
    if (!description) continue
    if (code && !unit && !/^subtotal/i.test(code) && !/^(costo|utilidades|gastos|total)/i.test(description)) {
      chapterCode = code
      chapterName = description
      continue
    }
    if (!code || /^subtotal/i.test(code) || !unit || quantity === null || quantity <= 0) continue
    const rawUnitPrice = numericCell(row.getCell(columns.unitPrice))
    const rawTotal = numericCell(row.getCell(columns.total))
    const unitPrice = rawUnitPrice !== null && rawUnitPrice > 0 ? rawUnitPrice : null
    const totalPrice = rawTotal !== null && rawTotal > 0 ? rawTotal : unitPrice === null ? null : unitPrice * quantity
    rows.push({ code, chapterCode, chapterName, description, unit, quantity, unitPrice, totalPrice, sheet: sheet.name, row: rowNumber })
  }
  const duplicateCodes = rows.filter((row, index) => rows.findIndex(candidate => candidate.code === row.code) !== index).map(row => row.code)
  if (duplicateCodes.length) warnings.push(`Códigos de partida duplicados: ${[...new Set(duplicateCodes)].join(', ')}`)
  return rows
}

function parseWageSheet(sheet: ExcelJS.Worksheet) {
  const header = findHeader(sheet, ['componente costos mensual', 'total de haberes'])
  if (!header) return []
  const nameColumn = header.labels.findIndex(label => label.includes('componente costos mensual')) + 1
  const priceColumn = header.labels.findIndex(label => label.includes('total de haberes')) + 1
  const results: ItemizedPriceReference[] = []
  let inData = false
  for (let rowNumber = header.rowNumber + 1; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber)
    const name = cellText(row.getCell(nameColumn))
    const price = numericCell(row.getCell(priceColumn))
    if (/^(directos|indirectos)$/i.test(name)) { inData = true; continue }
    if (!inData || !name || name.startsWith('*') || price === null || price <= 0) continue
    results.push({ resourceName: name, category: 'mano_obra', unit: 'mes', price, currency: 'CLP', sheet: sheet.name, row: rowNumber, valueColumn: row.getCell(priceColumn).address.replace(/\d+$/, '') })
  }
  return results
}

export async function extractItemizedWorkbook(input: { fileName: string; base64: string }): Promise<ItemizedWorkbookResult> {
  if (!input.fileName.toLowerCase().endsWith('.xlsx')) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Sólo se admiten itemizados XLSX' })
  const bytes = decodeBase64(input.base64)
  const workbook = new ExcelJS.Workbook()
  try {
    await workbook.xlsx.load(bytes as unknown as Parameters<typeof workbook.xlsx.load>[0])
  } catch {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'No fue posible leer el XLSX; verifique que no esté dañado, cifrado o protegido' })
  }
  if (!workbook.worksheets.length || workbook.worksheets.length > MAX_WORKSHEETS) throw new TRPCError({ code: 'BAD_REQUEST', message: 'El XLSX no contiene una cantidad válida de hojas' })
  if (workbook.worksheets.some(sheet => sheet.rowCount > MAX_ROWS_PER_SHEET)) throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Una hoja supera el máximo de 20.000 filas' })
  const warnings: string[] = []
  const budgetRows = workbook.worksheets.flatMap(sheet => parseBudgetSheet(sheet, warnings))
  const wageReferences = workbook.worksheets.flatMap(parseWageSheet)
  const itemReferences: ItemizedPriceReference[] = budgetRows.filter(row => row.unitPrice !== null).map(row => ({ resourceName: row.description, category: 'partida', unit: row.unit, price: row.unitPrice!, currency: 'CLP', sheet: row.sheet, row: row.row, valueColumn: 'F' }))
  if (!budgetRows.length && !wageReferences.length) throw new TRPCError({ code: 'BAD_REQUEST', message: 'No se detectó una tabla de itemizado ni una tabla de remuneraciones compatible' })
  if (budgetRows.length && !itemReferences.length) warnings.push('El itemizado contiene cantidades, pero no precios unitarios reales; sus partidas se importarán como pendientes de valorización')
  return { checksumSha256: createHash('sha256').update(bytes).digest('hex'), sourceSize: bytes.length, sheets: workbook.worksheets.map(sheet => sheet.name), budgetRows, priceReferences: [...itemReferences, ...wageReferences], warnings }
}
