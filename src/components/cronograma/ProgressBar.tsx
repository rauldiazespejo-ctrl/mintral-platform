import { cn } from '@/lib/utils';

interface ProgressBarProps {
  value: number;
  height?: string;
  className?: string;
}

export default function ProgressBar({ value, height = 'h-1.5', className }: ProgressBarProps) {
  const getFillColor = () => {
    if (value >= 100) return 'bg-[#4ade80]';
    if (value === 0) return 'bg-[#333333]';
    return 'bg-[#d4a373]';
  };

  return (
    <div className={cn('w-full bg-[#1f1f1f] rounded-full overflow-hidden', height, className)}>
      <div
        className={cn('rounded-full transition-all duration-300 h-full', getFillColor())}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
