import { Home, Play, Settings } from 'lucide-react';

interface EscapeMenuProps {
  open: boolean;
  onContinue: () => void;
  onOpenOptions: () => void;
  onReturnToMainMenu: () => void;
}

export function EscapeMenu({
  open,
  onContinue,
  onOpenOptions,
  onReturnToMainMenu,
}: EscapeMenuProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game menu"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onContinue();
      }}
    >
      <div className="w-full max-w-xs rounded-md bg-[#121419] border border-[#c8a65e]/32 shadow-2xl p-6 flex flex-col items-center text-center">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#c8a65e] font-[var(--font-display)]">
          Paused
        </p>
        <h2 className="mt-1 font-[var(--font-display)] text-xl font-semibold tracking-[0.1em] text-[#f5f0e4]">
          Battle Menu
        </h2>

        <div className="mt-6 w-full flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onContinue}
            className="w-full py-2.5 px-4 rounded bg-[#c8a65e] hover:bg-[#dfc07b] text-[#0c0d10] text-xs font-semibold tracking-[0.08em] uppercase flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Continue
          </button>
          <button
            type="button"
            onClick={onOpenOptions}
            className="w-full py-2.5 px-4 rounded bg-white/[0.06] hover:bg-white/[0.11] text-[#eee8da] text-xs font-medium tracking-[0.06em] uppercase flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Settings className="w-3.5 h-3.5 text-[#c8a65e]" />
            Options
          </button>
          <button
            type="button"
            onClick={onReturnToMainMenu}
            className="w-full py-2.5 px-4 rounded bg-[#8c1d22]/45 hover:bg-[#a62329]/65 text-[#f6d9da] text-xs font-medium tracking-[0.06em] uppercase flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
