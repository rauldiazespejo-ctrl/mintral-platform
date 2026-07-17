import { ChevronRight, ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

interface CategoryGroupProps {
  title: string;
  count: number;
  completed: number;
  delayed: number;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export default function CategoryGroup({
  title,
  count,
  completed,
  delayed,
  isOpen,
  onToggle,
  children,
}: CategoryGroupProps) {
  return (
    <div className="mb-1">
      {/* Header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2 py-2 px-3 bg-[#0e0e0e] border-b border-[#1f1f1f] transition-colors hover:bg-[#141414]"
      >
        {isOpen ? (
          <ChevronDown className="w-3.5 h-3.5 text-[#666666] shrink-0" strokeWidth={1.5} />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-[#666666] shrink-0" strokeWidth={1.5} />
        )}
        <span className="text-sm font-medium text-[#ededed]">{title}</span>
        <span className="text-xs text-[#666666] ml-1">
          {completed}/{count} completados
        </span>
        {delayed > 0 && (
          <span
            className="text-[10px] font-bold px-1.5 py-0.5 rounded ml-auto shrink-0"
            style={{ background: 'rgba(248,113,113,0.15)', color: '#f87171' }}
          >
            {delayed} atrasados
          </span>
        )}
      </button>

      {/* Content */}
      <div
        className="overflow-hidden transition-all duration-200"
        style={{
          maxHeight: isOpen ? '2000px' : '0px',
          opacity: isOpen ? 1 : 0,
        }}
      >
        {children}
      </div>
    </div>
  );
}
