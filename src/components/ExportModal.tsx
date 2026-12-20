import {
  Download,
  Film,
  FolderOpen,
  Image as ImageIcon,
  RotateCcw,
  Save,
  Square,
  Video,
  X,
} from 'lucide-react';
import { useRef } from 'react';
import type { MapPresetId } from '../types/battle';

interface ExportModalProps {
  open: boolean;
  mapPreset: MapPresetId;
  hasCustomMap: boolean;
  title: string;
  subtitle: string;
  liveRecording: boolean;
  chronicleExportProgress: number | null;
  hasChronicleKeyframes: boolean;
  onClose: () => void;
  onTitleChange: (title: string, subtitle: string) => void;
  onToggleLiveRecording: () => void;
  onExportChronicleVideo: () => void;
  onCancelChronicleExport: () => void;
  onExportPng: (fullMap: boolean) => void;
  onSaveJson: () => void;
  onLoadJson: (raw: string) => void;
  onUploadCustomMap: (dataUrl: string) => void;
  onClearCustomMap: () => void;
  onSwitchPreset: (preset: MapPresetId, keepUnits: boolean) => void;
  onResetScenario: () => void;
}

export function ExportModal({
  open,
  mapPreset,
  hasCustomMap,
  title,
  subtitle,
  liveRecording,
  chronicleExportProgress,
  hasChronicleKeyframes,
  onClose,
  onTitleChange,
  onToggleLiveRecording,
  onExportChronicleVideo,
  onCancelChronicleExport,
  onExportPng,
  onSaveJson,
  onLoadJson,
  onUploadCustomMap,
  onClearCustomMap,
  onSwitchPreset,
  onResetScenario,
}: ExportModalProps) {
  const jsonRef = useRef<HTMLInputElement | null>(null);
  const mapImgRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const isRenderingChronicle = chronicleExportProgress !== null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export and scenario settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isRenderingChronicle) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-md bg-[#121419] border border-[#c8a65e]/28 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.08]">
          <h2 className="font-[var(--font-display)] text-base font-semibold tracking-[0.08em] text-[#f4efe3]">
            Video & Map Export
          </h2>
          {!isRenderingChronicle && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="w-8 h-8 rounded flex items-center justify-center text-[#9e9685] hover:text-[#f1ece1] hover:bg-white/[0.06] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5 space-y-5 max-h-[82vh] overflow-y-auto atlas-scroll text-xs">
          {/* Scenario metadata */}
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-[#a8a08e]">
              Battle Title
              <input
                type="text"
                value={title}
                onChange={(e) => onTitleChange(e.target.value, subtitle)}
                className="mt-1 w-full px-3 py-1.5 rounded bg-black/35 border border-white/[0.1] text-[#f1ece1]"
              />
            </label>
            <label className="block text-[#a8a08e]">
              Date or Subtitle
              <input
                type="text"
                value={subtitle}
                onChange={(e) => onTitleChange(title, e.target.value)}
                className="mt-1 w-full px-3 py-1.5 rounded bg-black/35 border border-white/[0.1] text-[#f1ece1]"
              />
            </label>
          </div>

          {/* Export Video */}
          <div className="space-y-2.5 pt-3 border-t border-white/[0.08]">
            <div className="flex items-center justify-between">
              <span className="text-[#dfc07b] font-semibold">Export Video (.webm)</span>
              <span className="text-[11px] text-[#8d8574]">1280×720 · 30 fps</span>
            </div>

            {isRenderingChronicle ? (
              <div className="p-3 rounded bg-black/40 border border-[#c8a65e]/30 space-y-2.5">
                <div className="flex items-center justify-between text-[#f1ece1]">
                  <span>Recording Chronicle Video...</span>
                  <span className="font-[var(--font-mono)] tabular-nums text-[#dfc07b]">
                    {Math.round((chronicleExportProgress ?? 0) * 100)}%
                  </span>
                </div>
                <progress
                  value={chronicleExportProgress ?? 0}
                  max={1}
                  className="w-full h-2 rounded overflow-hidden accent-[#c8a65e] bg-white/10"
                />
                <button
                  type="button"
                  onClick={onCancelChronicleExport}
                  className="w-full py-1.5 rounded bg-[#8c1d22]/50 hover:bg-[#a62329]/70 text-[#f6d9da] cursor-pointer"
                >
                  Cancel Recording
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={!hasChronicleKeyframes}
                  onClick={onExportChronicleVideo}
                  className="py-2.5 px-3 rounded bg-[#c8a65e] text-[#0c0d10] font-semibold hover:bg-[#dfc07b] disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5" />
                  Record Chronicle Video
                </button>
                <button
                  type="button"
                  onClick={onToggleLiveRecording}
                  className={`py-2.5 px-3 rounded font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    liveRecording
                      ? 'bg-[#b5282f] hover:bg-[#cf3038] text-white'
                      : 'bg-white/[0.08] hover:bg-white/[0.14] text-[#f1ece1]'
                  }`}
                >
                  {liveRecording ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      Stop & Save Video
                    </>
                  ) : (
                    <>
                      <Video className="w-3.5 h-3.5 text-[#c8a65e]" />
                      Record Live Canvas
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Export images */}
          <div className="space-y-2 pt-3 border-t border-white/[0.08]">
            <div className="text-[#a8a08e] font-semibold">Export Still Image</div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onExportPng(false)}
                className="py-2 px-3 rounded bg-white/[0.07] hover:bg-white/[0.12] text-[#f1ece1] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Current View PNG
              </button>
              <button
                type="button"
                onClick={() => onExportPng(true)}
                className="py-2 px-3 rounded bg-white/[0.07] hover:bg-white/[0.12] text-[#f1ece1] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Full Map PNG
              </button>
            </div>
          </div>

          {/* Save / Load JSON */}
          <div className="space-y-2 pt-3 border-t border-white/[0.08]">
            <div className="text-[#a8a08e] font-semibold">Scenario File</div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onSaveJson}
                className="py-2 px-3 rounded bg-white/[0.06] hover:bg-white/[0.11] text-[#ece6d8] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save JSON
              </button>
              <button
                type="button"
                onClick={() => jsonRef.current?.click()}
                className="py-2 px-3 rounded bg-white/[0.06] hover:bg-white/[0.11] text-[#ece6d8] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Load JSON
              </button>
            </div>
            <input
              ref={jsonRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    onLoadJson(reader.result);
                  }
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
          </div>

          {/* Map terrain presets & custom upload */}
          <div className="space-y-2 pt-3 border-t border-white/[0.08]">
            <div className="text-[#a8a08e] font-semibold">Map Terrain</div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'waterloo', label: 'Waterloo 1815' },
                  { id: 'quatre_bras', label: 'Quatre Bras' },
                  { id: 'ligny', label: 'Ligny 1815' },
                  { id: 'plains', label: 'Open Plains' },
                  { id: 'briefing', label: 'Dark Board' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSwitchPreset(p.id, true)}
                  className={`py-2 px-2 rounded text-center cursor-pointer transition-colors ${
                    mapPreset === p.id && !hasCustomMap
                      ? 'bg-[#c8a65e]/20 text-[#f5f0e4] ring-1 ring-inset ring-[#c8a65e]/55 font-semibold'
                      : 'bg-white/[0.04] text-[#b9b19f] hover:bg-white/[0.09]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => mapImgRef.current?.click()}
                className="flex-1 py-2 px-3 rounded bg-white/[0.05] hover:bg-white/[0.1] text-[#e6dfd0] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Upload Background Map
              </button>
              {hasCustomMap && (
                <button
                  type="button"
                  onClick={onClearCustomMap}
                  className="py-2 px-3 rounded bg-white/[0.05] hover:bg-white/[0.1] text-[#c9c1b0] cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
            <input
              ref={mapImgRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    onUploadCustomMap(reader.result);
                  }
                };
                reader.readAsDataURL(file);
                e.target.value = '';
              }}
            />
          </div>

          {/* Reset & New blank */}
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                onSwitchPreset('plains', false);
                onClose();
              }}
              className="py-2 px-3 rounded bg-white/[0.04] hover:bg-white/[0.09] text-[#cbc3b2] cursor-pointer"
            >
              New Blank Map
            </button>
            <button
              type="button"
              onClick={() => {
                onResetScenario();
                onClose();
              }}
              className="py-2 px-3 rounded bg-[#8c1d22]/45 hover:bg-[#a62329]/65 text-[#f6d9da] flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Scenario
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
