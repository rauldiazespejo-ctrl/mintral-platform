import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  BarChart3, FileText, Calendar, TrendingUp, PieChart,
  Download, Clock, Plus
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────

interface ReportType {
  id: number;
  titulo: string;
  descripcion: string;
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
  ultimoGenerado: string;
  programado: boolean;
}

// ── Mock Data ──────────────────────────────────────────────

const mockReports: ReportType[] = [
  {
    id: 1,
    titulo: 'Presupuesto Comparativo',
    descripcion: 'Compara presupuestos estimados vs reales por proyecto y periodo',
    icon: BarChart3,
    iconColor: 'text-[#d4a373]',
    iconBg: 'bg-[#d4a373]/15',
    ultimoGenerado: '2025-06-28',
    programado: true,
  },
  {
    id: 2,
    titulo: 'Analisis de APUs',
    descripcion: 'Desglose detallado de Analisis de Precios Unitarios por categoria',
    icon: FileText,
    iconColor: 'text-blue-400',
    iconBg: 'bg-blue-500/15',
    ultimoGenerado: '2025-06-25',
    programado: true,
  },
  {
    id: 3,
    titulo: 'Cronograma vs Real',
    descripcion: 'Avance del cronograma comparado con la ejecucion real del proyecto',
    icon: Calendar,
    iconColor: 'text-emerald-400',
    iconBg: 'bg-emerald-500/15',
    ultimoGenerado: '2025-06-30',
    programado: false,
  },
  {
    id: 4,
    titulo: 'Costos por Proyecto',
    descripcion: 'Resumen de costos directos e indirectos desglosados por proyecto',
    icon: TrendingUp,
    iconColor: 'text-yellow-400',
    iconBg: 'bg-yellow-500/15',
    ultimoGenerado: '2025-06-20',
    programado: true,
  },
  {
    id: 5,
    titulo: 'Rendimiento Equipos',
    descripcion: 'Metricas de rendimiento y utilizacion de equipos pesados',
    icon: PieChart,
    iconColor: 'text-purple-400',
    iconBg: 'bg-purple-500/15',
    ultimoGenerado: '2025-06-15',
    programado: false,
  },
  {
    id: 6,
    titulo: 'Tendencias de Precios',
    descripcion: 'Evolucion historica de precios de materiales y mano de obra',
    icon: TrendingUp,
    iconColor: 'text-pink-400',
    iconBg: 'bg-pink-500/15',
    ultimoGenerado: '2025-06-22',
    programado: true,
  },
];

// ── Component ──────────────────────────────────────────────

export default function Reportes() {
  const [reports] = useState<ReportType[]>(mockReports);

  const generados = reports.filter((r) => r.ultimoGenerado).length;
  const programados = reports.filter((r) => r.programado).length;
  const ultimoGenerado = reports
    .filter((r) => r.ultimoGenerado)
    .sort((a, b) => b.ultimoGenerado.localeCompare(a.ultimoGenerado))[0];

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#ededed]">Reportes</h1>
          <p className="text-xs text-[#666666] mt-0.5">
            Genera y programa reportes de costos, presupuestos y rendimiento
          </p>
        </div>
        <Button
          size="sm"
          className="text-xs bg-[#d4a373] hover:bg-[#c49365] text-white"
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
          Nuevo Reporte
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-[#d4a373]/15 flex items-center justify-center">
              <FileText className="w-4 h-4 text-[#d4a373]" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Reportes Generados</p>
          <p className="text-xl font-semibold text-[#ededed] mt-1">{generados}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center">
              <Calendar className="w-4 h-4 text-blue-400" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Programados</p>
          <p className="text-xl font-semibold text-[#ededed] mt-1">{programados}</p>
        </div>
        <div className="bg-[#111111] rounded-lg border border-[#1f1f1f] p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center">
              <Clock className="w-4 h-4 text-emerald-400" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-[10px] text-[#666666] uppercase tracking-wider">Ultimo Generado</p>
          <p className="text-sm font-semibold text-[#ededed] mt-1">
            {ultimoGenerado ? ultimoGenerado.ultimoGenerado.split('-').reverse().join('/') : '--'}
          </p>
        </div>
      </div>

      {/* Report Type Cards */}
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {reports.map((report) => {
            const Icon = report.icon;
            return (
              <Card
                key={report.id}
                className="border-[#1f1f1f] bg-[#111111] hover:border-[#333] transition-colors"
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3 mb-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${report.iconBg}`}>
                      <Icon className={`w-5 h-5 ${report.iconColor}`} strokeWidth={1.5} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-[#ededed]">{report.titulo}</h3>
                      <p className="text-[10px] text-[#a1a1a1] mt-0.5 leading-relaxed">
                        {report.descripcion}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <Clock className="w-3 h-3 text-[#666666]" strokeWidth={1.5} />
                    <span className="text-[10px] text-[#666666]">
                      Generado: {report.ultimoGenerado.split('-').reverse().join('/')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#1f1f1f]">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={`text-[9px] ${
                          report.programado
                            ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                            : 'text-[#666666] border-[#444] bg-[#333]/50'
                        }`}
                      >
                        {report.programado ? 'Programado' : 'Manual'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-[10px] text-[#a1a1a1] hover:text-[#ededed]"
                      >
                        <Download className="w-3 h-3 mr-1" strokeWidth={1.5} />
                        Descargar
                      </Button>
                      <Button
                        size="sm"
                        className="h-7 text-[10px] bg-[#d4a373] hover:bg-[#c49365] text-white"
                      >
                        <BarChart3 className="w-3 h-3 mr-1" strokeWidth={1.5} />
                        Generar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
