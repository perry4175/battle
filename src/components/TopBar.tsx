import { Circle } from 'lucide-react';
import type { AppMode } from '../types/battle';

interface TopBarProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  onOpenRecord: () => void;
  onOpenExport: () => void;
}

const NAV_ITEMS: Array<{ id: AppMode; label: string }> = [
  { id: 'simulate', label: 'Simulate' },
  { id: 'chronicle', label: 'Chronicle' },
  { id: 'oob', label: 'Order of Battle' },
];

export function TopBar({ mode, onModeChange, onOpenRecord, onOpenExport }: TopBarProps) {
  return (
    <header className="h-12 shrink-0 bg-[#0c0d10] border-b border-[#c8a65e]/20 px-6 flex items-center justify-between gap-8 z-30">
      {/* Zone 1: Single text element wordmark */}
      <span className="font-[var(--font-display)] text-base font-semibold tracking-[0.14em] text-[#f1ece1] whitespace-nowrap shrink-0 select-none">
        Battle Atlas
      </span>

      {/* Zone 2: Four concise single-line navigation links */}
      <nav aria-label="Primary workspace views" className="flex items-center gap-7">
        {NAV_ITEMS.map((item) => {
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onModeChange(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative py-3 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'text-[#f4efe3] font-semibold'
                  : 'text-[#a69e8d] hover:text-[#e6dfd0]'
              }`}
            >
              {item.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#c8a65e]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Record & Export */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenRecord}
          title="Record Battle Video (T)"
          className="px-3.5 py-1.5 text-xs font-semibold tracking-[0.04em] bg-[#8c1d22]/85 hover:bg-[#b5282f] text-[#f9ecec] border border-[#e89894]/25 rounded flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Circle className="w-2.5 h-2.5 fill-current text-[#ff8787]" />
          Record
        </button>
        <button
          type="button"
          onClick={onOpenExport}
          className="px-4 py-1.5 text-xs font-semibold tracking-[0.04em] bg-[#c8a65e] text-[#0c0d10] rounded hover:bg-[#dfc07b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Export
        </button>
      </div>
    </header>
  );
}
