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
  light_cavalry: 4,
  cavalry: 5,
  heavy_cavalry: 6,
  lancers: 7,
  artillery: 8,
};

export function OrderOfBattleView({
  title,
  subtitle,
  units,
  onFocusUnit,
}: OrderOfBattleViewProps) {
  const hasCoalition = useMemo(
    () => units.some((u) => FACTIONS[u.faction].coalition === 'coalition' && u.faction !== 'prussia'),
    [units]
  );
  const hasPrussia = useMemo(() => units.some((u) => u.faction === 'prussia'), [units]);

  const [filter, setFilter] = useState<ArmyFilter>('france');
  const activeFilter: ArmyFilter =
    filter === 'coalition' && !hasCoalition
      ? hasPrussia
        ? 'prussia'
        : 'all'
      : filter === 'prussia' && !hasPrussia
        ? hasCoalition
          ? 'coalition'
          : 'all'
        : filter;

  const filteredUnits = useMemo(() => {
    return units.filter((u) => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'france') return FACTIONS[u.faction].coalition === 'french';
      if (activeFilter === 'prussia') return u.faction === 'prussia';
      return FACTIONS[u.faction].coalition === 'coalition' && u.faction !== 'prussia';
    });
  }, [units, activeFilter]);

  const corpsGroups = useMemo(() => {
    const map = new Map<string, BattleUnit[]>();
    for (const u of filteredUnits) {
      const key = u.corps?.trim() || 'Independent Units';
      const arr = map.get(key) ?? [];
      arr.push(u);
      map.set(key, arr);
    }
    return Array.from(map.entries()).map(([corps, list]) => {
      const divMap = new Map<string, BattleUnit[]>();
      for (const u of list) {
        const divKey = u.division?.trim() || corps;
        const dArr = divMap.get(divKey) ?? [];
        dArr.push(u);
        divMap.set(divKey, dArr);
      }

      const divisions = Array.from(divMap.entries()).map(([division, dUnits]) => {
        const sorted = [...dUnits].sort((a, b) => {
          // Preserve brigade cluster order (1..16) when IDs end in numeric suffix
          const aMatch = a.id.match(/-(\d+)$/);
          const bMatch = b.id.match(/-(\d+)$/);
          if (aMatch && bMatch) return Number(aMatch[1]) - Number(bMatch[1]);
          return TYPE_ORDER[a.type] - TYPE_ORDER[b.type] || a.name.localeCompare(b.name);
        });
        const divMen = sorted.reduce(
          (sum, u) => sum + (u.strength <= 0 ? 0 : u.strength),
          0
        );
        return { division, units: sorted, totalMen: divMen };
      });

      const totalMen = list.reduce(
        (sum, u) => sum + (u.strength <= 0 ? 0 : u.strength),
        0
      );
      const totalGuns = list.reduce(
        (sum, u) => sum + (u.type === 'artillery' ? u.guns ?? 0 : 0),
        0
      );
      return { corps, divisions, totalMen, totalGuns };
    });
  }, [filteredUnits]);

  const totals = useMemo(() => {
    let men = 0;
    let guns = 0;
    for (const u of filteredUnits) {
      if (u.strength <= 0) continue;
      men += u.strength;
      if (u.type === 'artillery') guns += u.guns ?? 0;
    }
    return { men, guns, count: filteredUnits.length };
  }, [filteredUnits]);

  const leftPortrait =
    activeFilter === 'coalition'
      ? PORTRAIT_PRESETS.find((p) => p.id === 'wellington')
      : activeFilter === 'prussia'
        ? PORTRAIT_PRESETS.find((p) => p.id === 'blucher')
        : PORTRAIT_PRESETS.find((p) => p.id === 'napoleon');

  const rightPortrait =
    activeFilter === 'france'
      ? PORTRAIT_PRESETS.find((p) => p.id === 'ney')
      : activeFilter === 'coalition'
        ? PORTRAIT_PRESETS.find((p) => p.id === 'uxbridge')
        : activeFilter === 'prussia'
          ? PORTRAIT_PRESETS.find((p) => p.id === 'bulow')
          : PORTRAIT_PRESETS.find((p) => p.id === 'wellington');

  const tabs: Array<{ id: ArmyFilter; label: string }> = [
    { id: 'france', label: "L'Armée du Nord" },
    ...(hasCoalition ? [{ id: 'coalition' as const, label: 'Anglo-Allied' }] : []),
    ...(hasPrussia ? [{ id: 'prussia' as const, label: 'Prussian Army' }] : []),
    { id: 'all', label: 'All Forces' },
  ];

  return (
    <div className="relative flex-1 overflow-y-auto atlas-scroll bg-[#08090b]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 top-12 bg-[radial-gradient(ellipse_at_50%_38%,rgba(130,96,48,0.18)_0%,rgba(18,20,24,0.65)_48%,rgba(6,7,9,0.98)_88%)]"
      />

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

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-10 flex flex-col items-center">
        <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl font-normal tracking-[0.14em] text-[#f4efe3] text-center text-balance">
          {title} · {subtitle}
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-[#b2aa98] font-[var(--font-mono)] tabular-nums">
          {totals.count} unit blocks · {totals.men.toLocaleString()} men
          {totals.guns > 0 ? ` · ${totals.guns} artillery icons` : ''}
        </p>

        <div className="mt-6 flex items-center gap-1 bg-black/50 p-1 rounded border border-white/[0.08]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
                activeFilter === tab.id
                  ? 'bg-[#c8a65e]/22 text-[#f5f0e4] font-semibold'
                  : 'text-[#a39b8a] hover:text-[#f1ece1]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {corpsGroups.length === 0 ? (
          <div className="mt-16 text-sm text-[#9c9482]">
            No formations belong to this army yet. Place units on the Map to populate the Order of Battle.
          </div>
        ) : (
          <div className="mt-10 w-full space-y-10">
            {corpsGroups.map((group) => (
              <section
                key={group.corps}
                className="border-t border-[#c8a65e]/20 pt-6 flex flex-col items-center"
              >
                <div className="text-center">
                  <h2 className="font-[var(--font-display)] text-lg font-medium text-[#f4efe3] tracking-[0.06em]">
                    {group.corps}
                  </h2>
                  <div className="mt-0.5 text-[11px] text-[#a59c8a] font-[var(--font-mono)] tabular-nums">
                    {group.totalMen.toLocaleString()} men
                  </div>
                </div>

                {/* Divisions rendered as 4x4 battalion clusters grouped as four 2x2 brigades */}
                <div className="mt-6 w-full flex flex-wrap justify-center gap-x-10 gap-y-8">
                  {group.divisions.map((div) => {
                    const combat = div.units.filter((u) => u.type !== 'artillery');
                    const artillery = div.units.filter((u) => u.type === 'artillery');
                    const is16Bat = combat.length === 16;

                    return (
                      <div
                        key={div.division}
                        className="flex flex-col items-center text-center min-w-[164px]"
                      >
                        <div className="text-xs font-medium text-[#dfc07b] tracking-[0.02em]">
                          {div.division}
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#8f8776] font-[var(--font-mono)] tabular-nums">
                          {div.totalMen.toLocaleString()} men
                        </div>

                        {is16Bat ? (
                          <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2.5">
                            {[0, 4, 8, 12].map((start) => (
                              <div key={start} className="grid grid-cols-2 gap-[3px]">
                                {combat.slice(start, start + 4).map((u) => (
                                  <button
                                    key={u.id}
                                    type="button"
                                    onClick={() => onFocusUnit(u)}
                                    title={`${u.name} · ${u.division} (${u.strength.toLocaleString()} men · Morale ${Math.round(u.morale ?? 92)}%)`}
                                    className={`p-[1px] rounded-[2px] hover:bg-white/[0.14] transition-colors cursor-pointer ${
                                      u.strength <= 0
                                        ? 'opacity-20'
                                        : u.visible === false
                                          ? 'opacity-55'
                                          : ''
                                    }`}
                                  >
                                    <UnitGlyph
                                      faction={u.faction}
                                      type={u.type}
                                      formation={u.formation}
                                      width={30}
                                      height={10}
                                    />
                                  </button>
                                ))}
                              </div>
                            ))}
                          </div>
                        ) : combat.length > 0 ? (
                          <div
                            className={`mt-2.5 grid gap-1.5 justify-items-center ${
                              combat.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                            }`}
                          >
                            {combat.map((u) => (
                              <button
                                key={u.id}
                                type="button"
                                onClick={() => onFocusUnit(u)}
                                title={`${u.name} · ${u.division} · ${u.corps} (${u.strength.toLocaleString()} men)`}
                                className={`group flex flex-col items-center p-1 rounded hover:bg-white/[0.08] transition-colors cursor-pointer ${
                                  u.strength <= 0
                                    ? 'opacity-25'
                                    : u.visible === false
                                      ? 'opacity-65'
                                      : ''
                                }`}
                              >
                                <UnitGlyph
                                  faction={u.faction}
                                  type={u.type}
                                  formation={u.formation}
                                  width={44}
                                  height={16}
                                />
                                <span className="mt-1 max-w-[80px] truncate text-[10px] text-[#beb6a4] group-hover:text-[#f5f0e4]">
                                  {u.name}
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : null}

                        {artillery.length > 0 && (
                          <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                            {artillery.map((u) => (
                              <button
                                key={u.id}
                                type="button"
                                onClick={() => onFocusUnit(u)}
                                title={`${u.name} · ${u.division} (${u.guns ?? 6} guns)`}
                                className="flex flex-col items-center p-1 rounded hover:bg-white/[0.08] transition-colors cursor-pointer"
                              >
                                <UnitGlyph
                                  faction={u.faction}
                                  type="artillery"
                                  width={58}
                                  height={22}
                                />
                                <span className="mt-1 max-w-[96px] truncate text-[10px] text-[#beb6a4]">
                                  {u.name}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        <div className="mt-14 pt-6 border-t border-white/[0.1] w-full max-w-2xl flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-[#a8a08e]">
          <span className="flex items-center gap-2">
            <UnitGlyph faction="france" type="infantry" width={28} height={11} />
            Infantry
          </span>
          <span className="flex items-center gap-2">
            <UnitGlyph faction="france" type="guard" width={28} height={11} />
            Guard
          </span>
          <span className="flex items-center gap-2">
            <UnitGlyph faction="france" type="cavalry" width={26} height={11} />
            Cavalry
          </span>
          <span className="flex items-center gap-2">
            <UnitGlyph faction="france" type="infantry" formation="square" width={18} height={13} />
            Square
          </span>
          <span className="flex items-center gap-2">
            <UnitGlyph faction="france" type="artillery" width={48} height={18} />
            Artillery
          </span>
        </div>
        <p className="mt-3 text-xs text-[#7e7768]">
          Click any battalion block to focus and inspect it on the battlefield.
        </p>
      </div>
    </div>
  );
}
