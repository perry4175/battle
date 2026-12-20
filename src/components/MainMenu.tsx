import { Play, Settings } from 'lucide-react';

interface MainMenuProps {
  onPlay: () => void;
  onOpenSettings: () => void;
}

export function MainMenu({ onPlay, onOpenSettings }: MainMenuProps) {
  return (
    <div className="relative h-screen w-screen overflow-hidden flex items-center justify-center bg-[#08090b] text-[#f1ece1] select-none">
      {/* Subtle documentary painted topography backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(140,108,54,0.22)_0%,rgba(18,21,26,0.88)_55%,rgba(6,7,9,0.99)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20 bg-[radial-gradient(#c8a65e_0.8px,transparent_0.8px)] [background-size:28px_28px]"
      />

      <div className="relative z-10 max-w-lg w-full px-6 py-12 flex flex-col items-center text-center">
        <p className="text-xs sm:text-sm tracking-[0.26em] uppercase text-[#dfc07b] font-[var(--font-display)]">
          Historical Battle Mapping Studio
        </p>
        <h1 className="mt-3 font-[var(--font-display)] text-5xl sm:text-6xl font-semibold tracking-[0.14em] text-[#f6f1e6] drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)]">
          Battle Atlas
        </h1>
        <div
          aria-hidden="true"
          className="mt-5 w-36 h-[1px] bg-gradient-to-r from-transparent via-[#c8a65e] to-transparent"
        />
        <p className="mt-5 text-sm sm:text-base text-[#cfc6b4] leading-relaxed max-w-md text-balance">
          Stage brigades, flags, curved maneuver arrows, historical commander portraits, and animated battle chronicles.
        </p>

        <div className="mt-10 w-64 flex flex-col gap-3">
          <button
            type="button"
            onClick={onPlay}
            className="w-full py-3 px-6 rounded bg-[#c8a65e] hover:bg-[#dfc07b] text-[#0b0c0e] font-[var(--font-display)] text-sm font-semibold tracking-[0.12em] uppercase transition-colors flex items-center justify-center gap-2.5 cursor-pointer shadow-lg"
          >
            <Play className="w-4 h-4 fill-current" />
            Play
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full py-2.5 px-6 rounded bg-[#14171d]/90 hover:bg-[#1b1f27] border border-[#c8a65e]/30 hover:border-[#c8a65e]/60 text-[#eae3d4] font-[var(--font-display)] text-xs font-semibold tracking-[0.14em] uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#c8a65e]" />
            Settings
          </button>
        </div>

        <p className="mt-10 text-xs text-[#8a8272]">
          Space to Pause · R for Continuous Fire · Right-Click to Move or Attack · Esc for Menu
        </p>
      </div>
    </div>
  );
}
