import React from 'react';
import { Card } from '../types/poker';
import { Sparkles, Layers } from 'lucide-react';
import { sounds } from '../utils/soundEffects';

export interface PokerScenario {
  id: string;
  name: string;
  tagline: string;
  heroCards: Card[];
  communityCards: Card[];
  opponentsCount: number;
}

export const PRESET_SCENARIOS: PokerScenario[] = [
  {
    id: 'pocket-aces',
    name: 'Pocket Rockets (A♠ A♥)',
    tagline: 'Pre-flop #1 premier starting hand',
    heroCards: [
      { rank: 'A', suit: 's' },
      { rank: 'A', suit: 'h' },
    ],
    communityCards: [],
    opponentsCount: 1,
  },
  {
    id: 'nut-flush-draw',
    name: 'Nut Flush Draw (A♠ K♠)',
    tagline: 'Flop with 9 flush outs + 6 overcard outs',
    heroCards: [
      { rank: 'A', suit: 's' },
      { rank: 'K', suit: 's' },
    ],
    communityCards: [
      { rank: 'Q', suit: 's' },
      { rank: '7', suit: 's' },
      { rank: '2', suit: 'd' },
    ],
    opponentsCount: 2,
  },
  {
    id: 'open-ended-straight',
    name: 'Open-Ended Straight Draw',
    tagline: 'J♥ T♦ on 9♠ 8♣ 2♦ (8 direct straight outs: any 7 or Q)',
    heroCards: [
      { rank: 'J', suit: 'h' },
      { rank: 'T', suit: 'd' },
    ],
    communityCards: [
      { rank: '9', suit: 's' },
      { rank: '8', suit: 'c' },
      { rank: '2', suit: 'd' },
    ],
    opponentsCount: 1,
  },
  {
    id: 'flopped-set',
    name: 'Flopped Set of Sevens',
    tagline: 'Hidden monster trips vs aggressive players',
    heroCards: [
      { rank: '7', suit: 'c' },
      { rank: '7', suit: 'd' },
    ],
    communityCards: [
      { rank: 'K', suit: 's' },
      { rank: '7', suit: 'h' },
      { rank: '3', suit: 'd' },
    ],
    opponentsCount: 3,
  },
  {
    id: 'river-decision',
    name: 'River Bluff-Catcher (Two Pair)',
    tagline: 'A♥ 9♥ on A♠ 9♣ 4♦ K♠ 2♣ facing river bet',
    heroCards: [
      { rank: 'A', suit: 'h' },
      { rank: '9', suit: 'h' },
    ],
    communityCards: [
      { rank: 'A', suit: 's' },
      { rank: '9', suit: 'c' },
      { rank: '4', suit: 'd' },
      { rank: 'K', suit: 's' },
      { rank: '2', suit: 'c' },
    ],
    opponentsCount: 1,
  },
];

interface ScenarioPresetsProps {
  onLoadScenario: (scenario: PokerScenario) => void;
}

export const ScenarioPresets: React.FC<ScenarioPresetsProps> = ({
  onLoadScenario,
}) => {
  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-4 sm:p-5 shadow-xl">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
          <Layers className="w-4 h-4" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
            Scenario Presets & Poker Lab
          </h4>
          <p className="text-[11px] text-zinc-400">
            One-tap famous situations to explore odds and camera scan testing
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {PRESET_SCENARIOS.map((sc) => (
          <button
            key={sc.id}
            type="button"
            onClick={() => {
              sounds.playCardDeal();
              onLoadScenario(sc);
            }}
            className="flex flex-col text-left p-3 rounded-2xl bg-zinc-900/60 hover:bg-zinc-800/80 border border-zinc-800/80 hover:border-emerald-500/40 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between w-full mb-1">
              <span className="text-xs font-bold text-zinc-200 group-hover:text-emerald-400 transition-colors">
                {sc.name}
              </span>
              <Sparkles className="w-3 h-3 text-zinc-600 group-hover:text-amber-400 transition-colors" />
            </div>
            <span className="text-[10px] text-zinc-400 leading-snug">
              {sc.tagline}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
