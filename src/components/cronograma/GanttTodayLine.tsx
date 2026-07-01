interface GanttTodayLineProps {
  startDate: Date;
  dayWidth: number;
}

function daysBetween(d1: Date, d2: Date): number {
  const t1 = new Date(d1).setHours(0, 0, 0, 0);
  const t2 = new Date(d2).setHours(0, 0, 0, 0);
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

export default function GanttTodayLine({ startDate, dayWidth }: GanttTodayLineProps) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const left = daysBetween(startDate, today) * dayWidth;

  return (
    <div
      className="absolute top-0 bottom-0 pointer-events-none z-20"
      style={{ left: `${left}px` }}
    >
      <span
        className="absolute -top-5 -translate-x-1/2 text-[10px] font-medium whitespace-nowrap"
        style={{ color: '#d4a373' }}
      >
        Hoy
      </span>
      <div
        className="h-full"
        style={{
          width: '1px',
          borderLeft: '1px dashed #d4a373',
        }}
      />
    </div>
  );
}
