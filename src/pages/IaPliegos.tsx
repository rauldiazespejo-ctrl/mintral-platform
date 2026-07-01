import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import {
  Send, User, Bot, ClipboardCopy, CheckCircle, AlertTriangle,
  FileText, BookOpen, Sparkles, Loader2, Save, ChevronDown, ChevronRight
} from 'lucide-react';

interface PliegoSection {
  id: string;
  titulo: string;
  estado: 'completo' | 'incompleto' | 'conflicto' | 'propuesto';
  requisitos: RequisitoItem[];
  isOpen: boolean;
}

interface RequisitoItem {
  id: string;
  texto: string;
  tipo: 'obligatorio' | 'deseable' | 'excluyente' | 'penalidad';
  fuente: 'pliego' | 'ia' | 'usuario';
  cumplimiento: 'cumple' | 'no_cumple' | 'parcial' | 'pendiente';
  notas?: string;
}

const INITIAL_SECTIONS: PliegoSection[] = [
  {
    id: 'sec-1',
    titulo: '1. Requisitos de Documentación Técnica',
    estado: 'incompleto',
    isOpen: true,
    requisitos: [
      { id: 'r-1', texto: 'Memoria de cálculo estructural firmada por Ing. Civil', tipo: 'obligatorio', fuente: 'pliego', cumplimiento: 'pendiente' },
      { id: 'r-2', texto: 'Planos de taller detallados (DWG/PDF)', tipo: 'obligatorio', fuente: 'pliego', cumplimiento: 'cumple' },
      { id: 'r-3', texto: 'Especificaciones técnicas de materiales', tipo: 'obligatorio', fuente: 'pliego', cumplimiento: 'pendiente' },
      { id: 'r-4', texto: 'Certificación de soldadura ASME (si aplica)', tipo: 'deseable', fuente: 'ia', cumplimiento: 'pendiente', notas: 'Detectado por IA: Pliego no menciona pero es estándar en minería' },
    ],
  },
  {
    id: 'sec-2',
    titulo: '2. Garantías y Seguros',
    estado: 'completo',
    isOpen: false,
    requisitos: [
      { id: 'r-5', texto: 'Póliza de seguro de responsabilidad civil ($5.000M)', tipo: 'excluyente', fuente: 'pliego', cumplimiento: 'cumple' },
      { id: 'r-6', texto: 'Garantía de seriedad 5% del monto', tipo: 'obligatorio', fuente: 'pliego', cumplimiento: 'cumple' },
      { id: 'r-7', texto: 'Garantía de ejecución contrato 10%', tipo: 'obligatorio', fuente: 'pliego', cumplimiento: 'cumple' },
    ],
  },
  {
    id: 'sec-3',
    titulo: '3. HSE y Medio Ambiente',
    estado: 'conflicto',
    isOpen: false,
    requisitos: [
      { id: 'r-8', texto: 'Plan de gestión HSE aprobado', tipo: 'excluyente', fuente: 'pliego', cumplimiento: 'cumple' },
      { id: 'r-9', texto: 'Programa de monitoreo ambiental', tipo: 'obligatorio', fuente: 'pliego', cumplimiento: 'no_cumple' },
      { id: 'r-10', texto: 'Certificación ISO 14001 vigente', tipo: 'deseable', fuente: 'pliego', cumplimiento: 'parcial' },
      { id: 'r-11', texto: 'Indicadores TRIF mensuales reportados', tipo: 'obligatorio', fuente: 'ia', cumplimiento: 'pendiente', notas: 'Pliego exige reporte anual pero normativa DS 132 exige mensual' },
    ],
  },
  {
    id: 'sec-4',
    titulo: '4. Plazos y Penalidades',
    estado: 'incompleto',
    isOpen: false,
    requisitos: [
      { id: 'r-12', texto: 'Plazo de ejecución: 180 días corridos', tipo: 'excluyente', fuente: 'pliego', cumplimiento: 'pendiente' },
      { id: 'r-13', texto: 'Penalidad por retraso: 0.5‰ diario', tipo: 'penalidad', fuente: 'pliego', cumplimiento: 'pendiente' },
      { id: 'r-14', texto: 'Máximo penalidad acumulada: 10%', tipo: 'penalidad', fuente: 'pliego', cumplimiento: 'pendiente' },
      { id: 'r-15', texto: 'Periodo de prueba: 30 días post entrega', tipo: 'obligatorio', fuente: 'pliego', cumplimiento: 'pendiente' },
    ],
  },
  {
    id: 'sec-5',
    titulo: '5. Calidad y Ensayos',
    estado: 'completo',
    isOpen: false,
    requisitos: [
      { id: 'r-16', texto: 'Plan de control de calidad ISO 9001', tipo: 'obligatorio', fuente: 'pliego', cumplimiento: 'cumple' },
      { id: 'r-17', texto: 'Laboratorio acreditado ISP para ensayos', tipo: 'excluyente', fuente: 'pliego', cumplimiento: 'cumple' },
      { id: 'r-18', texto: 'Protocolos de ensayo destructivo', tipo: 'deseable', fuente: 'pliego', cumplimiento: 'cumple' },
    ],
  },
];

const estadoConfig: Record<string, { label: string; color: string; bg: string }> = {
  completo: { label: 'Completo', color: 'text-emerald-400', bg: 'bg-emerald-400/10 border-emerald-400/30' },
  incompleto: { label: 'Incompleto', color: 'text-yellow-400', bg: 'bg-yellow-400/10 border-yellow-400/30' },
  conflicto: { label: 'Conflicto', color: 'text-red-400', bg: 'bg-red-400/10 border-red-400/30' },
  propuesto: { label: 'Propuesto', color: 'text-blue-400', bg: 'bg-blue-400/10 border-blue-400/30' },
};

const tipoConfig: Record<string, { label: string; color: string }> = {
  obligatorio: { label: 'Obligatorio', color: 'text-yellow-400' },
  deseable: { label: 'Deseable', color: 'text-blue-400' },
  excluyente: { label: 'Excluyente', color: 'text-red-400' },
  penalidad: { label: 'Penalidad', color: 'text-orange-400' },
};

const cumplimientoConfig: Record<string, { label: string; icon: typeof CheckCircle; color: string }> = {
  cumple: { label: 'Cumple', icon: CheckCircle, color: 'text-emerald-400' },
  no_cumple: { label: 'No cumple', icon: AlertTriangle, color: 'text-red-400' },
  parcial: { label: 'Parcial', icon: AlertTriangle, color: 'text-yellow-400' },
  pendiente: { label: 'Pendiente', icon: FileText, color: 'text-[#666666]' },
};

export default function IaPliegos() {
  const { toast } = useToast();
  const [sections, setSections] = useState<PliegoSection[]>(INITIAL_SECTIONS);
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showAiPanel, setShowAiPanel] = useState(true);

  const toggleSection = (id: string) => {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, isOpen: !s.isOpen } : s)));
  };

  const stats = {
    total: sections.reduce((a, s) => a + s.requisitos.length, 0),
    cumplen: sections.reduce((a, s) => a + s.requisitos.filter((r) => r.cumplimiento === 'cumple').length, 0),
    noCumplen: sections.reduce((a, s) => a + s.requisitos.filter((r) => r.cumplimiento === 'no_cumple').length, 0),
    pendientes: sections.reduce((a, s) => a + s.requisitos.filter((r) => r.cumplimiento === 'pendiente').length, 0),
    conflictos: sections.reduce((a, s) => a + s.requisitos.filter((r) => r.cumplimiento === 'parcial').length, 0),
  };

  const progress = Math.round((stats.cumplen / stats.total) * 100);

  const handleAiChat = () => {
    if (!prompt.trim()) return;
    setMessages((prev) => [...prev, { role: 'user', content: prompt }]);
    setPrompt('');
    setIsLoading(true);
    setTimeout(() => {
      setMessages((prev) => [...prev, { role: 'assistant', content: `He analizado la pregunta. Basado en el pliego cargado:\n\n• **Sección 3 (HSE)**: El requisito de monitoreo ambiental es obligatorio según el pliego pero también según DS 132.\n• **Recomendación**: Priorizar la obtención de la certificación ISO 14001 ya que varios competidores la tienen.\n• **Riesgo identificado**: La penalidad de 0.5‰ diario puede acumularse hasta 10% del valor total.` }]);
      setIsLoading(false);
    }, 1500);
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#ededed]">Análisis de Pliegos con IA</h1>
          <p className="text-xs text-[#666666] mt-0.5">Analiza pliegos de licitación, identifica riesgos y genera estrategias de respuesta</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowAiPanel(!showAiPanel)} className="text-xs border-[#1f1f1f] bg-[#111111] text-[#a1a1a1] hover:text-[#ededed] hover:bg-[#171717]">
          <Sparkles className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />{showAiPanel ? 'Ocultar IA' : 'Asistente IA'}
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Requisitos</p>
          <p className="text-xl font-semibold text-[#ededed] mt-1">{stats.total}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3" style={{ borderLeft: '2px solid #4ade80' }}>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Cumplen</p>
          <p className="text-xl font-semibold text-emerald-400 mt-1">{stats.cumplen}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3" style={{ borderLeft: '2px solid #f87171' }}>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">No Cumplen</p>
          <p className="text-xl font-semibold text-red-400 mt-1">{stats.noCumplen}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3" style={{ borderLeft: '2px solid #fbbf24' }}>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Pendientes</p>
          <p className="text-xl font-semibold text-yellow-400 mt-1">{stats.pendientes}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3" style={{ borderLeft: '2px solid #d4a373' }}>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Progreso</p>
          <p className="text-xl font-semibold text-[#d4a373] mt-1">{progress}%</p>
        </div>
      </div>

      <div className="flex flex-1 gap-4 min-h-0">
        <div className="flex-1 flex flex-col gap-3 overflow-y-auto min-w-0">
          {sections.map((section) => {
            const estado = estadoConfig[section.estado];
            const Icon = section.isOpen ? ChevronDown : ChevronRight;
            return (
              <Card key={section.id} className="border-[#1f1f1f] bg-[#111111] shrink-0">
                <CardContent className="p-0">
                  <button onClick={() => toggleSection(section.id)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#171717] transition-colors">
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4 text-[#666666]" strokeWidth={1.5} />
                      <span className="text-sm font-medium text-[#ededed]">{section.titulo}</span>
                      <Badge variant="outline" className={`text-[9px] ${estado.bg} ${estado.color} border-current`}>{estado.label}</Badge>
                      <span className="text-[10px] text-[#666666]">{section.requisitos.filter((r) => r.cumplimiento === 'cumple').length}/{section.requisitos.length}</span>
                    </div>
                  </button>
                  <AnimatePresence>
                    {section.isOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                        <div className="border-t border-[#1f1f1f]">
                          <Table>
                            <TableHeader>
                              <TableRow className="bg-[#0a0a0a] hover:bg-[#0a0a0a] border-[#1f1f1f]">
                                <TableHead className="text-[10px] text-[#666666] uppercase w-20">Tipo</TableHead>
                                <TableHead className="text-[10px] text-[#666666] uppercase">Requisito</TableHead>
                                <TableHead className="text-[10px] text-[#666666] uppercase w-20">Fuente</TableHead>
                                <TableHead className="text-[10px] text-[#666666] uppercase w-24">Estado</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {section.requisitos.map((req) => {
                                const tipo = tipoConfig[req.tipo];
                                const cumpl = cumplimientoConfig[req.cumplimiento];
                                const CumplIcon = cumpl.icon;
                                return (
                                  <TableRow key={req.id} className="border-[#1f1f1f] hover:bg-[#171717]">
                                    <TableCell><span className={`text-[10px] font-medium ${tipo.color}`}>{tipo.label}</span></TableCell>
                                    <TableCell><span className="text-xs text-[#ededed]">{req.texto}</span>{req.notas && <p className="text-[10px] text-[#666666] mt-1 italic">{req.notas}</p>}</TableCell>
                                    <TableCell><Badge variant="outline" className={`text-[9px] ${req.fuente === 'ia' ? 'border-purple-400/30 text-purple-400 bg-purple-400/10' : 'border-[#1f1f1f] text-[#a1a1a1]'}`}>{req.fuente === 'ia' ? 'IA' : 'Pliego'}</Badge></TableCell>
                                    <TableCell><div className={`flex items-center gap-1.5 ${cumpl.color}`}><CumplIcon className="w-3.5 h-3.5" strokeWidth={1.5} /><span className="text-[10px] font-medium">{cumpl.label}</span></div></TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <AnimatePresence>
          {showAiPanel && (
            <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 340, opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="shrink-0 overflow-hidden">
              <Card className="h-full border-[#1f1f1f] bg-[#111111] flex flex-col">
                <CardContent className="p-0 flex flex-col h-full">
                  <div className="p-3 border-b border-[#1f1f1f]">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-[#d4a373]/15 flex items-center justify-center"><Sparkles className="w-4 h-4 text-[#d4a373]" strokeWidth={1.5} /></div>
                      <div><h3 className="text-xs font-semibold text-[#ededed]">Asistente Pliegos</h3><p className="text-[10px] text-[#666666]">IA especializada en licitaciones</p></div>
                    </div>
                  </div>
                  <ScrollArea className="flex-1 p-3">
                    {messages.length === 0 ? (
                      <div className="space-y-2">
                        <p className="text-[10px] text-[#666666] mb-3">Sugerencias:</p>
                        {['¿Cuáles son los requisitos excluyentes?', 'Analiza riesgos del pliego', 'Genera estrategia de respuesta', 'Compara con pliegos anteriores'].map((s) => (
                          <button key={s} onClick={() => setPrompt(s)} className="w-full text-left px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#1f1f1f] text-[11px] text-[#a1a1a1] hover:border-[#d4a373]/40 hover:text-[#ededed] transition-all">{s}</button>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {messages.map((msg, i) => (
                          <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.role === 'assistant' && <div className="w-6 h-6 rounded-md bg-[#d4a373]/15 flex items-center justify-center shrink-0 mt-0.5"><Bot className="w-3.5 h-3.5 text-[#d4a373]" strokeWidth={1.5} /></div>}
                            <div className={`max-w-[85%] px-3 py-2 rounded-lg text-[11px] leading-relaxed whitespace-pre-wrap ${msg.role === 'user' ? 'bg-[#d4a373]/15 text-[#ededed]' : 'bg-[#0a0a0a] border border-[#1f1f1f] text-[#a1a1a1]'}`}>{msg.content}</div>
                            {msg.role === 'user' && <div className="w-6 h-6 rounded-md bg-[#171717] flex items-center justify-center shrink-0 mt-0.5"><User className="w-3.5 h-3.5 text-[#a1a1a1]" strokeWidth={1.5} /></div>}
                          </div>
                        ))}
                        {isLoading && <div className="flex gap-2"><div className="w-6 h-6 rounded-md bg-[#d4a373]/15 flex items-center justify-center shrink-0"><Bot className="w-3.5 h-3.5 text-[#d4a373] animate-pulse" strokeWidth={1.5} /></div><div className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-lg px-3 py-2"><div className="flex items-center gap-2 text-[10px] text-[#666666]"><Loader2 className="w-3 h-3 animate-spin" strokeWidth={1.5} />Analizando...</div></div></div>}
                      </div>
                    )}
                  </ScrollArea>
                  <div className="p-3 border-t border-[#1f1f1f]">
                    <div className="flex gap-2">
                      <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAiChat(); } }} placeholder="Pregunta sobre el pliego..." className="min-h-[36px] max-h-[80px] resize-none bg-[#0a0a0a] border-[#1f1f1f] text-[#ededed] text-xs placeholder:text-[#666666] focus:border-[#d4a373]" />
                      <Button onClick={handleAiChat} disabled={!prompt.trim() || isLoading} size="icon" className="shrink-0 h-auto bg-[#d4a373] hover:bg-[#c49365] text-white"><Send className="w-3.5 h-3.5" strokeWidth={1.5} /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
