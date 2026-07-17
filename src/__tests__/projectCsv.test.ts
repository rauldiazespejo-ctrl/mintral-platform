import { describe, expect, it } from 'vitest';
import { parseProjectCsv } from '../lib/projectCsv';

describe('project CSV import', () => {
  it('parses Chilean semicolon CSV files and normalizes values', () => {
    expect(parseProjectCsv('nombre;cliente;tipo;estado;monto total\n"Mina Norte";ACME;Subterránea;En Revisión;$ 1.234.567')).toEqual([{
      name: 'Mina Norte', client: 'ACME', type: 'subterranea', status: 'en_revision', montoTotal: '1234567',
    }]);
  });

  it('supports quoted commas and escaped quotes', () => {
    expect(parseProjectCsv('name,description\nProyecto 1,"Obra, sector ""A"""')[0]).toMatchObject({
      name: 'Proyecto 1', description: 'Obra, sector "A"',
    });
  });

  it('rejects missing names and invalid catalog values', () => {
    expect(() => parseProjectCsv('cliente,tipo\nACME,industrial')).toThrow(/nombre/);
    expect(() => parseProjectCsv('nombre,tipo\nProyecto,espacial')).toThrow(/tipo inválido/);
  });
});
