import { Pause, Play, Plus, RotateCcw, Trash2, Video } from 'lucide-react';
import { FACTIONS } from '../data/factions';
import type { AppMode, BattleUnit, Keyframe } from '../types/battle';

interface BottomBarProps {
  mode: AppMode;
  cinema: boolean;
  simRunning: boolean;
  simSpeed: number;
  units: BattleUnit[];
  onToggleSim: () => void;
  onResetSim: () => void;
  onSpeedChange: (speed: number) => void;
  keyframes: Keyframe[];
  timelinePos: number;
  activeKeyframeIndex: number;
  chroniclePlaying: boolean;
  directorCam: boolean;
  onToggleDirectorCam: () => void;
  onToggleChronicle: () => void;
  onSeekTimeline: (pos: number) => void;
  onAddKeyframe: () => void;
  onUpdateKeyframeCaption: (index: number, caption: string) => void;
  onDeleteKeyframe: (index: number) => void;
  onResetChronicle: () => void;
}

export function BottomBar({
  mode,
  cinema,
  simRunning,
  simSpeed,
  units,
  onToggleSim,
  onResetSim,
  onSpeedChange,
  keyframes,
  timelinePos,
  activeKeyframeIndex,
  chroniclePlaying,
  directorCam,
  onToggleDirectorCam,
  onToggleChronicle,
  onSeekTimeline,
  onAddKeyframe,
  onUpdateKeyframeCaption,
  onDeleteKeyframe,
  onResetChronicle,
}: BottomBarProps) {
  const activeKf = keyframes[activeKeyframeIndex];

  if (mode === 'chronicle') {
    return (
      <>
        {activeKf && (
          <div
            className={`pointer-events-none fixed left-1/2 -translate-x-1/2 max-w-2xl w-[90%] text-center px-7 py-3.5 rounded-sm z-20 transition-all duration-200 border-t border-b border-[#c8a65e]/22 bg-gradient-to-b from-[#090b0f]/75 via-[#090b0f]/88 to-[#090b0f]/94 backdrop-blur-sm shadow-[0_12px_36px_rgba(0,0,0,0.68)] ${
              cinema ? 'bottom-8' : 'bottom-28'
            }`}
          >
            <div className="font-[var(--font-display)] text-sm font-semibold tracking-[0.14em] uppercase text-[#e4c67e] mb-1">
              {activeKf.timeLabel} · {activeKf.title}
            </div>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#f4efe4] [text-wrap:balance] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
              {activeKf.caption}
            </p>
          </div>
        )}

        {!cinema && (
          <div className="shrink-0 bg-[#0e1014]/96 border-t border-[#c8a65e]/20 px-5 py-2.5 z-20 backdrop-blur-sm">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onToggleChronicle}
                  disabled={keyframes.length < 2}
                  aria-label={chroniclePlaying ? 'Pause Replay' : 'Play Replay'}
                  className="px-3.5 py-1.5 rounded bg-[#c8a65e] text-[#0c0d10] text-xs font-semibold hover:bg-[#dfc07b] disabled:opacity-40 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {chroniclePlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      Play
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onResetChronicle}
                  title="Restart Replay"
                  aria-label="Restart Replay"
                  className="w-8 h-8 rounded bg-white/[0.05] hover:bg-white/[0.1] text-[#d6cfc0] flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                {keyframes.length > 0 ? (
                  <>
                    <div className="flex items-center justify-between gap-2 overflow-x-auto atlas-scroll">
                      {keyframes.map((kf, idx) => {
                        const active = idx === activeKeyframeIndex;
                        return (
                          <button
                            key={kf.id}
                            type="button"
                            onClick={() => onSeekTimeline(idx)}
                            className={`text-left px-1.5 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              active
                                ? 'text-[#dfc07b] font-semibold'
                                : 'text-[#968e7d] hover:text-[#eae3d4]'
                            }`}
                          >
                            <span className="font-[var(--font-mono)] text-[11px] tabular-nums">
                              {kf.timeLabel}
                            </span>
                            <span className="hidden lg:inline text-[11px] ml-1.5">
                              {kf.title}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0.01, keyframes.length - 1)}
                      step={0.01}
                      value={timelinePos}
                      onChange={(e) => onSeekTimeline(Number(e.target.value))}
                      aria-label="Battle timeline position"
                      className="atlas-slider"
                    />
                  </>
                ) : (
                  <div className="text-xs text-[#9c9482]">
                    No keyframes yet. Click Add Keyframe to record the current map state.
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onToggleDirectorCam}
                  title="Auto-pan documentary camera across battle phases"
                  className={`px-2.5 py-1.5 rounded text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap border transition-colors ${
                    directorCam
                      ? 'bg-[#c8a65e]/18 border-[#c8a65e]/45 text-[#ebd08c]'
                      : 'bg-white/[0.05] border-transparent text-[#9d9483] hover:text-[#f1ece1]'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  Director Cam
                </button>
                <div className="flex items-center bg-black/35 rounded p-0.5">
                  {[0.5, 1, 2].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => onSpeedChange(sp)}
                      className={`px-2 py-1 text-[11px] font-[var(--font-mono)] tabular-nums rounded cursor-pointer ${
                        simSpeed === sp
                          ? 'bg-[#c8a65e]/24 text-[#f5f0e4]'
                          : 'text-[#968e7d] hover:text-[#f1ece1]'
                      }`}
                    >
                      {sp}×
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onAddKeyframe}
                  className="px-3 py-1.5 rounded bg-white/[0.06] hover:bg-white/[0.11] text-[#ece6d8] text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Keyframe
                </button>
                {keyframes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteKeyframe(activeKeyframeIndex)}
                    title="Delete Current Keyframe"
                    aria-label="Delete Current Keyframe"
                    className="w-8 h-8 rounded bg-white/[0.05] hover:bg-[#8c1d22]/50 text-[#c9c1b0] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {activeKf && (
              <div className="mt-2 flex items-center gap-3">
                <span className="text-[11px] text-[#8f8776] whitespace-nowrap shrink-0">
                  Caption
                </span>
                <input
                  type="text"
                  value={activeKf.caption}
                  onChange={(e) =>
                    onUpdateKeyframeCaption(activeKeyframeIndex, e.target.value)
                  }
                  className="flex-1 min-w-0 px-2.5 py-1 text-xs rounded bg-black/35 border border-white/[0.08] text-[#ebe5d8]"
                />
              </div>
            )}
          </div>
        )}
      </>
    );
  }

  if (mode === 'simulate' && !cinema) {
    let frenchMen = 0;
    let alliedMen = 0;
    let prussianMen = 0;
    for (const u of units) {
      if (u.visible === false || u.strength <= 0) continue;
      if (FACTIONS[u.faction].coalition === 'french') frenchMen += u.strength;
      else if (u.faction === 'prussia') prussianMen += u.strength;
      else alliedMen += u.strength;
    }

    return (
      <div className="shrink-0 bg-[#0e1014]/96 border-t border-[#c8a65e]/20 px-6 py-2.5 flex items-center justify-between gap-6 z-20 backdrop-blur-sm">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSim}
            className="px-4 py-1.5 rounded bg-[#c8a65e] text-[#0c0d10] text-xs font-semibold hover:bg-[#dfc07b] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {simRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pause (Space)
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Resume (Space)
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onResetSim}
            className="px-3 py-1.5 rounded bg-white/[0.05] hover:bg-white/[0.1] text-[#e6dfd0] text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <div className="flex items-center bg-black/35 rounded p-0.5 ml-1">
            {[0.5, 1, 2, 4].map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => onSpeedChange(sp)}
                className={`px-2 py-1 text-[11px] font-[var(--font-mono)] tabular-nums rounded cursor-pointer ${
                  simSpeed === sp
                    ? 'bg-[#c8a65e]/24 text-[#f5f0e4]'
                    : 'text-[#968e7d] hover:text-[#f1ece1]'
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#cfc7b6] font-[var(--font-mono)] tabular-nums whitespace-nowrap overflow-x-auto">
          <span>
            <span className="text-[#7898ff] font-[var(--font-serif)] font-semibold mr-1.5">
              France
            </span>
            {frenchMen.toLocaleString()}
          </span>
          <span aria-hidden="true" className="text-[#625b4e]">·</span>
          <span>
            <span className="text-[#ff767e] font-[var(--font-serif)] font-semibold mr-1.5">
              Anglo-Allied
            </span>
            {alliedMen.toLocaleString()}
          </span>
          <span aria-hidden="true" className="text-[#625b4e]">·</span>
          <span>
            <span className="text-[#a5b4ca] font-[var(--font-serif)] font-semibold mr-1.5">
              Prussia
            </span>
            {prussianMen.toLocaleString()}
          </span>
        </div>
      </div>
    );
  }

  return null;
}
