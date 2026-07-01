import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import {
  Upload, FileText, CheckCircle, XCircle, AlertTriangle,
  Sparkles, Loader2, ClipboardCopy, Download
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────

interface ParsedField {
  id: string;
  campo: string;
  valorOriginal: string;
  valorSugerido: string;
  confianza: number; // 0-100
  tipo: 'texto' | 'numero' | 'fecha' | 'moneda' | 'porcentaje' | 'unidad';
  estado: 'validado' | 'revision' | 'conflicto' | 'pendiente';
  notas?: string;
}

// ── Mock AI Parse ──────────────────────────────────────────

const mockParse = (texto: string): ParsedField[] => {
  return [
    {
      id: 'f-1', campo: 'Nombre del Proyecto',
      valorOriginal: texto.slice(0, 30) + '...',
      valorSugerido: 'Proyecto Rajo Norte - Fase II',
      confianza: 92, tipo: 'texto', estado: 'validado',
    },
    {
      id: 'f-2', campo: 'Cliente / Mandante',
      valorOriginal: 'CODELCO División Andina',
      valorSugerido: 'CODELCO - División Andina',
      confianza: 88, tipo: 'texto', estado: 'validado',
    },
    {
      id: 'f-3', campo: 'Monto Total',
      valorOriginal: '$4.250.000.000',
      valorSugerido: '4250000000',
      confianza: 95, tipo: 'moneda', estado: 'validado',
    },
    {
      id: 'f-4', campo: 'Plazo de Ejecución',
      valorOriginal: '180 días corridos',
      valorSugerido: '180',
      confianza: 90, tipo: 'numero', estado: 'validado',
      notas: 'Unidad: días corridos',
    },
    {
      id: 'f-5', campo: 'Garantía de Seriedad',
      valorOriginal: '5% del presupuesto',
      valorSugerido: '212500000',
      confianza: 85, tipo: 'moneda', estado: 'revision',
      notas: 'Calculado como 5% del monto total',
    },
    {
      id: 'f-6', campo: 'Penalidad por Retraso',
      valorOriginal: '0,5 por mil diario',
      valorSugerido: '0.05',
      confianza: 72, tipo: 'porcentaje', estado: 'revision',
      notas: 'Conflicto: pliego dice ‰ pero podría ser %',
    },
    {
      id: 'f-7', campo: 'Fecha de Entrega',
      valorOriginal: '15 de agosto de 2025',
      valorSugerido: '2025-08-15',
      confianza: 94, tipo: 'fecha', estado: 'validado',
    },
    {
      id: 'f-8', campo: 'Unidad de Medida Principal',
      valorOriginal: 'm3 excavados',
      valorSugerido: 'm³',
      confianza: 78, tipo: 'unidad', estado: 'revision',
      notas: 'Verificar si es m³ o m3 según norma',
    },
    {
      id: 'f-9', campo: '% Indirectos',
      valorOriginal: 'quince por ciento',
      valorSugerido: '15',
      confianza: 65, tipo: 'porcentaje', estado: 'conflicto',
      notas: 'Texto detectado como porcentaje - revisar',
    },
    {
      id: 'f-10', campo: 'Altitud de la Faena',
      valorOriginal: 'aproximadamente 2.300 metros',
      valorSugerido: '2300',
      confianza: 80, tipo: 'numero', estado: 'revision',
      notas: 'Aproximado - verificar dato exacto',
    },
  ];
};

const estadoColors: Record<string, { bg: string; text: string; label: string }> = {
  validado: { bg: 'bg-emerald-400/10 border-emerald-400/30', text: 'text-emerald-400', label: 'Validado' },
  revision: { bg: 'bg-yellow-400/10 border-yellow-400/30', text: 'text-yellow-400', label: 'Revisar' },
  conflicto: { bg: 'bg-red-400/10 border-red-400/30', text: 'text-red-400', label: 'Conflicto' },
  pendiente: { bg: 'bg-[#333] border-[#444]', text: 'text-[#888]', label: 'Pendiente' },
};

// ── Component ──────────────────────────────────────────────

export default function AiParse() {
  const { toast } = useToast();
  const [inputText, setInputText] = useState('');
  const [fields, setFields] = useState<ParsedField[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleParse = () => {
    if (!inputText.trim()) return;
    setIsLoading(true);
    setProgress(0);
    setFields([]);

    // Simulate progress
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 90) { clearInterval(interval); return 90; }
        return p + Math.random() * 15;
      });
    }, 300);

    setTimeout(() => {
      clearInterval(interval);
      setProgress(100);
      const parsed = mockParse(inputText);
      setFields(parsed);
      setIsLoading(false);
      toast({
        title: `Análisis completado`,
        description: `${parsed.length} campos identificados`,
      });
    }, 2500);
  };

  const handleAccept = (id: string) => {
    setFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, estado: 'validado', confianza: 100 } : f))
    );
  };

  const handleReject = (id: string) => {
    setFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, estado: 'conflicto', confianza: 0 } : f))
    );
  };

  const handleEdit = (id: string, newValue: string) => {
    setFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, valorSugerido: newValue, estado: 'validado' } : f))
    );
  };

  const exportJson = () => {
    const data = fields.reduce((acc, f) => {
      acc[f.campo] = f.valorSugerido;
      return acc;
    }, {} as Record<string, string>);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'parsed-data.json';
    a.click();
    toast({ title: 'JSON exportado' });
  };

  const stats = {
    total: fields.length,
    validados: fields.filter((f) => f.estado === 'validado').length,
    revision: fields.filter((f) => f.estado === 'revision').length,
    conflictos: fields.filter((f) => f.estado === 'conflicto').length,
    avgConfianza: fields.length ? Math.round(fields.reduce((s, f) => s + f.confianza, 0) / fields.length) : 0,
  };

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#ededed]">Parseo Inteligente de Texto</h1>
          <p className="text-xs text-[#666666] mt-0.5">
            Pega texto de pliegos, correos o documentos y la IA extrae los datos estructurados
          </p>
        </div>
        {fields.length > 0 && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={exportJson}
              className="text-xs border-[#1f1f1f] bg-[#111111] text-[#a1a1a1] hover:text-[#ededed] hover:bg-[#171717]"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
              Exportar JSON
            </Button>
          </div>
        )}
      </div>

      {/* Input Area */}
      <Card className="border-[#1f1f1f] bg-[#111111]">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3">
            <Textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Pega aquí el texto del pliego, correo o documento...&#10;Ej: El proyecto Rajo Norte Fase II tiene un presupuesto de $4.250.000.000 con plazo de 180 días corridos..."
              rows={5}
              className="resize-none bg-[#0a0a0a] border-[#1f1f1f] text-[#ededed] text-xs placeholder:text-[#666666] focus:border-[#d4a373]"
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[10px] text-[#666666]">
                <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
                {inputText.length.toLocaleString('es-CL')} caracteres
              </div>
              <Button
                onClick={handleParse}
                disabled={!inputText.trim() || isLoading}
                size="sm"
                className="text-xs bg-[#d4a373] hover:bg-[#c49365] text-white"
              >
                {isLoading ? (
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" strokeWidth={1.5} />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
                )}
                {isLoading ? 'Analizando...' : 'Analizar con IA'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Progress */}
      {isLoading && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[10px] text-[#666666]">
            <span>Procesando texto...</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-1.5" />
        </div>
      )}

      {/* Results */}
      {fields.length > 0 && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
              <p className="text-[10px] text-[#666666] uppercase tracking-wider">Campos</p>
              <p className="text-xl font-semibold text-[#ededed] mt-1">{stats.total}</p>
            </div>
            <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3" style={{ borderLeft: '2px solid #4ade80' }}>
              <p className="text-[10px] text-[#666666] uppercase tracking-wider">Validados</p>
              <p className="text-xl font-semibold text-emerald-400 mt-1">{stats.validados}</p>
            </div>
            <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3" style={{ borderLeft: '2px solid #fbbf24' }}>
              <p className="text-[10px] text-[#666666] uppercase tracking-wider">Revisar</p>
              <p className="text-xl font-semibold text-yellow-400 mt-1">{stats.revision}</p>
            </div>
            <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3" style={{ borderLeft: '2px solid #d4a373' }}>
              <p className="text-[10px] text-[#666666] uppercase tracking-wider">Confianza</p>
              <p className="text-xl font-semibold text-[#d4a373] mt-1">{stats.avgConfianza}%</p>
            </div>
          </div>

          {/* Table */}
          <Card className="flex-1 border-[#1f1f1f] bg-[#111111] overflow-hidden">
            <CardContent className="p-0">
              <ScrollArea className="max-h-[500px]">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-[#0a0a0a] hover:bg-[#0a0a0a] border-[#1f1f1f]">
                      <TableHead className="text-[10px] text-[#666666] uppercase w-36">Campo</TableHead>
                      <TableHead className="text-[10px] text-[#666666] uppercase">Original</TableHead>
                      <TableHead className="text-[10px] text-[#666666] uppercase">Sugerido</TableHead>
                      <TableHead className="text-[10px] text-[#666666] uppercase w-20 text-center">Confianza</TableHead>
                      <TableHead className="text-[10px] text-[#666666] uppercase w-20">Estado</TableHead>
                      <TableHead className="text-[10px] text-[#666666] uppercase w-24 text-center">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fields.map((field) => {
                      const est = estadoColors[field.estado];
                      return (
                        <TableRow key={field.id} className="border-[#1f1f1f] hover:bg-[#171717]">
                          <TableCell className="text-xs text-[#ededed] font-medium">{field.campo}</TableCell>
                          <TableCell className="text-[10px] text-[#a1a1a1] max-w-[200px] truncate">
                            {field.valorOriginal}
                          </TableCell>
                          <TableCell>
                            <input
                              type="text"
                              value={field.valorSugerido}
                              onChange={(e) => handleEdit(field.id, e.target.value)}
                              className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded px-2 py-1 text-xs text-[#ededed] font-mono focus:border-[#d4a373] focus:outline-none"
                            />
                            {field.notas && (
                              <p className="text-[9px] text-[#666666] mt-1 italic">{field.notas}</p>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <div className="w-10 h-1.5 bg-[#1f1f1f] rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${field.confianza}%`,
                                    background:
                                      field.confianza >= 90 ? '#4ade80' : field.confianza >= 70 ? '#d4a373' : '#f87171',
                                  }}
                                />
                              </div>
                              <span className="text-[10px] text-[#a1a1a1] font-mono">{field.confianza}%</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={`text-[9px] ${est.bg} ${est.text} border-current`}>
                              {est.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => handleAccept(field.id)}
                                className="p-1 rounded hover:bg-emerald-400/10 text-[#666666] hover:text-emerald-400 transition-colors"
                                title="Aceptar"
                              >
                                <CheckCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
                              </button>
                              <button
                                onClick={() => handleReject(field.id)}
                                className="p-1 rounded hover:bg-red-400/10 text-[#666666] hover:text-red-400 transition-colors"
                                title="Rechazar"
                              >
                                <XCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
                              </button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
