import { Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { FACTION_LIST, FACTIONS, FLAG_IMAGES, PORTRAIT_PRESETS } from '../data/factions';
import type {
  ArrowStyle,
  EffectBrush,
  Formation,
  LabelSize,
  LabelTone,
  PlacementConfig,
  PortraitFrameStyle,
  PortraitPreset,
  ToolId,
  UnitScale,
  UnitType,
} from '../types/battle';
import { UnitGlyph } from './UnitGlyph';

interface ToolDrawerProps {
  activeTool: ToolId;
  config: PlacementConfig;
  onChange: (patch: Partial<PlacementConfig>) => void;
  onClose: () => void;
  onUploadPortrait: (dataUrl: string, name: string) => void;
  onClearDecals: () => void;
  onClearFires: () => void;
}

const UNIT_TYPES: Array<{ id: UnitType; label: string }> = [
  { id: 'infantry', label: 'Infantry' },
  { id: 'guard', label: 'Guard' },
  { id: 'light_cavalry', label: 'Light Cav.' },
  { id: 'cavalry', label: 'Medium Cav.' },
  { id: 'heavy_cavalry', label: 'Heavy Cav.' },
  { id: 'lancers', label: 'Lancers' },
  { id: 'artillery', label: 'Artillery' },
  { id: 'skirmisher', label: 'Skirmisher' },
  { id: 'hq', label: 'Headquarters' },
];

const FORMATIONS: Array<{ id: Formation; label: string }> = [
  { id: 'line', label: 'Line' },
  { id: 'column', label: 'Column' },
  { id: 'square', label: 'Square' },
];

const SCALES: Array<{ id: UnitScale; label: string }> = [
  { id: 'battalion', label: 'Battalion' },
  { id: 'brigade', label: 'Brigade' },
  { id: 'division', label: 'Division' },
  { id: 'corps', label: 'Corps' },
];

const ARROW_STYLES: Array<{ id: ArrowStyle; label: string }> = [
  { id: 'advance', label: 'Advance' },
  { id: 'charge', label: 'Charge' },
  { id: 'retreat', label: 'Retreat' },
  { id: 'bombardment', label: 'Bombard' },
];

const EFFECT_BRUSHES: Array<{ id: EffectBrush; label: string; hint: string }> = [
  { id: 'cannon', label: 'Cannon Fire', hint: 'Click or drag to target' },
  { id: 'volley', label: 'Musket Volley', hint: 'Click or drag firing line' },
  { id: 'blood', label: 'Blood & Scars', hint: 'Paint ground casualties' },
  { id: 'fire', label: 'Burning Site', hint: 'Place flames & dark smoke' },
  { id: 'smoke', label: 'Smoke Cloud', hint: 'Brush drifting powder haze' },
  { id: 'crater', label: 'Shell Crater', hint: 'Stamp muddy impact holes' },
  { id: 'dust', label: 'Cavalry Dust', hint: 'Kick up ground dust' },
  { id: 'eraser', label: 'Erase Marks', hint: 'Clear blood, craters & fire' },
];

const DRAWER_TITLES: Partial<Record<ToolId, string>> = {
  unit: 'Place Unit',
  arrow: 'Draw Arrow',
  flag: 'Place Flag',
  portrait: 'Commander Portrait',
  label: 'Map Label',
  effect: 'Battle Effects',
  order: 'March Order',
};

export function ToolDrawer({
  activeTool,
  config,
  onChange,
  onClose,
  onUploadPortrait,
  onClearDecals,
  onClearFires,
}: ToolDrawerProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [variantModalPreset, setVariantModalPreset] = useState<PortraitPreset | null>(null);
  const title = DRAWER_TITLES[activeTool];
  if (!title) return null;

  const FACTION_SWATCH_CLASS: Record<string, string> = {
    france: 'bg-[#1f46cf]',
    britain: 'bg-[#c41f29]',
    allied: 'bg-[#cc6b18]',
    hanover: 'bg-[#b5282f]',
    brunswick: 'bg-[#2a3345]',
    prussia: 'bg-[#1e2633]',
    austria: 'bg-[#ded7c3]',
    russia: 'bg-[#236636]',
  };

  const renderFactionPicker = () => (
    <div className="space-y-2">
      <div className="text-xs text-[#a8a08e]">Faction</div>
      <div className="grid grid-cols-2 gap-1.5">
        {FACTION_LIST.map((f) => {
          const active = config.faction === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onChange({ faction: f.id })}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded text-xs transition-colors cursor-pointer whitespace-nowrap truncate ${
                active
                  ? 'bg-[#c8a65e]/16 text-[#f5f0e4] ring-1 ring-inset ring-[#c8a65e]/55'
                  : 'bg-white/[0.03] text-[#bab2a0] hover:bg-white/[0.06] hover:text-[#f1ece1]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-2.5 h-2.5 rounded-[2px] shrink-0 border border-black/40 ${FACTION_SWATCH_CLASS[f.id] ?? 'bg-[#1f46cf]'}`}
              />
              <span className="truncate">{f.shortName}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <aside
      aria-label={title}
      className="w-64 shrink-0 bg-[#121419]/96 border-r border-[#c8a65e]/15 flex flex-col z-20 backdrop-blur-sm"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
        <h2 className="font-[var(--font-display)] text-sm font-semibold tracking-[0.06em] text-[#f1ece1]">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="w-7 h-7 rounded flex items-center justify-center text-[#9b9382] hover:text-[#f1ece1] hover:bg-white/[0.05] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto atlas-scroll p-4 space-y-5 text-sm">
        {activeTool === 'unit' && (
          <>
            {renderFactionPicker()}

            <div className="space-y-2">
              <div className="text-xs text-[#a8a08e]">Unit Type</div>
              <div className="grid grid-cols-2 gap-1.5">
                {UNIT_TYPES.map((ut) => {
                  const active = config.unitType === ut.id;
                  return (
                    <button
                      key={ut.id}
                      type="button"
                      onClick={() => onChange({ unitType: ut.id })}
                      className={`flex flex-col items-center gap-1.5 px-2 py-2.5 rounded text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#c8a65e]/16 text-[#f5f0e4] ring-1 ring-inset ring-[#c8a65e]/55'
                          : 'bg-white/[0.03] text-[#bab2a0] hover:bg-white/[0.06]'
                      }`}
                    >
                      <UnitGlyph
                        faction={config.faction}
                        type={ut.id}
                        formation={ut.id === 'infantry' || ut.id === 'guard' ? config.formation : 'line'}
                      />
                      <span className="whitespace-nowrap">{ut.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {(config.unitType === 'infantry' || config.unitType === 'guard') && (
              <div className="space-y-2">
                <div className="text-xs text-[#a8a08e]">Formation</div>
                <div className="grid grid-cols-3 gap-1 bg-black/30 p-1 rounded">
                  {FORMATIONS.map((fm) => (
                    <button
                      key={fm.id}
                      type="button"
                      onClick={() => onChange({ formation: fm.id })}
                      className={`py-1.5 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
                        config.formation === fm.id
                          ? 'bg-[#c8a65e]/22 text-[#f5f0e4] font-semibold'
                          : 'text-[#a39b8a] hover:text-[#f1ece1]'
                      }`}
                    >
                      {fm.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {config.unitType === 'artillery' && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#a8a08e]">Cannon Icons</span>
                  <span className="font-[var(--font-mono)] tabular-nums text-[#e8e1d2]">
                    {config.guns}
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={10}
                  step={1}
                  value={config.guns}
                  onChange={(e) => onChange({ guns: Number(e.target.value) })}
                  className="atlas-slider"
                />
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs text-[#a8a08e]">Size</div>
              <div className="grid grid-cols-2 gap-1.5">
                {SCALES.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => onChange({ scale: sc.id })}
                    className={`py-1.5 px-2 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
                      config.scale === sc.id
                        ? 'bg-[#c8a65e]/18 text-[#f5f0e4] ring-1 ring-inset ring-[#c8a65e]/50'
                        : 'bg-white/[0.03] text-[#a9a18f] hover:bg-white/[0.06]'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/[0.07]">
              <label className="block text-xs text-[#a8a08e]">
                Name (optional)
                <input
                  type="text"
                  value={config.unitName}
                  onChange={(e) => onChange({ unitName: e.target.value })}
                  placeholder="Auto-named if blank"
                  className="mt-1 w-full px-2.5 py-1.5 text-xs rounded bg-black/35 border border-white/[0.1] text-[#f1ece1] placeholder:text-[#6f685a]"
                />
              </label>
              <label className="block text-xs text-[#a8a08e]">
                Corps Group
                <input
                  type="text"
                  value={config.corps}
                  onChange={(e) => onChange({ corps: e.target.value })}
                  placeholder="e.g. II Corps (Reille)"
                  className="mt-1 w-full px-2.5 py-1.5 text-xs rounded bg-black/35 border border-white/[0.1] text-[#f1ece1] placeholder:text-[#6f685a]"
                />
              </label>
              <label className="block text-xs text-[#a8a08e]">
                Division
                <input
                  type="text"
                  value={config.division}
                  onChange={(e) => onChange({ division: e.target.value })}
                  placeholder="e.g. 6th Division (Jérôme)"
                  className="mt-1 w-full px-2.5 py-1.5 text-xs rounded bg-black/35 border border-white/[0.1] text-[#f1ece1] placeholder:text-[#6f685a]"
                />
              </label>
            </div>

            <p className="text-xs text-[#8f8776] leading-relaxed">
              Click on the map to place a battalion or brigade unit, or click and drag to set its facing direction.
            </p>
          </>
        )}

        {activeTool === 'arrow' && (
          <>
            {renderFactionPicker()}
            <div className="space-y-2">
              <div className="text-xs text-[#a8a08e]">Arrow Style</div>
              <div className="grid grid-cols-2 gap-1.5">
                {ARROW_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onChange({ arrowStyle: st.id })}
                    className={`py-2 px-2.5 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
                      config.arrowStyle === st.id
                        ? 'bg-[#c8a65e]/18 text-[#f5f0e4] ring-1 ring-inset ring-[#c8a65e]/50'
                        : 'bg-white/[0.03] text-[#a9a18f] hover:bg-white/[0.06]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#a8a08e]">Shaft Width</span>
                <span className="font-[var(--font-mono)] tabular-nums text-[#e8e1d2]">
                  {config.arrowWidth}
                </span>
              </div>
              <input
                type="range"
                min={8}
                max={28}
                value={config.arrowWidth}
                onChange={(e) => onChange({ arrowWidth: Number(e.target.value) })}
                className="atlas-slider"
              />
            </div>
            <p className="text-xs text-[#8f8776] leading-relaxed">
              Click and drag to draw a maneuver arrow. Select it afterward to drag the center handle and bend the curve.
            </p>
          </>
        )}

        {activeTool === 'flag' && (
          <>
            {renderFactionPicker()}
            <div className="space-y-2">
              <div className="text-xs text-[#a8a08e]">Style</div>
              <div className="grid grid-cols-2 gap-1 bg-black/30 p-1 rounded">
                {(['standard', 'pennant'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onChange({ flagStyle: st })}
                    className={`py-1.5 text-xs rounded capitalize transition-colors cursor-pointer ${
                      config.flagStyle === st
                        ? 'bg-[#c8a65e]/22 text-[#f5f0e4] font-semibold'
                        : 'text-[#a39b8a] hover:text-[#f1ece1]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-[#8f8776] leading-relaxed">
              Click anywhere on the battlefield to plant an animated faction standard or objective pennant.
            </p>
          </>
        )}

        {activeTool === 'portrait' && (
          <>
            <div className="space-y-2">
              <div className="text-xs text-[#a8a08e]">Frame Style</div>
              <div className="grid grid-cols-2 gap-1 bg-black/30 p-1 rounded">
                {(['epic', 'plaque', 'medallion', 'banner'] as PortraitFrameStyle[]).map((fs) => (
                  <button
                    key={fs}
                    type="button"
                    onClick={() => onChange({ portraitFrame: fs })}
                    className={`py-1.5 text-xs rounded capitalize transition-colors cursor-pointer ${
                      config.portraitFrame === fs
                        ? 'bg-[#c8a65e]/22 text-[#f5f0e4] font-semibold'
                        : 'text-[#a39b8a] hover:text-[#f1ece1]'
                    }`}
                  >
                    {fs === 'epic' ? 'Documentary' : fs}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {(() => {
                const groups = new Map<string, PortraitPreset[]>();
                for (const p of PORTRAIT_PRESETS) {
                  const arr = groups.get(p.faction) ?? [];
                  arr.push(p);
                  groups.set(p.faction, arr);
                }
                return FACTION_LIST.filter((f) => groups.has(f.id)).map((f) => (
                  <div key={f.id} className="space-y-1.5">
                    <div className="flex items-center gap-2 pb-1 border-b border-white/[0.08]">
                      <span
                        aria-hidden="true"
                        className={`w-2.5 h-2.5 rounded-[2px] shrink-0 border border-black/40 ${FACTION_SWATCH_CLASS[f.id] ?? 'bg-[#1f46cf]'}`}
                      />
                      <span className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#c8a65e]">
                        {FACTIONS[f.id].name}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(groups.get(f.id) ?? []).map((p) => {
                        const active = config.portraitPresetId === p.id;
                        const variantCount = p.variants?.length ?? 0;
                        const thumbUrl =
                          active && config.portraitImageUrl
                            ? config.portraitImageUrl
                            : p.imageUrl;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              if (variantCount > 1) {
                                setVariantModalPreset(p);
                              } else {
                                onChange({
                                  portraitPresetId: p.id,
                                  portraitImageUrl: p.imageUrl,
                                });
                              }
                            }}
                            className={`relative group text-left rounded overflow-hidden bg-black/40 transition-colors cursor-pointer ${
                              active
                                ? 'ring-1.5 ring-[#c8a65e]'
                                : 'ring-1 ring-white/[0.08] hover:ring-white/25'
                            }`}
                          >
                            <div className="aspect-[3/4] w-full overflow-hidden bg-[#14171d] flex items-center justify-center">
                              {thumbUrl ? (
                                <img
                                  src={thumbUrl}
                                  alt={p.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover object-top scale-105"
                                />
                              ) : FLAG_IMAGES[p.faction] ? (
                                <img
                                  src={FLAG_IMAGES[p.faction]}
                                  alt={p.faction}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : p.faction === 'allied' ? (
                                <div className="w-full h-full flex flex-col">
                                  <div className="flex-1 bg-[#ae1c28]" />
                                  <div className="flex-1 bg-[#f8f7f3]" />
                                  <div className="flex-1 bg-[#21468b]" />
                                </div>
                              ) : p.faction === 'austria' ? (
                                <div className="w-full h-full flex flex-col">
                                  <div className="flex-1 bg-[#161618]" />
                                  <div className="flex-1 bg-[#e2b93b]" />
                                </div>
                              ) : p.faction === 'russia' ? (
                                <div className="w-full h-full flex flex-col">
                                  <div className="flex-1 bg-[#f3f1ea]" />
                                  <div className="flex-1 bg-[#1c40a8]" />
                                  <div className="flex-1 bg-[#c42026]" />
                                </div>
                              ) : (
                                <div className={`w-full h-full ${FACTION_SWATCH_CLASS[p.faction] ?? 'bg-[#19202b]'}`} />
                              )}
                            </div>
                            {variantCount > 1 && (
                              <span
                                title={`${variantCount} portraits available`}
                                className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-[9px] font-[var(--font-mono)] text-[#dfc07b] border border-[#c8a65e]/45"
                              >
                                {variantCount}
                              </span>
                            )}
                            <div className="px-2 py-1.5 text-[11px] text-[#ebe5d8] truncate">
                              {p.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ));
              })()}
            </div>

            {variantModalPreset && variantModalPreset.variants && variantModalPreset.variants.length > 1 && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label={`Choose portrait for ${variantModalPreset.name}`}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) setVariantModalPreset(null);
                }}
              >
                <div className="w-full max-w-md rounded-md bg-[#121419] border border-[#c8a65e]/35 shadow-2xl overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08]">
                    <div>
                      <h3 className="font-[var(--font-display)] text-sm font-semibold tracking-[0.06em] text-[#f4efe3]">
                        {variantModalPreset.name}
                      </h3>
                      <p className="text-[11px] text-[#9e9685]">Choose a historical portrait</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVariantModalPreset(null)}
                      className="w-7 h-7 rounded flex items-center justify-center text-[#9e9685] hover:text-[#f1ece1] hover:bg-white/[0.06] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-4 grid grid-cols-2 gap-3 max-h-[68vh] overflow-y-auto atlas-scroll">
                    {variantModalPreset.variants.map((v) => {
                      const isPicked =
                        config.portraitPresetId === variantModalPreset.id &&
                        (config.portraitImageUrl ?? variantModalPreset.imageUrl) === v.imageUrl;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            onChange({
                              portraitPresetId: variantModalPreset.id,
                              portraitImageUrl: v.imageUrl,
                            });
                            setVariantModalPreset(null);
                          }}
                          className={`text-left rounded overflow-hidden bg-black/45 transition-colors cursor-pointer ${
                            isPicked
                              ? 'ring-2 ring-[#c8a65e]'
                              : 'ring-1 ring-white/[0.1] hover:ring-[#c8a65e]/60'
                          }`}
                        >
                          <div className="aspect-[3/4] w-full overflow-hidden bg-[#14171d]">
                            <img
                              src={v.imageUrl}
                              alt={`${variantModalPreset.name} — ${v.label}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-top scale-105"
                            />
                          </div>
                          <div className="px-2.5 py-2 text-[11px] text-[#ebe5d8] truncate">
                            {v.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-white/[0.07]">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      onUploadPortrait(
                        reader.result,
                        file.name.replace(/\.[^.]+$/, '')
                      );
                    }
                  };
                  reader.readAsDataURL(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full py-2 px-3 rounded text-xs font-medium bg-white/[0.05] hover:bg-white/[0.1] text-[#ece6d8] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Custom Portrait
              </button>
            </div>
          </>
        )}

        {activeTool === 'label' && (
          <>
            <label className="block text-xs text-[#a8a08e]">
              Label Text
              <input
                type="text"
                value={config.labelText}
                onChange={(e) => onChange({ labelText: e.target.value })}
                placeholder="e.g. Grand Battery"
                className="mt-1 w-full px-2.5 py-1.5 text-xs rounded bg-black/35 border border-white/[0.1] text-[#f1ece1]"
              />
            </label>
            <div className="space-y-2">
              <div className="text-xs text-[#a8a08e]">Size</div>
              <div className="grid grid-cols-3 gap-1 bg-black/30 p-1 rounded">
                {(['sm', 'md', 'lg'] as LabelSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onChange({ labelSize: sz })}
                    className={`py-1.5 text-xs rounded transition-colors cursor-pointer ${
                      config.labelSize === sz
                        ? 'bg-[#c8a65e]/22 text-[#f5f0e4] font-semibold'
                        : 'text-[#a39b8a] hover:text-[#f1ece1]'
                    }`}
                  >
                    {sz === 'sm' ? 'Small' : sz === 'md' ? 'Medium' : 'Title'}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-xs text-[#a8a08e]">Tone</div>
              <div className="grid grid-cols-3 gap-1 bg-black/30 p-1 rounded">
                {(['ivory', 'brass', 'faction'] as LabelTone[]).map((tn) => (
                  <button
                    key={tn}
                    type="button"
                    onClick={() => onChange({ labelTone: tn })}
                    className={`py-1.5 text-xs rounded capitalize transition-colors cursor-pointer ${
                      config.labelTone === tn
                        ? 'bg-[#c8a65e]/22 text-[#f5f0e4] font-semibold'
                        : 'text-[#a39b8a] hover:text-[#f1ece1]'
                    }`}
                  >
                    {tn}
                  </button>
                ))}
              </div>
            </div>
            {config.labelTone === 'faction' && renderFactionPicker()}
            <p className="text-xs text-[#8f8776] leading-relaxed">
              Click on the map to stamp your label.
            </p>
          </>
        )}

        {activeTool === 'effect' && (
          <>
            <div className="space-y-1.5">
              {EFFECT_BRUSHES.map((eb) => {
                const active = config.effectBrush === eb.id;
                return (
                  <button
                    key={eb.id}
                    type="button"
                    onClick={() => onChange({ effectBrush: eb.id })}
                    className={`w-full text-left px-3 py-2 rounded transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#c8a65e]/18 text-[#f5f0e4] ring-1 ring-inset ring-[#c8a65e]/55'
                        : 'bg-white/[0.025] text-[#c2baaa] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{eb.label}</div>
                    <div className="text-[11px] text-[#8d8574]">{eb.hint}</div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-white/[0.07]">
              <div className="flex justify-between text-xs">
                <span className="text-[#a8a08e]">Brush Radius</span>
                <span className="font-[var(--font-mono)] tabular-nums text-[#e8e1d2]">
                  {config.brushSize}px
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={64}
                value={config.brushSize}
                onChange={(e) => onChange({ brushSize: Number(e.target.value) })}
                className="atlas-slider"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/[0.07]">
              <button
                type="button"
                onClick={onClearDecals}
                className="py-1.5 px-2 text-xs rounded bg-white/[0.04] hover:bg-white/[0.09] text-[#ccc4b4] transition-colors cursor-pointer whitespace-nowrap"
              >
                Clear Blood
              </button>
              <button
                type="button"
                onClick={onClearFires}
                className="py-1.5 px-2 text-xs rounded bg-white/[0.04] hover:bg-white/[0.09] text-[#ccc4b4] transition-colors cursor-pointer whitespace-nowrap"
              >
                Clear Fires
              </button>
            </div>
          </>
        )}

        {activeTool === 'order' && (
          <p className="text-xs text-[#a8a08e] leading-relaxed">
            Select one or more units first, then click anywhere on the map to assign their march destination for Simulate mode.
          </p>
        )}
      </div>
    </aside>
  );
}
