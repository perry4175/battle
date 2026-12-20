import { RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import type { AppSettings } from '../types/battle';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  onChange: (patch: Partial<AppSettings>) => void;
  onResetSavedScenario: () => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  settings,
  onChange,
  onResetSavedScenario,
  onClose,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-md bg-[#121419] border border-[#c8a65e]/30 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.08]">
          <h2 className="font-[var(--font-display)] text-base font-semibold tracking-[0.08em] text-[#f4efe3]">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-8 h-8 rounded flex items-center justify-center text-[#9e9685] hover:text-[#f1ece1] hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          {/* Audio controls */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[#d6cfc0] font-semibold">Battlefield Audio</span>
              <button
                type="button"
                onClick={() => onChange({ muted: !settings.muted })}
                className="px-2.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.11] text-[#eae3d4] flex items-center gap-1.5 cursor-pointer"
              >
                {settings.muted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-[#c95b5b]" />
                    Muted
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#c8a65e]" />
                    Active
                  </>
                )}
              </button>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[#a8a08e]">
                <span>Master Volume</span>
                <span className="font-[var(--font-mono)] tabular-nums text-[#e8e1d2]">
                  {Math.round(settings.volume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.volume}
                onChange={(e) => onChange({ volume: Number(e.target.value) })}
                className="atlas-slider"
              />
            </div>
          </div>

          {/* Default Speed */}
          <div className="space-y-2 pt-3 border-t border-white/[0.08]">
            <div className="text-[#d6cfc0] font-semibold">Default Playback Speed</div>
            <div className="grid grid-cols-3 gap-1.5 bg-black/30 p-1 rounded">
              {[0.5, 1, 2].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => onChange({ defaultSpeed: sp })}
                  className={`py-1.5 rounded font-[var(--font-mono)] tabular-nums cursor-pointer ${
                    settings.defaultSpeed === sp
                      ? 'bg-[#c8a65e]/24 text-[#f5f0e4] font-semibold'
                      : 'text-[#9c9482] hover:text-[#f1ece1]'
                  }`}
                >
                  {sp}×
                </button>
              ))}
            </div>
          </div>

          {/* Default map visuals */}
          <div className="space-y-1.5 pt-3 border-t border-white/[0.08]">
            <div className="text-[#d6cfc0] font-semibold mb-2">Default Map Visuals</div>
            {(
              [
                ['showContours', 'Topographic Contours'],
                ['showLabels', 'Place & Brigade Labels'],
                ['showSmoke', 'Gunpowder Smoke & Fire'],
                ['showRain', '1815 Waterloo Rain'],
                ['showVignette', 'Documentary Vignette'],
                ['shootingDamage', 'Shooting Damage (Light)'],
              ] as Array<[keyof AppSettings, string]>
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-white/[0.04] cursor-pointer text-[#ddd5c5]"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings[key])}
                  onChange={(e) => onChange({ [key]: e.target.checked })}
                  className="accent-[#c8a65e] cursor-pointer"
                />
              </label>
            ))}
          </div>

          <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onResetSavedScenario}
              className="px-3 py-2 rounded bg-[#8c1d22]/45 hover:bg-[#a62329]/65 text-[#f6d9da] flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Waterloo Save
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded bg-[#c8a65e] hover:bg-[#dfc07b] text-[#0c0d10] font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
