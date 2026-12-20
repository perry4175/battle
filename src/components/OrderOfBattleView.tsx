import { useMemo, useState } from 'react';
import { FACTIONS, PORTRAIT_PRESETS } from '../data/factions';
import type { BattleUnit } from '../types/battle';
import { UnitGlyph } from './UnitGlyph';

interface OrderOfBattleViewProps {
  title: string;
  subtitle: string;
  units: BattleUnit[];
  onFocusUnit: (unit: BattleUnit) => void;
}

type ArmyFilter = 'france' | 'coalition' | 'prussia' | 'all';

const TYPE_ORDER: Record<BattleUnit['type'], number> = {
  hq: 0,
  guard: 1,
  infantry: 2,
  skirmisher: 3,
  cavalry: 4,
  artillery: 5,
};

export function OrderOfBattleView({
  title,
  subtitle,
  units,
  onFocusUnit,
}: OrderOfBattleViewProps) {
  const [filter, setFilter] = useState<ArmyFilter>('france');

  const filteredUnits = useMemo(() => {
    return units.filter((u) => {
      if (filter === 'all') return true;
      if (filter === 'france') return FACTIONS[u.faction].coalition === 'french';
      if (filter === 'prussia') return u.faction === 'prussia';
      return FACTIONS[u.faction].coalition === 'coalition' && u.faction !== 'prussia';
    });
  }, [units, filter]);

  const corpsGroups = useMemo(() => {
    const map = new Map<string, BattleUnit[]>();
    for (const u of filteredUnits) {
      const key = u.corps?.trim() || 'Independent Units';
      const arr = map.get(key) ?? [];
      arr.push(u);
      map.set(key, arr);
    }
    return Array.from(map.entries()).map(([corps, list]) => {
      const sorted = [...list].sort(
        (a, b) => TYPE_ORDER[a.type] - TYPE_ORDER[b.type] || a.name.localeCompare(b.name)
      );
      const totalMen = sorted.reduce(
        (sum, u) => sum + (u.status === 'destroyed' ? 0 : u.strength),
        0
      );
      const totalGuns = sorted.reduce((sum, u) => sum + (u.type === 'artillery' ? u.guns ?? 0 : 0), 0);
      return { corps, units: sorted, totalMen, totalGuns };
    });
  }, [filteredUnits]);

  const totals = useMemo(() => {
    let men = 0;
    let guns = 0;
    for (const u of filteredUnits) {
      if (u.status === 'destroyed') continue;
      men += u.strength;
      if (u.type === 'artillery') guns += u.guns ?? 0;
    }
    return { men, guns, count: filteredUnits.length };
  }, [filteredUnits]);

  const leftPortrait =
    filter === 'coalition'
      ? PORTRAIT_PRESETS.find((p) => p.id === 'wellington')
      : filter === 'prussia'
        ? PORTRAIT_PRESETS.find((p) => p.id === 'blucher')
        : PORTRAIT_PRESETS.find((p) => p.id === 'napoleon');

  const rightPortrait =
    filter === 'france'
      ? PORTRAIT_PRESETS.find((p) => p.id === 'ney')
      : filter === 'coalition'
        ? PORTRAIT_PRESETS.find((p) => p.id === 'uxbridge')
        : filter === 'prussia'
          ? PORTRAIT_PRESETS.find((p) => p.id === 'bulow')
          : PORTRAIT_PRESETS.find((p) => p.id === 'wellington');

  return (
    <div className="relative flex-1 overflow-y-auto atlas-scroll bg-[#08090b]">
      {/* Subtle warm radial documentary backdrop (homage to La Grande Armée 1805 plate) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 top-12 bg-[radial-gradient(ellipse_at_50%_38%,rgba(130,96,48,0.18)_0%,rgba(18,20,24,0.65)_48%,rgba(6,7,9,0.98)_88%)]"
      />

      {/* Flanking dramatic commander portraits on wide screens */}
      {leftPortrait?.imageUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none hidden xl:block fixed left-0 bottom-0 top-12 w-72 overflow-hidden opacity-45"
        >
          <img
            src={leftPortrait.imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#08090b]/45 to-[#08090b]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08090b] via-transparent to-[#08090b]/70" />
        </div>
      )}
      {rightPortrait?.imageUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none hidden xl:block fixed right-0 bottom-0 top-12 w-72 overflow-hidden opacity-45"
        >
          <img
            src={rightPortrait.imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-transparent via-[#08090b]/45 to-[#08090b]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08090b] via-transparent to-[#08090b]/70" />
        </div>
      )}

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-10 flex flex-col items-center">
        <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl font-normal tracking-[0.14em] text-[#f4efe3] text-center text-balance">
          {title} · {subtitle}
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-[#b2aa98] font-[var(--font-mono)] tabular-nums">
          {totals.count} formations · {totals.men.toLocaleString()} men
          {totals.guns > 0 ? ` · ${totals.guns} battery icons` : ''}
        </p>

        {/* Army segmented switcher */}
        <div className="mt-6 flex items-center gap-1 bg-black/50 p-1 rounded border border-white/[0.08]">
          {(
            [
              { id: 'france', label: "L'Armée du Nord" },
              { id: 'coalition', label: 'Anglo-Allied' },
              { id: 'prussia', label: 'Prussian Army' },
              { id: 'all', label: 'All Forces' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#c8a65e]/22 text-[#f5f0e4] font-semibold'
                  : 'text-[#a39b8a] hover:text-[#f1ece1]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Classic symmetrical Epic History TV corps matrix */}
        {corpsGroups.length === 0 ? (
          <div className="mt-16 text-sm text-[#9c9482]">
            No formations belong to this army yet. Place units on the Map to populate the Order of Battle.
          </div>
        ) : (
          <div className="mt-10 w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
            {corpsGroups.map((group) => {
              const combat = group.units.filter((u) => u.type !== 'artillery');
              const artillery = group.units.filter((u) => u.type === 'artillery');
              return (
                <section key={group.corps} className="flex flex-col items-center text-center">
                  <h2 className="text-base font-normal text-[#f2ede2] tracking-[0.02em]">
                    {group.corps}
                  </h2>
                  <div className="mt-0.5 text-[11px] text-[#9e9685] font-[var(--font-mono)] tabular-nums">
                    {group.totalMen.toLocaleString()} men
                  </div>

                  {/* Block grid (3 across, matching reference plate) */}
                  <div className="mt-3.5 grid grid-cols-3 gap-1.5 justify-items-center">
                    {combat.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => onFocusUnit(u)}
                        title={`${u.name} — ${u.strength.toLocaleString()} (${u.type}, click to locate)`}
                        className={`group flex flex-col items-center p-1 rounded hover:bg-white/[0.08] transition-colors cursor-pointer ${
                          u.status === 'destroyed' ? 'opacity-25' : u.visible === false ? 'opacity-65' : ''
                        }`}
                      >
                        <UnitGlyph
                          faction={u.faction}
                          type={u.type}
                          formation={u.formation}
                          width={40}
                          height={18}
                        />
                        <span className="mt-1 max-w-[58px] truncate text-[10px] text-[#b4ac9a] group-hover:text-[#f5f0e4]">
                          {u.name}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Miniature artillery row tucked directly beneath corps blocks */}
                  {artillery.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                      {artillery.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => onFocusUnit(u)}
                          title={`${u.name} — click to locate`}
                          className="p-1 rounded hover:bg-white/[0.08] transition-colors cursor-pointer"
                        >
                          <UnitGlyph
                            faction={u.faction}
                            type="artillery"
                            width={34}
                            height={15}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {/* Quiet legend & interaction hint */}
        <div className="mt-14 pt-6 border-t border-white/[0.1] w-full max-w-2xl flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-[#a8a08e]">
          <span className="flex items-center gap-2">
            <UnitGlyph faction="france" type="infantry" width={28} height={13} />
            Infantry
          </span>
          <span className="flex items-center gap-2">
            <UnitGlyph faction="france" type="guard" width={28} height={13} />
            Guard
          </span>
          <span className="flex items-center gap-2">
            <UnitGlyph faction="france" type="cavalry" width={28} height={13} />
            Cavalry
          </span>
          <span className="flex items-center gap-2">
            <UnitGlyph faction="france" type="infantry" formation="square" width={22} height={13} />
            Square
          </span>
          <span className="flex items-center gap-2">
            <UnitGlyph faction="france" type="artillery" width={26} height={13} />
            Artillery
          </span>
        </div>
        <p className="mt-3 text-xs text-[#7e7768]">
          Click any formation block to locate and inspect it on the map.
        </p>
      </div>
    </div>
  );
}
