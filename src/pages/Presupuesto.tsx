import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import {
  FileSpreadsheet, Plus, Search, Pencil, Eye, Download,
  DollarSign, CheckCircle, Clock
} from 'lucide-react';

// ── Helpers ──────────────────────────────────────────────

const formatCLP = (n: number) => '$' + n.toLocaleString('es-CL');

type BudgetStatus = 'Aprobado' | 'En Revision' | 'Borrador';

interface BudgetItem {
  id: number;
  codigo: string;
  item: string;
  unidad: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  estado: BudgetStatus;
}

// ── Mock Data ──────────────────────────────────────────────

const mockBudgetItems: BudgetItem[] = [
  { id: 1, codigo: 'MAT-001', item: 'Cemento Portland 42.5N', unidad: 'kg', cantidad: 12500, precioUnitario: 115, subtotal: 1437500, estado: 'Aprobado' },
  { id: 2, codigo: 'MAT-002', item: 'Acero de Refuerzo A63-42H', unidad: 'kg', cantidad: 8500, precioUnitario: 980, subtotal: 8330000, estado: 'Aprobado' },
  { id: 3, codigo: 'MAT-003', item: 'Hormigon H-30 Premezclado', unidad: 'm3', cantidad: 85, precioUnitario: 95000, subtotal: 8075000, estado: 'En Revision' },
  { id: 4, codigo: 'MO-001', item: 'Operario Especializado Cat. IV', unidad: 'hh', cantidad: 480, precioUnitario: 6200, subtotal: 2976000, estado: 'Aprobado' },
  { id: 5, codigo: 'MO-002', item: 'Capataz de Obra', unidad: 'hh', cantidad: 120, precioUnitario: 8500, subtotal: 1020000, estado: 'Aprobado' },
  { id: 6, codigo: 'EQ-001', item: 'Retroexcavadora CAT 320CL', unidad: 'hm', cantidad: 64, precioUnitario: 78000, subtotal: 4992000, estado: 'En Revision' },
  { id: 7, codigo: 'SC-001', item: 'Transporte Terrestre - Planta', unidad: 'GL', cantidad: 24, precioUnitario: 52000, subtotal: 1248000, estado: 'Borrador' },
  { id: 8, codigo: 'MAT-004', item: 'Encofrado Metálico Modular', unidad: 'm2', cantidad: 320, precioUnitario: 28500, subtotal: 9120000, estado: 'Borrador' },
];

const statusConfig: Record<BudgetStatus, { bg: string; text: string; border: string }> = {
  'Aprobado': { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30' },
  'En Revision': { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  'Borrador': { bg: 'bg-[#333]/50', text: 'text-[#888]', border: 'border-[#444]' },
};

// ── Component ──────────────────────────────────────────────

export default function Presupuesto() {
  const [items] = useState<BudgetItem[]>(mockBudgetItems);
  const [searchText, setSearchText] = useState('');

  const filteredItems = items.filter((item) => {
    if (!searchText.trim()) return true;
    const q = searchText.toLowerCase();
    return (
      item.codigo.toLowerCase().includes(q) ||
      item.item.toLowerCase().includes(q)
    );
  });

  const totalPresupuesto = items.reduce((s, i) => s + i.subtotal, 0);
  const itemsCount = items.length;
  const enRevision = items.filter((i) => i.estado === 'En Revision').length;
  const aprobados = items.filter((i) => i.estado === 'Aprobado').length;

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#ededed]">Presupuesto</h1>
          <p className="text-xs text-[#666666] mt-0.5">
            Gestion de presupuesto y costos de materiales, mano de obra y equipos
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="text-xs border-[#1f1f1f] bg-[#111111] text-[#a1a1a1] hover:text-[#ededed] hover:bg-[#171717]"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
            Exportar
          </Button>
          <Button
            size="sm"
            className="text-xs bg-[#d4a373] hover:bg-[#c49365] text-white"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
            Nuevo Item
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-[#d4a373]/15 flex items-center justify-center">
              <DollarSign className="w-4 h-4 text-[#d4a373]" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Total Presupuesto</p>
          <p className="text-sm font-semibold text-[#ededed] font-mono mt-1">{formatCLP(totalPresupuesto)}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4 text-blue-400" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Items</p>
          <p className="text-xl font-semibold text-[#ededed] mt-1">{itemsCount}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3" style={{ borderLeft: '2px solid #fbbf24' }}>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-yellow-500/15 flex items-center justify-center">
              <Clock className="w-4 h-4 text-yellow-400" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">En Revision</p>
          <p className="text-xl font-semibold text-yellow-400 mt-1">{enRevision}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3" style={{ borderLeft: '2px solid #4ade80' }}>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center">
              <CheckCircle className="w-4 h-4 text-emerald-400" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Aprobados</p>
          <p className="text-xl font-semibold text-emerald-400 mt-1">{aprobados}</p>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666666]" strokeWidth={1.5} />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Buscar por codigo o item..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#111111] border border-[#1f1f1f] rounded-lg text-xs text-[#ededed] placeholder:text-[#666666] focus:border-[#d4a373] outline-none transition-all"
          />
        </div>
      </div>

      {/* Table */}
      <Card className="flex-1 border-[#1f1f1f] bg-[#111111] overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#0a0a0a] hover:bg-[#0a0a0a] border-[#1f1f1f]">
                <TableHead className="text-[10px] text-[#666666] uppercase w-24">Codigo</TableHead>
                <TableHead className="text-[10px] text-[#666666] uppercase">Item</TableHead>
                <TableHead className="text-[10px] text-[#666666] uppercase w-16">Unidad</TableHead>
                <TableHead className="text-[10px] text-[#666666] uppercase w-20 text-right">Cantidad</TableHead>
                <TableHead className="text-[10px] text-[#666666] uppercase w-24 text-right">Precio Unitario</TableHead>
                <TableHead className="text-[10px] text-[#666666] uppercase w-28 text-right">Subtotal</TableHead>
                <TableHead className="text-[10px] text-[#666666] uppercase w-28">Estado</TableHead>
                <TableHead className="text-[10px] text-[#666666] uppercase w-20 text-center">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((item) => {
                const est = statusConfig[item.estado];
                return (
                  <TableRow key={item.id} className="border-[#1f1f1f] hover:bg-[#171717]">
                    <TableCell>
                      <span className="font-mono text-[10px] text-[#666666]">{item.codigo}</span>
                    </TableCell>
                    <TableCell className="text-xs text-[#ededed] font-medium">{item.item}</TableCell>
                    <TableCell className="text-[10px] text-[#a1a1a1]">{item.unidad}</TableCell>
                    <TableCell className="text-xs text-[#ededed] text-right font-mono">
                      {item.cantidad.toLocaleString('es-CL')}
                    </TableCell>
                    <TableCell className="text-xs text-[#ededed] text-right font-mono">
                      {formatCLP(item.precioUnitario)}
                    </TableCell>
                    <TableCell className="text-xs text-[#ededed] text-right font-mono font-medium">
                      {formatCLP(item.subtotal)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-[9px] ${est.bg} ${est.text} ${est.border}`}
                      >
                        {item.estado === 'En Revision' ? 'En Revision' : item.estado}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        <button
                          className="p-1.5 rounded-md hover:bg-[#171717] text-[#a1a1a1] hover:text-[#ededed] transition-colors"
                          title="Ver detalle"
                        >
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                        <button
                          className="p-1.5 rounded-md hover:bg-[#171717] text-[#a1a1a1] hover:text-[#ededed] transition-colors"
                          title="Editar"
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredItems.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Search className="w-8 h-8 text-[#333333] mb-2" strokeWidth={1.5} />
                      <p className="text-xs text-[#666666]">No se encontraron items</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
