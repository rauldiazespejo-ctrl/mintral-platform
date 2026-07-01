import { ESTADO_COLORS } from '@/types/cronograma';
import type { CronogramaItem } from '@/types/cronograma';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface GanttBarProps {
  item: CronogramaItem;
  startDate: Date;
  dayWidth: number;
  onClick: (item: CronogramaItem) => void;
}

function daysBetween(d1: Date, d2: Date): number {
  const t1 = new Date(d1).setHours(0, 0, 0, 0);
  const t2 = new Date(d2).setHours(0, 0, 0, 0);
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

export default function GanttBar({ item, startDate, dayWidth, onClick }: GanttBarProps) {
  const start = new Date(item.fechaInicio + 'T00:00:00');
  const end = new Date(item.fechaLimite + 'T00:00:00');

  const left = daysBetween(startDate, start) * dayWidth;
  const width = Math.max(2, daysBetween(start, end) * dayWidth);
  const progressWidth = (item.progresoPorcentaje / 100) * width;

  const color = ESTADO_COLORS[item.estado];

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className="absolute rounded-md cursor-pointer transition-all duration-200 hover:brightness-125 overflow-hidden group"
            style={{
              left: `${left}px`,
              width: `${width}px`,
              height: '28px',
              background: color,
              top: '6px',
            }}
            onClick={() => onClick(item)}
          >
            {/* Progress fill overlay */}
            <div
              className="absolute top-0 left-0 h-full rounded-md"
              style={{
                width: `${Math.min(100, Math.max(0, item.progresoPorcentaje))}%`,
                background: color,
                opacity: 0.85,
              }}
            />
            {/* Unfilled portion */}
            <div
              className="absolute top-0 h-full"
              style={{
                left: `${Math.min(100, Math.max(0, item.progresoPorcentaje))}%`,
                right: 0,
                background: 'rgba(0,0,0,0.35)',
              }}
            />
            {/* Text label */}
            {width > 80 && (
              <span
                className="absolute inset-0 flex items-center px-2 text-[11px] font-medium truncate select-none"
                style={{ color: '#0a0a0a' }}
              >
                {item.nombre}
              </span>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          className="bg-[#111111] border border-[#1f1f1f] text-[#ededed] text-xs p-2 max-w-[240px]"
        >
          <p className="font-medium">{item.nombre}</p>
          <p className="text-[#666666] mt-0.5">{item.responsable || 'Sin responsable'}</p>
          <p className="text-[#666666]">
            {item.fechaInicio} → {item.fechaLimite}
          </p>
          <p className="mt-1" style={{ color }}>
            {item.progresoPorcentaje}% · {item.estado}
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
