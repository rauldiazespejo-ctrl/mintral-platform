import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import {
  Calculator, Sparkles, Plus, Trash2, Save, Download,
  ArrowRight, Brain, Database, TrendingUp
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────

interface APUItem {
  id: number;
  codigo: string;
  descripcion: string;
  unidad: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  tipo: 'mo' | 'eq' | 'mat' | 'sc';
}

// ── Mock Data ──────────────────────────────────────────────

const mockItems: APUItem[] = [
  { id: 1, codigo: 'MO-01', descripcion: 'Operario especializado', unidad: 'hh', cantidad: 12.5, precioUnitario: 5200, subtotal: 65000, tipo: 'mo' },
  { id: 2, codigo: 'MO-02', descripcion: 'Capataz', unidad: 'hh', cantidad: 4.0, precioUnitario: 7800, subtotal: 31200, tipo: 'mo' },
  { id: 3, codigo: 'EQ-01', descripcion: 'Retroexcavadora 320CL', unidad: 'hm', cantidad: 6.0, precioUnitario: 85000, subtotal: 510000, tipo: 'eq' },
  { id: 4, codigo: 'EQ-02', descripcion: 'Camión tolva 20m3', unidad: 'hm', cantidad: 4.5, precioUnitario: 65000, subtotal: 292500, tipo: 'eq' },
  { id: 5, codigo: 'MAT-01', descripcion: 'Hormigón H-25', unidad: 'm3', cantidad: 25.0, precioUnitario: 95000, subtotal: 2375000, tipo: 'mat' },
  { id: 6, codigo: 'MAT-02', descripcion: 'Acero A63-42H', unidad: 'kg', cantidad: 850.0, precioUnitario: 1200, subtotal: 1020000, tipo: 'mat' },
  { id: 7, codigo: 'SC-01', descripcion: 'Servicio transporte', unidad: 'GL', cantidad: 8.0, precioUnitario: 45000, subtotal: 360000, tipo: 'sc' },
];

const tipoColors: Record<string, string> = {
  mo: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  eq: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  mat: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  sc: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
};

const tipoLabels: Record<string, string> = {
  mo: 'Mano de Obra', eq: 'Equipo', mat: 'Material', sc: 'Subcontrato',
};

// ── Component ──────────────────────────────────────────────

export default function AiApu() {
  const [items, setItems] = useState<APUItem[]>(mockItems);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);

  const subtotalMO = items.filter((i) => i.tipo === 'mo').reduce((s, i) => s + i.subtotal, 0);
  const subtotalEQ = items.filter((i) => i.tipo === 'eq').reduce((s, i) => s + i.subtotal, 0);
  const subtotalMAT = items.filter((i) => i.tipo === 'mat').reduce((s, i) => s + i.subtotal, 0);
  const subtotalSC = items.filter((i) => i.tipo === 'sc').reduce((s, i) => s + i.subtotal, 0);
  const totalDirecto = subtotalMO + subtotalEQ + subtotalMAT + subtotalSC;
  const gg = Math.round(totalDirecto * 0.15);
  const utilidad = Math.round((totalDirecto + gg) * 0.1);
  const totalOfertado = totalDirecto + gg + utilidad;

  const handleAnalyze = () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      setAiSuggestions([
        'El rendimiento de hormigón H-25 está 12% sobre el promedio de mercado. Considerar negociar con proveedor.',
        'Se detecta duplicidad potencial: EQ-01 y EQ-02 pueden consolidarse en un solo ítem de equipos.',
        'El precio unitario de acero A63-42H ($1.200/kg) es competitivo según índice CChC Junio 2025.',
        'Recomendación: Agregar 5% de desperdicio para materiales en altitud >2000 msnm.',
      ]);
      setIsAnalyzing(false);
    }, 2000);
  };

  const removeItem = (id: number) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#ededed]">APU con Inteligencia Artificial</h1>
          <p className="text-xs text-[#666666] mt-0.5">Análisis de Precios Unitarios asistido por IA</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="text-xs border-[#1f1f1f] bg-[#111111] text-[#a1a1a1] hover:text-[#ededed] hover:bg-[#171717]">
            <Download className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />Exportar
          </Button>
          <Button size="sm" className="text-xs bg-[#d4a373] hover:bg-[#c49365] text-white">
            <Save className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />Guardar
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Mano de Obra</p>
          <p className="text-sm font-semibold text-blue-400 font-mono mt-1">${subtotalMO.toLocaleString('es-CL')}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Equipo</p>
          <p className="text-sm font-semibold text-yellow-400 font-mono mt-1">${subtotalEQ.toLocaleString('es-CL')}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Materiales</p>
          <p className="text-sm font-semibold text-emerald-400 font-mono mt-1">${subtotalMAT.toLocaleString('es-CL')}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Subcontratos</p>
          <p className="text-sm font-semibold text-purple-400 font-mono mt-1">${subtotalSC.toLocaleString('es-CL')}</p>
        </div>
      </div>

      <div className="flex flex-1 gap-4 min-h-0">
        {/* Table */}
        <Card className="flex-1 border-[#1f1f1f] bg-[#111111] overflow-hidden">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-[#ededed]">Detalle de Líneas APU</CardTitle>
              <Button variant="outline" size="sm" className="h-7 text-[10px] border-[#1f1f1f] bg-[#0a0a0a] text-[#a1a1a1] hover:text-[#ededed]">
                <Plus className="w-3 h-3 mr-1" strokeWidth={1.5} />Agregar línea
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="max-h-[400px]">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#0a0a0a] hover:bg-[#0a0a0a] border-[#1f1f1f]">
                    <TableHead className="text-[10px] text-[#666666] uppercase">Código</TableHead>
                    <TableHead className="text-[10px] text-[#666666] uppercase">Descripción</TableHead>
                    <TableHead className="text-[10px] text-[#666666] uppercase w-12">Unidad</TableHead>
                    <TableHead className="text-[10px] text-[#666666] uppercase w-16 text-right">Cant.</TableHead>
                    <TableHead className="text-[10px] text-[#666666] uppercase w-20 text-right">P.Unit</TableHead>
                    <TableHead className="text-[10px] text-[#666666] uppercase w-20 text-right">Subtotal</TableHead>
                    <TableHead className="text-[10px] text-[#666666] uppercase w-8"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id} className="border-[#1f1f1f] hover:bg-[#171717]">
                      <TableCell>
                        <Badge variant="outline" className={`text-[9px] ${tipoColors[item.tipo]}`}>
                          {item.codigo}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-[#ededed]">{item.descripcion}</TableCell>
                      <TableCell className="text-[10px] text-[#a1a1a1]">{item.unidad}</TableCell>
                      <TableCell className="text-xs text-[#ededed] text-right font-mono">{item.cantidad.toFixed(2)}</TableCell>
                      <TableCell className="text-xs text-[#ededed] text-right font-mono">${item.precioUnitario.toLocaleString('es-CL')}</TableCell>
                      <TableCell className="text-xs text-[#ededed] text-right font-mono font-medium">${item.subtotal.toLocaleString('es-CL')}</TableCell>
                      <TableCell>
                        <button onClick={() => removeItem(item.id)} className="text-[#666666] hover:text-red-400 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Right Panel */}
        <div className="w-72 shrink-0 flex flex-col gap-3">
          {/* Totals */}
          <Card className="border-[#1f1f1f] bg-[#111111]">
            <CardContent className="p-4 space-y-3">
              <h3 className="text-xs font-semibold text-[#ededed]">Resumen de Costos</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[#a1a1a1]">Total Directo</span>
                  <span className="text-[#ededed] font-mono font-medium">${totalDirecto.toLocaleString('es-CL')}</span>
                </div>
                <Separator className="bg-[#1f1f1f]" />
                <div className="flex justify-between text-xs">
                  <span className="text-[#a1a1a1]">G.G. (15%)</span>
                  <span className="text-[#ededed] font-mono">${gg.toLocaleString('es-CL')}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#a1a1a1]">Utilidad (10%)</span>
                  <span className="text-[#ededed] font-mono">${utilidad.toLocaleString('es-CL')}</span>
                </div>
                <Separator className="bg-[#1f1f1f]" />
                <div className="flex justify-between text-sm font-semibold">
                  <span className="text-[#d4a373]">Total Ofertado</span>
                  <span className="text-[#d4a373] font-mono">${totalOfertado.toLocaleString('es-CL')}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* AI Analysis */}
          <Card className="flex-1 border-[#1f1f1f] bg-[#111111]">
            <CardContent className="p-4 flex flex-col h-full">
              <div className="flex items-center gap-2 mb-3">
                <Brain className="w-4 h-4 text-[#d4a373]" strokeWidth={1.5} />
                <h3 className="text-xs font-semibold text-[#ededed]">Análisis IA</h3>
              </div>
              {aiSuggestions.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center">
                  <Sparkles className="w-8 h-8 text-[#333333] mb-2" strokeWidth={1.5} />
                  <p className="text-[10px] text-[#666666] mb-3">Analiza tu APU con IA para obtener insights</p>
                  <Button onClick={handleAnalyze} disabled={isAnalyzing} size="sm" className="text-[10px] bg-[#d4a373] hover:bg-[#c49365] text-white">
                    {isAnalyzing ? 'Analizando...' : 'Analizar APU'}
                  </Button>
                </div>
              ) : (
                <ScrollArea className="flex-1 -mx-1">
                  <div className="space-y-2 pr-2">
                    {aiSuggestions.map((s, i) => (
                      <div key={i} className="p-2.5 rounded-lg bg-[#0a0a0a] border border-[#1f1f1f]">
                        <div className="flex items-start gap-2">
                          <TrendingUp className="w-3 h-3 text-[#d4a373] shrink-0 mt-0.5" strokeWidth={1.5} />
                          <p className="text-[10px] text-[#a1a1a1] leading-relaxed">{s}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
