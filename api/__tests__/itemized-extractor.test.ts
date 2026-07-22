import { describe, expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import { extractItemizedWorkbook } from '../lib/itemized-extractor'

async function itemizedBase64() {
  const workbook = new ExcelJS.Workbook()
  const itemized = workbook.addWorksheet('Itemizado')
  itemized.getRow(5).values = [null, 'ÍTEM', 'DESCRIPCIÓN / WBS', 'UNIDAD', 'CANTIDAD', 'PU Total', 'Total [CLP]', 'Código BMP', 'Comentarios']
  itemized.getRow(7).values = [null, '1', 'MOVILIZACIÓN', null, null, null, null]
  itemized.getRow(8).values = [null, '1.1', 'Movilización de personal', 'GL', 1, null, { formula: 'E8*F8', result: 0 }]
  itemized.getRow(9).values = [null, '1.2', 'Camión pluma', 'HR', 10, 85_000, { formula: 'E9*F9', result: 850_000 }]
  const wages = workbook.addWorksheet('FORM A-5.2')
  wages.getRow(3).values = ['Componente Costos Mensual', 'Sueldo Base', 'Gratificación', 'Bono', 'Noche', 'HE', 'Festivo', 'Imponible', 'AFP', 'Salud', 'Tributable', 'Impuesto', 'Líquido', 'Total de haberes']
  wages.getRow(4).values = ['DIRECTOS']
  wages.getRow(5).values = ['Soldador calificado', 1_000_000, 0, 0, 0, 0, 0, 1_000_000, 0, 0, 0, 0, 0, 1_350_000]
  return Buffer.from(await workbook.xlsx.writeBuffer()).toString('base64')
}

describe('itemized workbook extraction', () => {
  it('separates unvalued budget rows from real price references', async () => {
    const result = await extractItemizedWorkbook({ fileName: 'itemizado.xlsx', base64: await itemizedBase64() })
    expect(result.budgetRows).toHaveLength(2)
    expect(result.budgetRows[0]).toMatchObject({ code: '1.1', unitPrice: null, totalPrice: null, chapterCode: '1' })
    expect(result.budgetRows[1]).toMatchObject({ code: '1.2', unitPrice: 85_000, totalPrice: 850_000 })
    expect(result.priceReferences).toEqual(expect.arrayContaining([
      expect.objectContaining({ resourceName: 'Camión pluma', category: 'partida', price: 85_000, unit: 'HR' }),
      expect.objectContaining({ resourceName: 'Soldador calificado', category: 'mano_obra', price: 1_350_000, unit: 'mes' }),
    ]))
    expect(result.warnings).toHaveLength(0)
    expect(result.checksumSha256).toMatch(/^[a-f0-9]{64}$/)
  })

  it('rejects a workbook without recognized source tables', async () => {
    const workbook = new ExcelJS.Workbook()
    workbook.addWorksheet('Vacía').getCell('A1').value = 'Sin itemizado'
    const base64 = Buffer.from(await workbook.xlsx.writeBuffer()).toString('base64')
    await expect(extractItemizedWorkbook({ fileName: 'vacio.xlsx', base64 })).rejects.toMatchObject({ code: 'BAD_REQUEST' })
  })
})
