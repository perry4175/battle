import { ArrowLeft, Play } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { buildTerrainCache } from '../engine/terrain';
import { WORLD_HEIGHT, WORLD_WIDTH, type BattleScenarioId } from '../types/battle';

interface MapSelectScreenProps {
  onSelectScenario: (id: BattleScenarioId) => void;
  onBack: () => void;
}

interface ScenarioCardInfo {
  id: BattleScenarioId;
  title: string;
  datePlace: string;
  summary: string;
  forces: Array<{ label: string; colorClass: string; count: string }>;
}

const SCENARIO_CARDS: ScenarioCardInfo[] = [
  {
    id: 'quatre_bras',
    title: 'Battle of Quatre Bras',
    datePlace: '16 June 1815 · Crossroads of Brabant',
    summary:
      'Ney’s II Corps strikes Perponcher’s Dutch-Belgian defenders for control of the Brussels highway as Picton, Brunswick, Alten, and Cooke rush to reinforce Wellington.',
    forces: [
      { label: 'French Left Wing', colorClass: 'text-[#88a4ff]', count: '~24,000 men' },
      { label: 'Anglo-Allied', colorClass: 'text-[#ff7880]', count: '~36,000 men' },
    ],
  },
  {
    id: 'ligny',
    title: 'Battle of Ligny',
    datePlace: '16 June 1815 · Sombreffe & Ligne Brook',
    summary:
      'Napoleon’s last tactical victory: brutal house-to-house assaults in St-Amand and Ligny culminate in the Imperial Guard breaking Blücher’s center during a summer storm.',
    forces: [
      { label: 'French Army', colorClass: 'text-[#88a4ff]', count: '~68,000 men' },
      { label: 'Prussian Army', colorClass: 'text-[#a8b6cc]', count: '~84,000 men' },
    ],
  },
  {
    id: 'waterloo',
    title: 'Battle of Waterloo',
    datePlace: '18 June 1815 · Mont-Saint-Jean, Brabant',
    summary:
      'Command or watch the decisive clash between Napoleon, Wellington, and Blücher across Hougoumont, La Haye Sainte, Papelotte, and burning Plancenoit.',
    forces: [
      { label: 'French Empire', colorClass: 'text-[#88a4ff]', count: '~72,000 men' },
      { label: 'Anglo-Allied', colorClass: 'text-[#ff7880]', count: '~68,000 men' },
      { label: 'Prussian Army', colorClass: 'text-[#a8b6cc]', count: '~50,000 men' },
    ],
  },
];

function TerrainPreviewCanvas({ preset }: { preset: BattleScenarioId }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const terrain = buildTerrainCache(preset);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(terrain.base, 0, 0, WORLD_WIDTH, WORLD_HEIGHT, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 0.72;
    ctx.drawImage(terrain.contours, 0, 0, WORLD_WIDTH, WORLD_HEIGHT, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
  }, [preset]);

  return (
    <canvas
      ref={ref}
      width={560}
      height={350}
      className="w-full h-full object-cover block"
    />
  );
}

export function MapSelectScreen({ onSelectScenario, onBack }: MapSelectScreenProps) {
  return (
    <div className="relative h-screen w-screen overflow-y-auto atlas-scroll bg-[#08090b] text-[#f1ece1] flex flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(128,96,46,0.16)_0%,rgba(14,16,20,0.92)_60%,rgba(6,7,9,1)_100%)]"
      />

      <header className="relative z-10 h-14 px-6 border-b border-[#c8a65e]/20 flex items-center justify-between shrink-0 bg-[#0c0d10]/90">
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-1.5 rounded text-xs text-[#cfc7b6] hover:text-[#f5f0e4] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Menu
        </button>
        <span className="font-[var(--font-display)] text-sm font-semibold tracking-[0.16em] uppercase text-[#dfc07b]">
          Hundred Days Campaign · Select Battlefield
        </span>
        <div className="w-24" />
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 py-10 flex flex-col items-center justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full">
          {SCENARIO_CARDS.map((card) => (
            <div
              key={card.id}
              className="rounded-md overflow-hidden bg-[#121419]/95 border border-[#c8a65e]/28 shadow-2xl flex flex-col hover:border-[#c8a65e]/60 transition-colors"
            >
              <div className="relative h-48 bg-[#181b14] shrink-0">
                <TerrainPreviewCanvas preset={card.id} />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121419] via-transparent to-black/30" />
                <div className="absolute bottom-3 left-4 right-4">
                  <div className="font-[var(--font-display)] text-[10px] tracking-[0.2em] uppercase text-[#dfc07b]">
                    Hundred Days · 1815
                  </div>
                  <h2 className="mt-0.5 font-[var(--font-display)] text-xl font-semibold tracking-[0.04em] text-[#f6f1e6]">
                    {card.title}
                  </h2>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="text-[11px] font-[var(--font-mono)] text-[#dfc07b]">
                    {card.datePlace}
                  </div>
                  <p className="text-xs text-[#cfc7b6] leading-relaxed">
                    {card.summary}
                  </p>
                  <div className="space-y-1 pt-2.5 border-t border-white/[0.08] text-xs font-[var(--font-mono)] tabular-nums">
                    {card.forces.map((f) => (
                      <div key={f.label} className="flex justify-between">
                        <span className={`${f.colorClass} font-[var(--font-serif)]`}>{f.label}</span>
                        <span className="text-[#e8e1d2]">{f.count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectScenario(card.id)}
                  className="w-full py-2.5 px-4 rounded bg-[#c8a65e] hover:bg-[#dfc07b] text-[#0b0c0e] font-[var(--font-display)] text-xs font-semibold tracking-[0.12em] uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Launch Battle
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
