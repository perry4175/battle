import { Copy, Crosshair, Flag, Trash2, UserSquare2, X } from 'lucide-react';
import { FACTION_LIST } from '../data/factions';
import type {
  ArrowStyle,
  BattleArrow,
  BattleFlag,
  BattleLabel,
  BattlePortrait,
  BattleScene,
  BattleUnit,
  Formation,
  LabelSize,
  PortraitFrameStyle,
  Selection,
  UnitScale,
  UnitStatus,
  UnitType,
} from '../types/battle';

interface InspectorDrawerProps {
  scene: BattleScene;
  selection: Selection | null;
  onClearSelection: () => void;
  onUpdateUnit: (id: string, patch: Partial<BattleUnit>) => void;
  onUpdateArrow: (id: string, patch: Partial<BattleArrow>) => void;
  onUpdateFlag: (id: string, patch: Partial<BattleFlag>) => void;
  onUpdatePortrait: (id: string, patch: Partial<BattlePortrait>) => void;
  onUpdateLabel: (id: string, patch: Partial<BattleLabel>) => void;
  onFireSelected: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onStartMarchOrder: () => void;
  onAttachPortraitAbove: (unit: BattleUnit) => void;
}

export function InspectorDrawer({
  scene,
  selection,
  onClearSelection,
  onUpdateUnit,
  onUpdateArrow,
  onUpdateFlag,
  onUpdatePortrait,
  onUpdateLabel,
  onFireSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onStartMarchOrder,
  onAttachPortraitAbove,
}: InspectorDrawerProps) {
  if (!selection || selection.ids.length === 0) return null;

  const isMulti = selection.ids.length > 1;
  const firstId = selection.ids[0];
  const unit =
    selection.kind === 'unit'
      ? scene.units.find((u) => u.id === firstId)
      : undefined;
  const arrow =
    selection.kind === 'arrow'
      ? scene.arrows.find((a) => a.id === firstId)
      : undefined;
  const flag =
    selection.kind === 'flag'
      ? scene.flags.find((f) => f.id === firstId)
      : undefined;
  const portrait =
    selection.kind === 'portrait'
      ? scene.portraits.find((p) => p.id === firstId)
      : undefined;
  const label =
    selection.kind === 'label'
      ? scene.labels.find((l) => l.id === firstId)
      : undefined;

  if (!isMulti && !unit && !arrow && !flag && !portrait && !label) return null;

  const heading = isMulti
    ? `${selection.ids.length} Units Selected`
    : unit
      ? 'Unit Details'
      : arrow
        ? 'Arrow Details'
        : flag
          ? 'Flag Details'
          : portrait
            ? 'Portrait Details'
            : 'Label Details';

  return (
    <aside
      aria-label="Selection inspector"
      className="w-64 shrink-0 bg-[#121419]/96 border-l border-[#c8a65e]/15 flex flex-col z-20 backdrop-blur-sm"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
        <h2 className="font-[var(--font-display)] text-sm font-semibold tracking-[0.05em] text-[#f1ece1] truncate">
          {heading}
        </h2>
        <button
          type="button"
          onClick={onClearSelection}
          aria-label="Close inspector"
          className="w-7 h-7 rounded flex items-center justify-center text-[#9b9382] hover:text-[#f1ece1] hover:bg-white/[0.05] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto atlas-scroll p-4 space-y-4 text-xs">
        {isMulti && selection.kind === 'unit' && (
          <div className="space-y-3">
            <p className="text-[#a8a08e] leading-relaxed">
              Drag any selected unit to move the group together, or apply actions below.
            </p>
            <div className="space-y-1.5">
              <div className="text-[#a8a08e]">Formation</div>
              <div className="grid grid-cols-3 gap-1 bg-black/30 p-1 rounded">
                {(['line', 'column', 'square'] as Formation[]).map((fm) => (
                  <button
                    key={fm}
                    type="button"
                    onClick={() =>
                      selection.ids.forEach((id) => onUpdateUnit(id, { formation: fm }))
                    }
                    className="py-1.5 rounded capitalize text-[#d7d0c0] hover:bg-white/[0.08] cursor-pointer"
                  >
                    {fm}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={onFireSelected}
              className="w-full py-2 px-3 rounded bg-[#c8a65e] text-[#0b0c0e] font-semibold hover:bg-[#dfc07b] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Crosshair className="w-3.5 h-3.5" />
              Fire Volley
            </button>
            <button
              type="button"
              onClick={onStartMarchOrder}
              className="w-full py-2 px-3 rounded bg-white/[0.06] text-[#f1ece1] hover:bg-white/[0.11] transition-colors cursor-pointer"
            >
              Set March Order
            </button>
            <button
              type="button"
              onClick={() =>
                selection.ids.forEach((id) =>
                  onUpdateUnit(id, { status: 'routing', firing: false })
                )
              }
              className="w-full py-2 px-3 rounded bg-[#8c1d22]/45 hover:bg-[#a62329]/65 text-[#f6d9da] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Flag className="w-3.5 h-3.5" />
              Route Units
            </button>
          </div>
        )}

        {!isMulti && unit && (
          <>
            <label className="block text-[#a8a08e]">
              Name
              <input
                type="text"
                value={unit.name}
                onChange={(e) => onUpdateUnit(unit.id, { name: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 rounded bg-black/35 border border-white/[0.1] text-[#f1ece1]"
              />
            </label>

            <label className="block text-[#a8a08e]">
              Corps
              <input
                type="text"
                value={unit.corps}
                onChange={(e) => onUpdateUnit(unit.id, { corps: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 rounded bg-black/35 border border-white/[0.1] text-[#f1ece1]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-[#a8a08e]">
                Faction
                <select
                  value={unit.faction}
                  onChange={(e) =>
                    onUpdateUnit(unit.id, { faction: e.target.value as BattleUnit['faction'] })
                  }
                  className="mt-1 w-full px-2 py-1.5 rounded bg-[#181b22] border border-white/[0.1] text-[#f1ece1]"
                >
                  {FACTION_LIST.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.shortName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-[#a8a08e]">
                Type
                <select
                  value={unit.type}
                  onChange={(e) =>
                    onUpdateUnit(unit.id, { type: e.target.value as UnitType })
                  }
                  className="mt-1 w-full px-2 py-1.5 rounded bg-[#181b22] border border-white/[0.1] text-[#f1ece1]"
                >
                  <option value="infantry">Infantry</option>
                  <option value="guard">Guard</option>
                  <option value="cavalry">Cavalry</option>
                  <option value="artillery">Artillery</option>
                  <option value="skirmisher">Skirmisher</option>
                  <option value="hq">Headquarters</option>
                </select>
              </label>
            </div>

            {(unit.type === 'infantry' || unit.type === 'guard') && (
              <div className="space-y-1.5">
                <div className="text-[#a8a08e]">Formation</div>
                <div className="grid grid-cols-3 gap-1 bg-black/30 p-1 rounded">
                  {(['line', 'column', 'square'] as Formation[]).map((fm) => (
                    <button
                      key={fm}
                      type="button"
                      onClick={() => onUpdateUnit(unit.id, { formation: fm })}
                      className={`py-1.5 rounded capitalize cursor-pointer transition-colors ${
                        unit.formation === fm
                          ? 'bg-[#c8a65e]/22 text-[#f5f0e4] font-semibold'
                          : 'text-[#a39b8a] hover:text-[#f1ece1]'
                      }`}
                    >
                      {fm}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-[#a8a08e]">
                Size
                <select
                  value={unit.scale}
                  onChange={(e) =>
                    onUpdateUnit(unit.id, { scale: e.target.value as UnitScale })
                  }
                  className="mt-1 w-full px-2 py-1.5 rounded bg-[#181b22] border border-white/[0.1] text-[#f1ece1]"
                >
                  <option value="battalion">Battalion</option>
                  <option value="brigade">Brigade</option>
                  <option value="division">Division</option>
                  <option value="corps">Corps</option>
                </select>
              </label>

              <label className="block text-[#a8a08e]">
                Status
                <select
                  value={unit.status}
                  onChange={(e) =>
                    onUpdateUnit(unit.id, { status: e.target.value as UnitStatus })
                  }
                  className="mt-1 w-full px-2 py-1.5 rounded bg-[#181b22] border border-white/[0.1] text-[#f1ece1]"
                >
                  <option value="steady">Steady</option>
                  <option value="engaged">Engaged</option>
                  <option value="wavering">Wavering</option>
                  <option value="routing">Routing</option>
                  <option value="destroyed">Destroyed</option>
                </select>
              </label>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-[#a8a08e]">Strength</span>
                <span className="font-[var(--font-mono)] tabular-nums text-[#e8e1d2]">
                  {unit.strength.toLocaleString()} / {unit.maxStrength.toLocaleString()}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(100, unit.maxStrength)}
                step={50}
                value={unit.strength}
                onChange={(e) =>
                  onUpdateUnit(unit.id, { strength: Number(e.target.value) })
                }
                className="atlas-slider"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-[#a8a08e]">Facing</span>
                <span className="font-[var(--font-mono)] tabular-nums text-[#e8e1d2]">
                  {Math.round(((unit.angle * 180) / Math.PI + 450) % 360)}°
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={359}
                value={Math.round(((unit.angle * 180) / Math.PI + 450) % 360)}
                onChange={(e) =>
                  onUpdateUnit(unit.id, {
                    angle: ((Number(e.target.value) - 90) * Math.PI) / 180,
                  })
                }
                className="atlas-slider"
              />
            </div>

            {unit.type === 'artillery' && (
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#a8a08e]">Cannons Shown</span>
                  <span className="font-[var(--font-mono)] tabular-nums text-[#e8e1d2]">
                    {unit.guns ?? 6}
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={12}
                  value={unit.guns ?? 6}
                  onChange={(e) =>
                    onUpdateUnit(unit.id, { guns: Number(e.target.value) })
                  }
                  className="atlas-slider"
                />
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-white/[0.07]">
              <button
                type="button"
                onClick={onFireSelected}
                className="w-full py-2 px-3 rounded bg-[#c8a65e] text-[#0b0c0e] font-semibold hover:bg-[#dfc07b] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Crosshair className="w-3.5 h-3.5" />
                {unit.type === 'artillery' ? 'Fire Salvo' : 'Fire Volley'}
              </button>
              <button
                type="button"
                onClick={() => onUpdateUnit(unit.id, { firing: !unit.firing })}
                className={`w-full py-1.5 px-3 rounded transition-colors cursor-pointer ${
                  unit.firing
                    ? 'bg-[#c8a65e]/20 text-[#dfc07b] ring-1 ring-inset ring-[#c8a65e]/55'
                    : 'bg-white/[0.05] text-[#d6cfc0] hover:bg-white/[0.1]'
                }`}
              >
                {unit.firing ? 'Stop Continuous Fire' : 'Continuous Fire'}
              </button>
              <button
                type="button"
                onClick={onStartMarchOrder}
                className="w-full py-1.5 px-3 rounded bg-white/[0.05] text-[#d6cfc0] hover:bg-white/[0.1] transition-colors cursor-pointer"
              >
                Set March Order
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateUnit(
                    unit.id,
                    unit.status === 'routing'
                      ? { status: 'steady' }
                      : { status: 'routing', firing: false }
                  )
                }
                className={`w-full py-1.5 px-3 rounded transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  unit.status === 'routing'
                    ? 'bg-[#c8a65e]/20 text-[#dfc07b] ring-1 ring-inset ring-[#c8a65e]/55'
                    : 'bg-[#8c1d22]/45 hover:bg-[#a62329]/65 text-[#f6d9da]'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {unit.status === 'routing' ? 'Rally Unit' : 'Route Unit'}
              </button>
              <button
                type="button"
                onClick={() => onAttachPortraitAbove(unit)}
                className="w-full py-1.5 px-3 rounded bg-white/[0.05] text-[#d6cfc0] hover:bg-white/[0.1] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <UserSquare2 className="w-3.5 h-3.5" />
                Add Portrait Above
              </button>
              {unit.targetX !== null && unit.targetX !== undefined && (
                <button
                  type="button"
                  onClick={() => onUpdateUnit(unit.id, { targetX: null, targetY: null })}
                  className="w-full py-1 text-[#a8a08e] hover:text-[#f1ece1] cursor-pointer"
                >
                  Clear March Order
                </button>
              )}
            </div>
          </>
        )}

        {!isMulti && arrow && (
          <>
            <label className="block text-[#a8a08e]">
              Caption
              <input
                type="text"
                value={arrow.label ?? ''}
                onChange={(e) => onUpdateArrow(arrow.id, { label: e.target.value })}
                placeholder="Optional label"
                className="mt-1 w-full px-2.5 py-1.5 rounded bg-black/35 border border-white/[0.1] text-[#f1ece1]"
              />
            </label>
            <label className="block text-[#a8a08e]">
              Faction
              <select
                value={arrow.faction}
                onChange={(e) =>
                  onUpdateArrow(arrow.id, { faction: e.target.value as BattleArrow['faction'] })
                }
                className="mt-1 w-full px-2 py-1.5 rounded bg-[#181b22] border border-white/[0.1] text-[#f1ece1]"
              >
                {FACTION_LIST.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.shortName}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-[#a8a08e]">
              Style
              <select
                value={arrow.style}
                onChange={(e) =>
                  onUpdateArrow(arrow.id, { style: e.target.value as ArrowStyle })
                }
                className="mt-1 w-full px-2 py-1.5 rounded bg-[#181b22] border border-white/[0.1] text-[#f1ece1]"
              >
                <option value="advance">Advance</option>
                <option value="charge">Charge</option>
                <option value="retreat">Retreat</option>
                <option value="bombardment">Bombardment</option>
              </select>
            </label>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-[#a8a08e]">Width</span>
                <span className="font-[var(--font-mono)] tabular-nums text-[#e8e1d2]">
                  {arrow.width}
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={32}
                value={arrow.width}
                onChange={(e) =>
                  onUpdateArrow(arrow.id, { width: Number(e.target.value) })
                }
                className="atlas-slider"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-[#a8a08e]">Opacity</span>
                <span className="font-[var(--font-mono)] tabular-nums text-[#e8e1d2]">
                  {Math.round((arrow.opacity ?? 0.78) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={arrow.opacity ?? 0.78}
                onChange={(e) =>
                  onUpdateArrow(arrow.id, { opacity: Number(e.target.value) })
                }
                className="atlas-slider"
              />
            </div>
          </>
        )}

        {!isMulti && flag && (
          <>
            <label className="block text-[#a8a08e]">
              Label
              <input
                type="text"
                value={flag.label ?? ''}
                onChange={(e) => onUpdateFlag(flag.id, { label: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 rounded bg-black/35 border border-white/[0.1] text-[#f1ece1]"
              />
            </label>
            <label className="block text-[#a8a08e]">
              Faction
              <select
                value={flag.faction}
                onChange={(e) =>
                  onUpdateFlag(flag.id, { faction: e.target.value as BattleFlag['faction'] })
                }
                className="mt-1 w-full px-2 py-1.5 rounded bg-[#181b22] border border-white/[0.1] text-[#f1ece1]"
              >
                {FACTION_LIST.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.shortName}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-1 bg-black/30 p-1 rounded">
              {(['standard', 'pennant'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onUpdateFlag(flag.id, { style: st })}
                  className={`py-1.5 rounded capitalize cursor-pointer ${
                    flag.style === st
                      ? 'bg-[#c8a65e]/22 text-[#f5f0e4] font-semibold'
                      : 'text-[#a39b8a]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-[#a8a08e]">Scale</span>
                <span className="font-[var(--font-mono)] tabular-nums text-[#e8e1d2]">
                  {Math.round(flag.scale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.05}
                value={flag.scale}
                onChange={(e) =>
                  onUpdateFlag(flag.id, { scale: Number(e.target.value) })
                }
                className="atlas-slider"
              />
            </div>
          </>
        )}

        {!isMulti && portrait && (
          <>
            <label className="block text-[#a8a08e]">
              Commander Name
              <input
                type="text"
                value={portrait.name}
                onChange={(e) => onUpdatePortrait(portrait.id, { name: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 rounded bg-black/35 border border-white/[0.1] text-[#f1ece1]"
              />
            </label>
            <label className="block text-[#a8a08e]">
              Title
              <input
                type="text"
                value={portrait.title}
                onChange={(e) => onUpdatePortrait(portrait.id, { title: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 rounded bg-black/35 border border-white/[0.1] text-[#f1ece1]"
              />
            </label>
            <div className="space-y-1.5">
              <div className="text-[#a8a08e]">Frame</div>
              <div className="grid grid-cols-2 gap-1 bg-black/30 p-1 rounded">
                {(['epic', 'plaque', 'medallion', 'banner'] as PortraitFrameStyle[]).map((fs) => (
                  <button
                    key={fs}
                    type="button"
                    onClick={() => onUpdatePortrait(portrait.id, { frameStyle: fs })}
                    className={`py-1.5 rounded capitalize cursor-pointer ${
                      portrait.frameStyle === fs
                        ? 'bg-[#c8a65e]/22 text-[#f5f0e4] font-semibold'
                        : 'text-[#a39b8a]'
                    }`}
                  >
                    {fs === 'epic' ? 'Documentary' : fs}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-[#a8a08e]">Scale</span>
                <span className="font-[var(--font-mono)] tabular-nums text-[#e8e1d2]">
                  {Math.round(portrait.scale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.55}
                max={1.7}
                step={0.05}
                value={portrait.scale}
                onChange={(e) =>
                  onUpdatePortrait(portrait.id, { scale: Number(e.target.value) })
                }
                className="atlas-slider"
              />
            </div>
            {portrait.anchorX !== null && portrait.anchorX !== undefined && (
              <button
                type="button"
                onClick={() =>
                  onUpdatePortrait(portrait.id, { anchorX: null, anchorY: null })
                }
                className="w-full py-1.5 rounded bg-white/[0.05] text-[#ccc4b4] hover:bg-white/[0.1] cursor-pointer"
              >
                Remove Pointer Line
              </button>
            )}
          </>
        )}

        {!isMulti && label && (
          <>
            <label className="block text-[#a8a08e]">
              Text
              <input
                type="text"
                value={label.text}
                onChange={(e) => onUpdateLabel(label.id, { text: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 rounded bg-black/35 border border-white/[0.1] text-[#f1ece1]"
              />
            </label>
            <label className="block text-[#a8a08e]">
              Subtitle
              <input
                type="text"
                value={label.subtext ?? ''}
                onChange={(e) => onUpdateLabel(label.id, { subtext: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 rounded bg-black/35 border border-white/[0.1] text-[#f1ece1]"
              />
            </label>
            <div className="grid grid-cols-3 gap-1 bg-black/30 p-1 rounded">
              {(['sm', 'md', 'lg'] as LabelSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onUpdateLabel(label.id, { size: sz })}
                  className={`py-1.5 rounded cursor-pointer ${
                    label.size === sz
                      ? 'bg-[#c8a65e]/22 text-[#f5f0e4] font-semibold'
                      : 'text-[#a39b8a]'
                  }`}
                >
                  {sz === 'sm' ? 'Small' : sz === 'md' ? 'Medium' : 'Title'}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="p-3 border-t border-white/[0.07] grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onDuplicateSelected}
          className="py-1.5 px-2.5 rounded text-xs bg-white/[0.05] hover:bg-white/[0.1] text-[#e6dfd0] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Copy className="w-3.5 h-3.5" />
          Duplicate
        </button>
        <button
          type="button"
          onClick={onDeleteSelected}
          className="py-1.5 px-2.5 rounded text-xs bg-[#8c1d22]/40 hover:bg-[#a62329]/60 text-[#f5d5d6] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      </div>
    </aside>
  );
}
