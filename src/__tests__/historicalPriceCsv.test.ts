import { describe, expect, it } from 'vitest';
import { parseHistoricalPriceCsv } from '../lib/historicalPriceCsv';

describe('historical price CSV import', () => {
  it('normalizes Chilean prices and requires traceable metadata', () => {
    expect(parseHistoricalPriceCsv('recurso;categoria;unidad;precio;moneda;region;fuente;fecha\nAcero A36;material;kg;$ 1.250,50;clp;Antofagasta;OC-2026-15;2026-07-01')).toEqual([{
      resourceName: 'Acero A36', category: 'material', unit: 'kg', price: '1250.50', currency: 'CLP', region: 'Antofagasta', source: 'OC-2026-15', observedAt: '2026-07-01',
    }]);
  });

  it('rejects rows without a source or valid date', () => {
    expect(() => parseHistoricalPriceCsv('recurso;categoria;unidad;precio;fuente;fecha\nAcero;material;kg;100;;2026-07-01')).toThrow(/campos obligatorios/);
    expect(() => parseHistoricalPriceCsv('recurso;categoria;unidad;precio;fuente;fecha\nAcero;material;kg;100;Proveedor;01-07-2026')).toThrow(/YYYY-MM-DD/);
  });
});
