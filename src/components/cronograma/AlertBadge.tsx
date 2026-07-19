import type { EstadoItem } from '@/types/cronograma';

interface AlertBadgeProps {
  fechaLimite: string;
  estado: EstadoItem;
}

export default function AlertBadge({ fechaLimite, estado }: AlertBadgeProps) {
  if (estado === 'completado' || estado === 'aprobado') {
    return (
      <span className="text-[11px] font-medium" style={{ color: '#4ade80' }}>
        LISTO
      </span>
    );
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const limit = new Date(fechaLimite + 'T00:00:00');
  const diffMs = limit.getTime() - today.getTime();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (days > 7) {
    return (
      <span className="text-[11px]" style={{ color: '#748188' }}>
        {days} días restantes
      </span>
    );
  }

  if (days >= 3 && days <= 7) {
    return (
      <span className="text-[11px] font-medium" style={{ color: '#facc15' }}>
        {days} días
      </span>
    );
  }

  if (days >= 1 && days <= 2) {
    return (
      <span className="text-[11px] font-bold" style={{ color: '#f87171' }}>
        {days} días
      </span>
    );
  }

  if (days === 0) {
    return (
      <span className="text-[11px] font-bold uppercase" style={{ color: '#f87171' }}>
        VENCE HOY
      </span>
    );
  }

  // days < 0
  return (
    <span
      className="text-[11px] font-bold uppercase px-1.5 py-0.5 rounded animate-pulse"
      style={{ background: 'rgba(248,113,113,0.15)', color: '#f87171' }}
    >
      ATRASADO {Math.abs(days)} DÍAS
    </span>
  );
}
