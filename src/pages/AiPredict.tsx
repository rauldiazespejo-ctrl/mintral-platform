import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  TrendingUp, Brain, Target, DollarSign, ArrowUpRight,
  ArrowDownRight, Minus, BarChart3, Sparkles, Loader2
} from 'lucide-react';

// ── Helpers ──────────────────────────────────────────────

const formatCLP = (n: number) => '$' + n.toLocaleString('es-CL');

// ── Types ──────────────────────────────────────────────────

interface Scenario {
  nombre: string;
  icon: React.ElementType;
  iconColor: string;
  borderColor: string;
  costoEstimado: number;
  variacion: number;
  confianza: number;
  descripcion: string;
}

// ── Mock Data ──────────────────────────────────────────────

const mockProjects = [
  { id: '1', nombre: 'Chuquicamata Fase IV', costoActual: 4250000000 },
  { id: '2', nombre: 'Escondida Nueva Mina', costoActual: 12300000000 },
  { id: '3', nombre: 'Los Pelambres Expansion', costoActual: 9200000000 },
  { id: '4', nombre: 'El Teniente Subterraneo', costoActual: 5670000000 },
];

const trendData = [
  { mes: 'Ene', valor: 72 },
  { mes: 'Feb', valor: 68 },
  { mes: 'Mar', valor: 75 },
  { mes: 'Abr', valor: 71 },
  { mes: 'May', valor: 78 },
  { mes: 'Jun', valor: 82 },
  { mes: 'Jul', valor: 85 },
  { mes: 'Ago', valor: 88 },
  { mes: 'Sep', valor: 91 },
  { mes: 'Oct', valor: 89 },
  { mes: 'Nov', valor: 93 },
  { mes: 'Dic', valor: 96 },
];

// ── Component ──────────────────────────────────────────────

export default function AiPredict() {
  const [selectedProject, setSelectedProject] = useState('1');
  const [isPredicting, setIsPredicting] = useState(false);
  const [hasPrediction, setHasPrediction] = useState(true);

  const project = mockProjects.find((p) => p.id === selectedProject) || mockProjects[0];
  const costoPredicted = Math.round(project.costoActual * 1.082);
  const variacionPercent = 8.2;

  const scenarios: Scenario[] = [
    {
      nombre: 'Optimista',
      icon: ArrowDownRight,
      iconColor: 'text-emerald-400',
      borderColor: 'border-emerald-500/30',
      costoEstimado: Math.round(project.costoActual * 1.03),
      variacion: 3.0,
      confianza: 25,
      descripcion: 'Mejores condiciones de mercado, precios estables, sin contratiempos',
    },
    {
      nombre: 'Base',
      icon: Minus,
      iconColor: 'text-[#d4a373]',
      borderColor: 'border-[#d4a373]/30',
      costoEstimado: costoPredicted,
      variacion: variacionPercent,
      confianza: 60,
      descripcion: 'Escenario mas probable basado en historial y tendencias actuales',
    },
    {
      nombre: 'Pesimista',
      icon: ArrowUpRight,
      iconColor: 'text-red-400',
      borderColor: 'border-red-500/30',
      costoEstimado: Math.round(project.costoActual * 1.18),
      variacion: 18.0,
      confianza: 15,
      descripcion: 'Escalada de precios, retrasos, condiciones adversas en faena',
    },
  ];

  const handlePredict = () => {
    setIsPredicting(true);
    setTimeout(() => {
      setIsPredicting(false);
      setHasPrediction(true);
    }, 2500);
  };

  const maxTrend = Math.max(...trendData.map((d) => d.valor));

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#ededed]">Prediccion de Costos con IA</h1>
          <p className="text-xs text-[#666666] mt-0.5">
            Analiza escenarios de costos proyectados con inteligencia artificial
          </p>
        </div>
        <Button
          onClick={handlePredict}
          disabled={isPredicting}
          size="sm"
          className="text-xs bg-[#d4a373] hover:bg-[#c49365] text-white"
        >
          {isPredicting ? (
            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" strokeWidth={1.5} />
          ) : (
            <Sparkles className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
          )}
          {isPredicting ? 'Analizando...' : 'Generar Prediccion'}
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-[#d4a373]/15 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-[#d4a373]" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Predicciones</p>
          <p className="text-xl font-semibold text-[#ededed] mt-1">148</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center">
              <Target className="w-4 h-4 text-emerald-400" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Precision Promedio</p>
          <p className="text-xl font-semibold text-emerald-400 mt-1">91.3%</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center">
              <Brain className="w-4 h-4 text-blue-400" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Proyectos Analizados</p>
          <p className="text-xl font-semibold text-[#ededed] mt-1">12</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-purple-500/15 flex items-center justify-center">
              <DollarSign className="w-4 h-4 text-purple-400" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Ahorro Estimado</p>
          <p className="text-sm font-semibold text-purple-400 font-mono mt-1">$340M</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 flex-1 min-h-0">
        {/* Prediction Panel */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          {/* Project Selector */}
          <Card className="border-[#1f1f1f] bg-[#111111]">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <BarChart3 className="w-4 h-4 text-[#d4a373]" strokeWidth={1.5} />
                <h2 className="text-sm font-semibold text-[#ededed]">Seleccionar Proyecto</h2>
              </div>
              <Select value={selectedProject} onValueChange={setSelectedProject}>
                <SelectTrigger className="bg-[#0a0a0a] border-[#1f1f1f] text-xs text-[#ededed] focus:border-[#d4a373]">
                  <SelectValue placeholder="Seleccionar proyecto" />
                </SelectTrigger>
                <SelectContent className="bg-[#111111] border-[#1f1f1f]">
                  {mockProjects.map((p) => (
                    <SelectItem key={p.id} value={p.id} className="text-xs text-[#ededed] focus:bg-[#171717] focus:text-[#ededed]">
                      {p.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Cost Comparison */}
          <Card className="border-[#1f1f1f] bg-[#111111] flex-1">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="w-4 h-4 text-[#d4a373]" strokeWidth={1.5} />
                <h2 className="text-sm font-semibold text-[#ededed]">Prediccion de Costo</h2>
              </div>

              {/* Current Cost */}
              <div className="bg-[#0a0a0a] rounded-lg border border-[#1f1f1f] p-4 mb-4">
                <p className="text-[10px] text-[#666666] uppercase tracking-wider mb-1">Costo Actual Estimado</p>
                <p className="text-lg font-semibold text-[#ededed] font-mono">{formatCLP(project.costoActual)}</p>
              </div>

              {/* AI Predicted Cost */}
              <div className="bg-[#0a0a0a] rounded-lg border border-[#d4a373]/30 p-4 mb-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] text-[#d4a373] uppercase tracking-wider">Costo Predicho por IA</p>
                  <Badge className="text-[9px] bg-[#d4a373]/15 text-[#d4a373]">
                    <Sparkles className="w-3 h-3 mr-1" strokeWidth={1.5} />
                    AI
                  </Badge>
                </div>
                <p className="text-lg font-semibold text-[#d4a373] font-mono">{formatCLP(costoPredicted)}</p>
                <div className="flex items-center gap-1.5 mt-2">
                  <ArrowUpRight className="w-3.5 h-3.5 text-red-400" strokeWidth={1.5} />
                  <span className="text-xs text-red-400 font-medium">+{variacionPercent}% variacion</span>
                </div>
              </div>

              {/* Confidence Bar */}
              <div>
                <div className="flex items-center justify-between text-[10px] mb-1.5">
                  <span className="text-[#666666]">Confianza del modelo</span>
                  <span className="text-[#a1a1a1] font-mono">91.3%</span>
                </div>
                <div className="w-full h-2 bg-[#0a0a0a] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: '91.3%',
                      background: 'linear-gradient(90deg, #d4a373, #4ade80)',
                    }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Side: Scenarios + Trend */}
        <div className="xl:col-span-7 flex flex-col gap-4">
          {/* Scenario Cards */}
          <div>
            <h2 className="text-sm font-semibold text-[#ededed] mb-3">Escenarios de Costo</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {scenarios.map((scenario) => {
                const Icon = scenario.icon;
                return (
                  <Card
                    key={scenario.nombre}
                    className={`border-[#1f1f1f] bg-[#111111] hover:${scenario.borderColor} transition-colors`}
                    style={{ borderTop: `2px solid ${scenario.borderColor === 'border-emerald-500/30' ? '#4ade80' : scenario.borderColor === 'border-[#d4a373]/30' ? '#d4a373' : '#f87171'}` }}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Icon className={`w-4 h-4 ${scenario.iconColor}`} strokeWidth={1.5} />
                          <h3 className="text-xs font-semibold text-[#ededed]">{scenario.nombre}</h3>
                        </div>
                        <Badge
                          variant="outline"
                          className="text-[9px] border-[#444] text-[#a1a1a1] bg-[#0a0a0a]"
                        >
                          {scenario.confianza}% prob.
                        </Badge>
                      </div>
                      <p className="text-lg font-semibold font-mono text-[#ededed] mb-1">
                        {formatCLP(scenario.costoEstimado)}
                      </p>
                      <div className="flex items-center gap-1.5 mb-2">
                        <Icon className={`w-3 h-3 ${scenario.iconColor}`} strokeWidth={2} />
                        <span className={`text-[10px] font-medium ${scenario.iconColor}`}>
                          {scenario.variacion > 0 ? '+' : ''}{scenario.variacion}%
                        </span>
                      </div>
                      <p className="text-[10px] text-[#666666] leading-relaxed">{scenario.descripcion}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Trend Chart */}
          <Card className="border-[#1f1f1f] bg-[#111111] flex-1">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#d4a373]" strokeWidth={1.5} />
                  <h2 className="text-sm font-semibold text-[#ededed]">Tendencia de Precision del Modelo</h2>
                </div>
                <Badge variant="outline" className="text-[9px] border-[#1f1f1f] text-[#666666] bg-[#0a0a0a]">
                  Ultimos 12 meses
                </Badge>
              </div>
              {/* Simple Bar Chart */}
              <div className="flex items-end gap-1.5 h-40">
                {trendData.map((d, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full relative group">
                      <div
                        className="w-full rounded-t-sm transition-colors"
                        style={{
                          height: `${(d.valor / maxTrend) * 100}%`,
                          background:
                            d.valor >= 90
                              ? 'linear-gradient(180deg, #4ade80, #10b981)'
                              : d.valor >= 80
                              ? 'linear-gradient(180deg, #d4a373, #c49365)'
                              : 'linear-gradient(180deg, #f87171, #dc2626)',
                        }}
                      />
                      {/* Tooltip */}
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#0a0a0a] border border-[#1f1f1f] rounded px-1.5 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                        <span className="text-[9px] text-[#ededed] font-mono">{d.valor}%</span>
                      </div>
                    </div>
                    <span className="text-[8px] text-[#666666]">{d.mes}</span>
                  </div>
                ))}
              </div>
              {/* Legend */}
              <div className="flex items-center gap-4 mt-3 pt-3 border-t border-[#1f1f1f]">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                  <span className="text-[9px] text-[#666666]">Alta (&gt;=90%)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-sm bg-[#d4a373]" />
                  <span className="text-[9px] text-[#666666]">Media (80-89%)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-sm bg-red-500" />
                  <span className="text-[9px] text-[#666666]">Baja (&lt;80%)</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
