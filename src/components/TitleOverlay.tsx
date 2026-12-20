interface TitleOverlayProps {
  onStartMapping: () => void;
  onWatchReplay: () => void;
}

export function TitleOverlay({ onStartMapping, onWatchReplay }: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[radial-gradient(ellipse_at_center,rgba(8,9,11,0.52)_0%,rgba(6,7,9,0.82)_100%)] p-6">
      <div className="max-w-xl w-full text-center flex flex-col items-center px-6 py-10">
        <p className="text-xs sm:text-sm tracking-[0.22em] text-[#dfc07b] font-[var(--font-display)]">
          18 June 1815 · Brabant
        </p>
        <h1 className="mt-3 font-[var(--font-display)] text-4xl sm:text-5xl font-semibold tracking-[0.14em] text-[#f6f1e6] text-balance drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
          Battle Atlas
        </h1>
        <div
          aria-hidden="true"
          className="mt-4 w-28 h-[1px] bg-gradient-to-r from-transparent via-[#c8a65e] to-transparent"
        />
        <p className="mt-4 text-base sm:text-lg text-[#e0d8c7] leading-relaxed max-w-md text-balance drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          Stage, simulate, and animate historical battles. Command the field of Waterloo with units, standards, curved maneuver arrows, portraits, artillery, and musket volleys.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStartMapping}
            className="px-7 py-2.5 rounded bg-[#c8a65e] text-[#0b0c0e] text-sm font-semibold tracking-[0.04em] hover:bg-[#dfc07b] transition-colors cursor-pointer whitespace-nowrap"
          >
            Start Mapping
          </button>
          <button
            type="button"
            onClick={onWatchReplay}
            className="px-6 py-2.5 rounded bg-black/55 border border-[#c8a65e]/55 text-[#f3ede0] text-sm font-medium tracking-[0.03em] hover:bg-black/75 hover:border-[#dfc07b] transition-colors cursor-pointer whitespace-nowrap"
          >
            Watch Waterloo Replay
          </button>
        </div>

        <p className="mt-7 text-xs text-[#b2aa98]/85">
          Scroll to zoom · Drag with Space or right-click to pan · Press H to hide panels
        </p>
      </div>
    </div>
  );
}
