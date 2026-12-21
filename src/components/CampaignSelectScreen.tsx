import { ArrowLeft, Compass, Shield, Swords } from 'lucide-react';
import type { CampaignId } from '../types/battle';

interface CampaignSelectScreenProps {
  onSelectCampaign: (id: CampaignId) => void;
  onBack: () => void;
}

interface CampaignCardInfo {
  id: CampaignId;
  title: string;
  yearSubtitle: string;
  theater: string;
  description: string;
  battles: string[];
  belligerents: Array<{ name: string; color: string }>;
  accentColor: string;
}

const CAMPAIGNS: CampaignCardInfo[] = [
  {
    id: 'hundred_days',
    title: 'The Hundred Days',
    yearSubtitle: '1815 · The Seventh Coalition',
    theater: 'Kingdom of the Netherlands (Belgium) · Brussels Highway',
    description:
      'Napoleon returns from exile on Elba to reclaim France. Striking swiftly into Belgium, he seeks to smash Blücher’s Prussians and Wellington’s Anglo-Allied forces before the coalition can unite.',
    battles: ['Battle of Quatre Bras (16 June)', 'Battle of Ligny (16 June)', 'Battle of Waterloo (18 June)'],
    belligerents: [
      { name: 'French Empire', color: 'text-[#88a4ff]' },
      { name: 'Anglo-Allied Army', color: 'text-[#ff7880]' },
      { name: 'Kingdom of Prussia', color: 'text-[#a8b6cc]' },
    ],
    accentColor: '#c8a65e',
  },
  {
    id: 'russia_1812',
    title: 'The Invasion of Russia',
    yearSubtitle: '1812 · Patriotic War of 1812',
    theater: 'Russian Empire · Kolocha River & Moscow Approach',
    description:
      'Napoleon leads the multinational Grande Armée across the Niemen River. Outside Moscow, Field Marshal Mikhail Kutuzov fortifies the heights of Borodino for the bloodiest single day of the Napoleonic Wars.',
    battles: ['Battle of Borodino (7 September)'],
    belligerents: [
      { name: 'La Grande Armée', color: 'text-[#88a4ff]' },
      { name: 'Imperial Russian Army', color: 'text-[#67bd7f]' },
    ],
    accentColor: '#67bd7f',
  },
];

export function CampaignSelectScreen({ onSelectCampaign, onBack }: CampaignSelectScreenProps) {
  return (
    <div className="relative h-screen w-screen overflow-y-auto atlas-scroll bg-[#08090b] text-[#f1ece1] flex flex-col select-none">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_25%,rgba(140,108,54,0.18)_0%,rgba(14,16,20,0.92)_60%,rgba(6,7,9,1)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-15 bg-[radial-gradient(#c8a65e_0.8px,transparent_0.8px)] [background-size:28px_28px]"
      />

      <header className="relative z-10 h-14 px-6 border-b border-[#c8a65e]/20 flex items-center justify-between shrink-0 bg-[#0c0d10]/90 backdrop-blur-sm">
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-1.5 rounded text-xs text-[#cfc7b6] hover:text-[#f5f0e4] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Main Menu
        </button>
        <span className="font-[var(--font-display)] text-sm font-semibold tracking-[0.18em] uppercase text-[#dfc07b]">
          Campaign Selection
        </span>
        <div className="w-24" />
      </header>

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-6 py-12 flex flex-col justify-center items-center">
        <div className="text-center mb-8 max-w-xl">
          <p className="text-xs uppercase tracking-[0.24em] text-[#dfc07b] font-[var(--font-display)]">
            Choose Historical Theater
          </p>
          <h1 className="mt-1.5 font-[var(--font-display)] text-3xl sm:text-4xl font-semibold tracking-[0.06em] text-[#f6f1e6]">
            Select Campaign
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#b8b09e] leading-relaxed">
            Experience complete historical orders of battle, detailed tactical cartography, and animated chronicles.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
          {CAMPAIGNS.map((camp) => (
            <div
              key={camp.id}
              className="rounded-lg overflow-hidden bg-[#111318]/96 border border-[#c8a65e]/28 hover:border-[#c8a65e]/60 shadow-2xl flex flex-col justify-between transition-all duration-200 group hover:-translate-y-0.5"
            >
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-[var(--font-mono)] tracking-[0.2em] uppercase px-2.5 py-0.5 rounded bg-white/[0.06] text-[#dfc07b] border border-white/[0.08]">
                    {camp.yearSubtitle}
                  </span>
                  <Compass className="w-4 h-4 text-[#c8a65e]/60 group-hover:text-[#c8a65e] transition-colors" />
                </div>

                <div>
                  <h2 className="font-[var(--font-display)] text-2xl font-semibold tracking-[0.04em] text-[#f6f1e6] group-hover:text-[#fff6e0] transition-colors">
                    {camp.title}
                  </h2>
                  <div className="mt-1 text-xs font-[var(--font-mono)] text-[#9e9686] truncate">
                    {camp.theater}
                  </div>
                </div>

                <p className="text-xs text-[#cfc7b6] leading-relaxed">
                  {camp.description}
                </p>

                <div className="pt-3 border-t border-white/[0.08] space-y-2">
                  <div className="text-[11px] font-[var(--font-display)] tracking-wider uppercase text-[#a8a08e] flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5 text-[#c8a65e]" />
                    Battlefields ({camp.battles.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {camp.battles.map((b) => (
                      <span
                        key={b}
                        className="text-[11px] px-2 py-0.5 rounded bg-black/40 border border-white/[0.07] text-[#e8e1d2]"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between text-xs font-[var(--font-serif)]">
                  <span className="text-[11px] text-[#8e8777] font-[var(--font-display)] uppercase tracking-wider flex items-center gap-1.5">
                    <Shield className="w-3 h-3 text-[#c8a65e]" />
                    Factions
                  </span>
                  <div className="flex items-center gap-3">
                    {camp.belligerents.map((bel) => (
                      <span key={bel.name} className={`${bel.color} font-medium`}>
                        {bel.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-6 pt-0">
                <button
                  type="button"
                  onClick={() => onSelectCampaign(camp.id)}
                  className="w-full py-2.5 px-4 rounded bg-[#c8a65e] hover:bg-[#dfc07b] text-[#0b0c0e] font-[var(--font-display)] text-xs font-semibold tracking-[0.14em] uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md group-hover:shadow-lg"
                >
                  <Swords className="w-3.5 h-3.5" />
                  Select Battlefields
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
