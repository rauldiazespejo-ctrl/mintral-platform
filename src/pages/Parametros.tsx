import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Settings, Sliders, Users, Truck, Wrench, Building2,
  RefreshCw, Search, Plus
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────

interface Parameter {
  id: number;
  nombre: string;
  valor: string;
  unidad: string;
  categoria: string;
  actualizado: string;
  activo: boolean;
}

// ── Mock Data ──────────────────────────────────────────────

const mockParameters: Parameter[] = [
  { id: 1, nombre: 'Sueldo Base Operario Cat. III', valor: '520.000', unidad: 'CLP/mes', categoria: 'Mano de Obra', actualizado: '2025-06-15', activo: true },
  { id: 2, nombre: 'Sueldo Base Operario Cat. IV', valor: '6.800', unidad: 'CLP/hh', categoria: 'Mano de Obra', actualizado: '2025-06-15', activo: true },
  { id: 3, nombre: 'Cemento Portland 42.5N', valor: '115', unidad: 'CLP/kg', categoria: 'Materiales', actualizado: '2025-06-20', activo: true },
  { id: 4, nombre: 'Acero A63-42H', valor: '980', unidad: 'CLP/kg', categoria: 'Materiales', actualizado: '2025-06-18', activo: true },
  { id: 5, nombre: 'Hormigon H-30', valor: '95.000', unidad: 'CLP/m3', categoria: 'Materiales', actualizado: '2025-06-22', activo: true },
  { id: 6, nombre: 'Retroexcavadora 320CL', valor: '78.000', unidad: 'CLP/hm', categoria: 'Equipos', actualizado: '2025-05-10', activo: true },
  { id: 7, nombre: 'Camion Tolva 20m3', valor: '65.000', unidad: 'CLP/hm', categoria: 'Equipos', actualizado: '2025-05-10', activo: false },
  { id: 8, nombre: 'Transporte Planta-Hormigon', valor: '52.000', unidad: 'CLP/GL', categoria: 'Subcontratos', actualizado: '2025-06-01', activo: true },
  { id: 9, nombre: 'Grado de Gastos Generales', valor: '15', unidad: '%', categoria: 'Generales', actualizado: '2025-01-05', activo: true },
  { id: 10, nombre: 'Margen de Utilidad Base', valor: '10', unidad: '%', categoria: 'Generales', actualizado: '2025-01-05', activo: true },
];

const categoryIcons: Record<string, React.ElementType> = {
  'Mano de Obra': Users,
  'Materiales': Building2,
  'Equipos': Wrench,
  'Subcontratos': Truck,
  'Generales': Sliders,
};

const categoryColors: Record<string, string> = {
  'Mano de Obra': 'text-blue-400 bg-blue-500/15',
  'Materiales': 'text-emerald-400 bg-emerald-500/15',
  'Equipos': 'text-yellow-400 bg-yellow-500/15',
  'Subcontratos': 'text-purple-400 bg-purple-500/15',
  'Generales': 'text-[#d4a373] bg-[#d4a373]/15',
};

// ── Component ──────────────────────────────────────────────

export default function Parametros() {
  const [parameters, setParameters] = useState<Parameter[]>(mockParameters);
  const [searchText, setSearchText] = useState('');

  const categories = [...new Set(mockParameters.map((p) => p.categoria))];

  const filteredParameters = parameters.filter((p) => {
    if (!searchText.trim()) return true;
    const q = searchText.toLowerCase();
    return p.nombre.toLowerCase().includes(q) || p.categoria.toLowerCase().includes(q);
  });

  const activeCount = parameters.filter((p) => p.activo).length;

  const toggleActive = (id: number) => {
    setParameters((prev) =>
      prev.map((p) => (p.id === id ? { ...p, activo: !p.activo } : p))
    );
  };

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#ededed]">Parametros de Costo</h1>
          <p className="text-xs text-[#666666] mt-0.5">
            Administra los parametros base de costos para presupuestos y APUs
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="text-xs border-[#1f1f1f] bg-[#111111] text-[#a1a1a1] hover:text-[#ededed] hover:bg-[#171717]"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
            Actualizar Precios
          </Button>
          <Button
            size="sm"
            className="text-xs bg-[#d4a373] hover:bg-[#c49365] text-white"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
            Nuevo Parametro
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-[#d4a373]/15 flex items-center justify-center">
              <Settings className="w-4 h-4 text-[#d4a373]" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Parametros Activos</p>
          <p className="text-xl font-semibold text-[#ededed] mt-1">{activeCount} / {parameters.length}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center">
              <Sliders className="w-4 h-4 text-emerald-400" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Categorias</p>
          <p className="text-xl font-semibold text-[#ededed] mt-1">{categories.length}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center">
              <RefreshCw className="w-4 h-4 text-blue-400" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Ultima Actualizacion</p>
          <p className="text-sm font-semibold text-[#ededed] mt-1">22 Jun 2025</p>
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
            placeholder="Buscar parametro..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#111111] border border-[#1f1f1f] rounded-lg text-xs text-[#ededed] placeholder:text-[#666666] focus:border-[#d4a373] outline-none transition-all"
          />
        </div>
      </div>

      {/* Parameter Cards by Category */}
      <div className="flex-1 overflow-y-auto space-y-6">
        {categories.map((cat) => {
          const Icon = categoryIcons[cat];
          const colorClass = categoryColors[cat];
          const catParams = filteredParameters.filter((p) => p.categoria === cat);
          if (catParams.length === 0) return null;

          return (
            <div key={cat}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${colorClass.split(' ')[1]}`}>
                  <Icon className={`w-3.5 h-3.5 ${colorClass.split(' ')[0]}`} strokeWidth={1.5} />
                </div>
                <h2 className="text-sm font-semibold text-[#ededed]">{cat}</h2>
                <Badge variant="outline" className="text-[9px] border-[#1f1f1f] text-[#666666] bg-[#0a0a0a]">
                  {catParams.length} parametros
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {catParams.map((param) => (
                  <Card key={param.id} className="border-[#1f1f1f] bg-[#111111]">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-[#ededed] truncate">{param.nombre}</p>
                          <p className="text-[10px] text-[#666666] mt-0.5">Actualizado: {param.actualizado}</p>
                        </div>
                        <button
                          onClick={() => toggleActive(param.id)}
                          className={`w-9 h-5 rounded-full transition-colors shrink-0 ml-3 relative ${
                            param.activo ? 'bg-emerald-500' : 'bg-[#333]'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                              param.activo ? 'left-4.5' : 'left-0.5'
                            }`}
                          />
                        </button>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-semibold font-mono text-[#d4a373]">
                          ${param.valor}
                        </span>
                        <span className="text-[10px] text-[#666666]">{param.unidad}</span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-[#1f1f1f] flex items-center justify-between">
                        <Badge
                          variant="outline"
                          className={`text-[9px] border-current ${param.activo ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' : 'text-[#666666] border-[#444] bg-[#333]/50'}`}
                        >
                          {param.activo ? 'Activo' : 'Inactivo'}
                        </Badge>
                        <Button variant="ghost" size="sm" className="h-6 text-[10px] text-[#a1a1a1] hover:text-[#ededed]">
                          <Settings className="w-3 h-3 mr-1" strokeWidth={1.5} />
                          Editar
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
