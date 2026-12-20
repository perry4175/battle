import { Circle, Video, X } from 'lucide-react';
import type {
  RecordingQuality,
  RecordingResolution,
  RecordingSettings,
} from '../types/battle';

interface RecordModalProps {
  open: boolean;
  settings: RecordingSettings;
  onChange: (patch: Partial<RecordingSettings>) => void;
  onStartRecording: () => void;
  onClose: () => void;
}

export function RecordModal({
  open,
  settings,
  onChange,
  onStartRecording,
  onClose,
}: RecordModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Recording setup"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-md bg-[#121419] border border-[#c8a65e]/28 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-[#d94848]" />
            <h2 className="font-[var(--font-display)] text-base font-semibold tracking-[0.08em] text-[#f4efe3]">
              Record Battle Video
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recording setup"
            className="w-8 h-8 rounded flex items-center justify-center text-[#9e9685] hover:text-[#f1ece1] hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <p className="text-[#aba391] leading-relaxed">
            All toolbars, buttons, and selection frames are hidden automatically while recording.
            Press <span className="text-[#dfc07b] font-[var(--font-mono)]">T</span> at any time to
            start or stop recording.
          </p>

          {/* Bitrate Quality */}
          <div className="space-y-1.5">
            <div className="text-[#a8a08e] font-semibold">Video Quality</div>
            <div className="grid grid-cols-3 gap-1.5 bg-black/35 p-1 rounded">
              {(
                [
                  { id: 'standard', label: 'Standard', sub: '4 Mbps' },
                  { id: 'high', label: 'High', sub: '8 Mbps' },
                  { id: 'ultra', label: 'Ultra', sub: '14 Mbps' },
                ] as Array<{ id: RecordingQuality; label: string; sub: string }>
              ).map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onChange({ quality: q.id })}
                  className={`py-2 px-2 rounded text-center cursor-pointer transition-colors ${
                    settings.quality === q.id
                      ? 'bg-[#c8a65e]/22 text-[#f5f0e4] ring-1 ring-inset ring-[#c8a65e]/55'
                      : 'text-[#a8a08e] hover:text-[#f1ece1]'
                  }`}
                >
                  <div className="font-semibold">{q.label}</div>
                  <div className="text-[10px] opacity-75 font-[var(--font-mono)]">{q.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Resolution */}
          <div className="space-y-1.5">
            <div className="text-[#a8a08e] font-semibold">Resolution</div>
            <div className="grid grid-cols-3 gap-1.5 bg-black/35 p-1 rounded">
              {(
                [
                  { id: 'native', label: 'Screen Fit', sub: 'Native' },
                  { id: '720p', label: '720p HD', sub: '1280×720' },
                  { id: '1080p', label: '1080p FHD', sub: '1920×1080' },
                ] as Array<{ id: RecordingResolution; label: string; sub: string }>
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onChange({ resolution: r.id })}
                  className={`py-2 px-2 rounded text-center cursor-pointer transition-colors ${
                    settings.resolution === r.id
                      ? 'bg-[#c8a65e]/22 text-[#f5f0e4] ring-1 ring-inset ring-[#c8a65e]/55'
                      : 'text-[#a8a08e] hover:text-[#f1ece1]'
                  }`}
                >
                  <div className="font-semibold">{r.label}</div>
                  <div className="text-[10px] opacity-75 font-[var(--font-mono)]">{r.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Frame rate */}
          <div className="space-y-1.5">
            <div className="text-[#a8a08e] font-semibold">Frame Rate</div>
            <div className="grid grid-cols-2 gap-1.5 bg-black/35 p-1 rounded">
              {([30, 60] as const).map((fps) => (
                <button
                  key={fps}
                  type="button"
                  onClick={() => onChange({ fps })}
                  className={`py-1.5 rounded font-[var(--font-mono)] cursor-pointer transition-colors ${
                    settings.fps === fps
                      ? 'bg-[#c8a65e]/22 text-[#f5f0e4] ring-1 ring-inset ring-[#c8a65e]/55 font-semibold'
                      : 'text-[#a8a08e] hover:text-[#f1ece1]'
                  }`}
                >
                  {fps} fps
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between pt-2 border-t border-white/[0.08] cursor-pointer text-[#e6dfd0]">
            <span>Show Battle Clock in Recording</span>
            <input
              type="checkbox"
              checked={settings.showClock}
              onChange={(e) => onChange({ showClock: e.target.checked })}
              className="accent-[#c8a65e] cursor-pointer"
            />
          </label>
        </div>

        <div className="px-5 py-3.5 border-t border-white/[0.08] flex items-center justify-end gap-2.5 bg-black/25">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded text-xs text-[#b8b09f] hover:text-[#f1ece1] hover:bg-white/[0.06] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onStartRecording}
            className="px-4 py-2 rounded bg-[#b8282f] hover:bg-[#cf3038] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Circle className="w-3 h-3 fill-current" />
            Start Recording (T)
          </button>
        </div>
      </div>
    </div>
  );
}
