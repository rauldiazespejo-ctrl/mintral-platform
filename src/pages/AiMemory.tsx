import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import {
  Database, Brain, FolderKanban, FileText, RefreshCw,
  Trash2, Eye, Search, BarChart3
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────

interface ProjectMemory {
  id: number;
  proyecto: string;
  documentos: number;
  fechaEntrenamiento: string;
  precision: number;
  tokens: number;
  estado: 'Activo' | 'Entrenando' | 'Inactivo';
}

// ── Mock Data ──────────────────────────────────────────────

const mockMemories: ProjectMemory[] = [
  { id: 1, proyecto: 'Chuquicamata Fase IV', documentos: 245, fechaEntrenamiento: '2025-06-28', precision: 94.2, tokens: 1250000, estado: 'Activo' },
  { id: 2, proyecto: 'Escondida Nueva Mina', documentos: 312, fechaEntrenamiento: '2025-06-25', precision: 91.8, tokens: 1580000, estado: 'Activo' },
  { id: 3, proyecto: 'Los Pelambres Expansion', documentos: 178, fechaEntrenamiento: '2025-06-20', precision: 96.5, tokens: 890000, estado: 'Entrenando' },
  { id: 4, proyecto: 'El Teniente Subterraneo', documentos: 89, fechaEntrenamiento: '2025-05-15', precision: 87.3, tokens: 445000, estado: 'Inactivo' },
  { id: 5, proyecto: 'Andacollo Gold Project', documentos: 156, fechaEntrenamiento: '2025-06-30', precision: 92.1, tokens: 780000, estado: 'Activo' },
];

const estadoConfig: Record<string, { bg: string; text: string; border: string }> = {
  'Activo': { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30' },
  'Entrenando': { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  'Inactivo': { bg: 'bg-[#333]/50', text: 'text-[#888]', border: 'border-[#444]' },
};

// ── Component ──────────────────────────────────────────────

export default function AiMemory() {
  const [memories, setMemories] = useState<ProjectMemory[]>(mockMemories);
  const [searchText, setSearchText] = useState('');

  const filteredMemories = memories.filter((m) => {
    if (!searchText.trim()) return true;
    const q = searchText.toLowerCase();
    return m.proyecto.toLowerCase().includes(q);
  });

  const totalMemorias = memories.length;
  const totalDocumentos = memories.reduce((s, m) => s + m.documentos, 0);
  const totalTokens = memories.reduce((s, m) => s + m.tokens, 0);
  const avgPrecision = memories.filter((m) => m.estado !== 'Inactivo').length
    ? Math.round(memories.filter((m) => m.estado !== 'Inactivo').reduce((s, m) => s + m.precision, 0) / memories.filter((m) => m.estado !== 'Inactivo').length * 10) / 10
    : 0;

  const handleDelete = (id: number) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  };

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#ededed]">Memoria IA por Proyecto</h1>
          <p className="text-xs text-[#666666] mt-0.5">
            Gestiona los modelos de memoria entrenados para cada proyecto
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="text-xs border-[#1f1f1f] bg-[#111111] text-[#a1a1a1] hover:text-[#ededed] hover:bg-[#171717]"
          >
            <Brain className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
            Entrenar Todos
          </Button>
          <Button
            size="sm"
            className="text-xs bg-[#d4a373] hover:bg-[#c49365] text-white"
          >
            <Database className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
            Nuevo Modelo
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-[#d4a373]/15 flex items-center justify-center">
              <Database className="w-4 h-4 text-[#d4a373]" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Memorias Almacenadas</p>
          <p className="text-xl font-semibold text-[#ededed] mt-1">{totalMemorias}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center">
              <FolderKanban className="w-4 h-4 text-blue-400" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Proyectos</p>
          <p className="text-xl font-semibold text-[#ededed] mt-1">{memories.filter((m) => m.estado === 'Activo').length}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-emerald-400" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Tokens Usados</p>
          <p className="text-sm font-semibold text-[#ededed] font-mono mt-1">
            {(totalTokens / 1000000).toFixed(1)}M
          </p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-purple-500/15 flex items-center justify-center">
              <Brain className="w-4 h-4 text-purple-400" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Precision Promedio</p>
          <p className="text-xl font-semibold text-emerald-400 mt-1">{avgPrecision}%</p>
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
            placeholder="Buscar proyecto..."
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
                <TableHead className="text-[10px] text-[#666666] uppercase">Proyecto</TableHead>
                <TableHead className="text-[10px] text-[#666666] uppercase w-24 text-center">Documentos</TableHead>
                <TableHead className="text-[10px] text-[#666666] uppercase w-28">Ultimo Entrenamiento</TableHead>
                <TableHead className="text-[10px] text-[#666666] uppercase w-24 text-center">Precision</TableHead>
                <TableHead className="text-[10px] text-[#666666] uppercase w-24 text-center">Tokens</TableHead>
                <TableHead className="text-[10px] text-[#666666] uppercase w-24">Estado</TableHead>
                <TableHead className="text-[10px] text-[#666666] uppercase w-28 text-center">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMemories.map((memory) => {
                const est = estadoConfig[memory.estado];
                return (
                  <TableRow key={memory.id} className="border-[#1f1f1f] hover:bg-[#171717]">
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <FolderKanban className="w-4 h-4 text-[#d4a373] shrink-0" strokeWidth={1.5} />
                        <span className="text-xs text-[#ededed] font-medium">{memory.proyecto}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <FileText className="w-3 h-3 text-[#666666]" strokeWidth={1.5} />
                        <span className="text-xs text-[#ededed] font-mono">{memory.documentos}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-[#a1a1a1]">
                      {memory.fechaEntrenamiento.split('-').reverse().join('/')}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <div className="w-12 h-1.5 bg-[#1f1f1f] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${memory.precision}%`,
                              background:
                                memory.precision >= 90
                                  ? '#4ade80'
                                  : memory.precision >= 85
                                  ? '#d4a373'
                                  : '#f87171',
                            }}
                          />
                        </div>
                        <span className="text-[10px] text-[#a1a1a1] font-mono">{memory.precision}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="text-[10px] text-[#a1a1a1] font-mono">
                        {(memory.tokens / 1000).toFixed(0)}K
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-[9px] ${est.bg} ${est.text} ${est.border}`}
                      >
                        {memory.estado}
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
                          title="Reentrenar"
                        >
                          <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                        <button
                          onClick={() => handleDelete(memory.id)}
                          className="p-1.5 rounded-md hover:bg-red-400/10 text-[#a1a1a1] hover:text-red-400 transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredMemories.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Search className="w-8 h-8 text-[#333333] mb-2" strokeWidth={1.5} />
                      <p className="text-xs text-[#666666]">No se encontraron memorias</p>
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
