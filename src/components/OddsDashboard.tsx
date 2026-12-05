import React, { useState } from 'react';
import { Card, SimulationResult } from '../types/poker';
import { calculatePotOdds } from '../utils/pokerSimulator';
import { CardView } from './CardView';
import {
  TrendingUp,
  Percent,
  Calculator,
  Target,
  ShieldAlert,
  CheckCircle2,
  HelpCircle,
  Flame,
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

interface OddsDashboardProps {
  simulationResult: SimulationResult;
  heroCards: Card[];
  communityCards: Card[];
  opponentsCount: number;
  fourColorDeck: boolean;
}

export const OddsDashboard: React.FC<OddsDashboardProps> = ({
  simulationResult,
  heroCards,
  communityCards,
  opponentsCount,
  fourColorDeck,
}) => {
  const [potSize, setPotSize] = useState<number>(100);
  const [callAmount, setCallAmount] = useState<number>(25);

  const {
    heroWinPct,
    tiePct,
    heroLossPct,
    totalSimulations,
    handProbabilities,
    outs,
    currentMadeHand,
  } = simulationResult;

  const potOddsCalc = calculatePotOdds(
    potSize,
    callAmount,
    heroWinPct,
    tiePct
  );

  const hasHoleCards = heroCards.length === 2;

  // Group outs by target category
  const outsByCategory: Record<string, typeof outs> = {};
  for (const o of outs) {
    if (!outsByCategory[o.targetCategory]) {
      outsByCategory[o.targetCategory] = [];
    }
    outsByCategory[o.targetCategory].push(o);
  }

  // Quick Rule of 2 and 4 estimate
  const outsCount = outs.length;
  const ruleMultiplier = communityCards.length === 3 ? 4 : communityCards.length === 4 ? 2 : 0;
  const ruleEstimatePct = Math.min(100, outsCount * ruleMultiplier);

  const getEvBadgeColor = (rec: typeof potOddsCalc.recommendation) => {
    switch (rec) {
      case 'DOMINATING':
      case 'STRONG CALL / RAISE':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      case 'PROFITABLE CALL (+EV)':
        return 'bg-teal-500/20 text-teal-300 border-teal-500/40';
      case 'MARGINAL / POT ODDS CALL':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'FOLD (-EV)':
      default:
        return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
    }
  };

  if (!hasHoleCards) {
    return (
      <div className="w-full bg-zinc-950/80 border border-zinc-800 rounded-3xl p-6 sm:p-8 text-center flex flex-col items-center justify-center">
        <Target className="w-12 h-12 text-emerald-500/40 mb-3 animate-pulse" />
        <h3 className="text-lg font-bold text-white mb-1">
          Waiting for Hero Hole Cards
        </h3>
        <p className="text-xs text-zinc-400 max-w-sm">
          Use the phone camera or tap card slots to add your 2 private cards.
          The Monte Carlo odds engine will compute real-time win equity!
        </p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      {/* 1. Main Equity Bar Card */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-4 sm:p-6 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Hand Equity</h3>
              <p className="text-[11px] text-zinc-400">
                vs {opponentsCount} {opponentsCount === 1 ? 'Opponent' : 'Opponents'} •{' '}
                {totalSimulations.toLocaleString()} simulations
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-2xl sm:text-3xl font-black font-mono text-emerald-400">
              {heroWinPct}%
            </span>
            <span className="block text-[10px] uppercase font-mono text-zinc-400 tracking-wider">
              Win Rate
            </span>
          </div>
        </div>

        {/* Multi-segment Progress Bar */}
        <div className="w-full h-4 sm:h-5 bg-zinc-900 rounded-full overflow-hidden flex p-0.5 border border-zinc-800 shadow-inner">
          {/* Win */}
          <div
            style={{ width: `${heroWinPct}%` }}
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-l-full transition-all duration-300 relative group"
            title={`Win: ${heroWinPct}%`}
          />
          {/* Tie */}
          {tiePct > 0 && (
            <div
              style={{ width: `${tiePct}%` }}
              className="h-full bg-amber-400 transition-all duration-300 relative group"
              title={`Tie / Split: ${tiePct}%`}
            />
          )}
          {/* Loss */}
          <div
            style={{ width: `${heroLossPct}%` }}
            className="h-full bg-gradient-to-r from-rose-600 to-rose-700 rounded-r-full transition-all duration-300 relative group"
            title={`Loss: ${heroLossPct}%`}
          />
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between text-xs mt-3 pt-2 border-t border-zinc-900 font-medium">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
            <span className="text-zinc-300">Win:</span>
            <span className="font-mono font-bold text-emerald-400">
              {heroWinPct}%
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
            <span className="text-zinc-300">Tie:</span>
            <span className="font-mono font-bold text-amber-400">
              {tiePct}%
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
            <span className="text-zinc-300">Lose:</span>
            <span className="font-mono font-bold text-rose-400">
              {heroLossPct}%
            </span>
          </div>
        </div>
      </div>

      {/* 2. Outs & Draw Potential (on Flop & Turn) */}
      {communityCards.length >= 3 && communityCards.length <= 4 && (
        <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-4 sm:p-5 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                  Direct Outs
                  <span className="px-2 py-0.5 text-xs font-mono font-bold bg-amber-400 text-zinc-950 rounded-full">
                    {outsCount}
                  </span>
                </h4>
                <p className="text-[11px] text-zinc-400">
                  Cards remaining in the deck that upgrade your hand ranking
                </p>
              </div>
            </div>

            {ruleMultiplier > 0 && outsCount > 0 && (
              <div className="text-right">
                <span className="text-xs font-mono font-bold text-amber-400">
                  ~{ruleEstimatePct}%
                </span>
                <span className="block text-[9px] text-zinc-400 uppercase">
                  Rule of {ruleMultiplier}
                </span>
              </div>
            )}
          </div>

          {outsCount > 0 ? (
            <div className="space-y-2.5">
              {Object.entries(outsByCategory).map(([cat, cardOuts]) => (
                <div
                  key={cat}
                  className="p-2.5 bg-zinc-900/60 border border-zinc-800/80 rounded-xl"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-zinc-200">
                      To hit <span className="text-amber-300">{cat}</span>:
                    </span>
                    <span className="text-[11px] font-mono text-zinc-400">
                      {cardOuts.length} {cardOuts.length === 1 ? 'card' : 'cards'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                    {cardOuts.map((out, idx) => (
                      <CardView
                        key={idx}
                        card={out.card}
                        size="xs"
                        fourColorDeck={fourColorDeck}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-3 bg-zinc-900/40 rounded-xl text-xs text-zinc-400 text-center">
              No direct rank upgrading outs detected (or hand already made full house/quads).
            </div>
          )}
        </div>
      )}

      {/* 3. Pot Odds & EV Tactical HUD */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-4 sm:p-5 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">
                Pot Odds & Decision Advisor
              </h4>
              <p className="text-[11px] text-zinc-400">
                Compare pot pricing with mathematical equity
              </p>
            </div>
          </div>

          {/* EV Recommendation Badge */}
          <div
            className={`px-3 py-1 text-xs font-bold font-mono uppercase tracking-wide rounded-full border shadow-sm ${getEvBadgeColor(
              potOddsCalc.recommendation
            )}`}
          >
            {potOddsCalc.recommendation}
          </div>
        </div>

        {/* Inputs for Pot & Call */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="bg-zinc-900/60 p-2.5 rounded-xl border border-zinc-800">
            <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
              Current Pot ($ / chips)
            </label>
            <div className="flex items-center gap-1">
              <span className="text-zinc-500 text-sm">$</span>
              <input
                type="number"
                min="0"
                step="5"
                value={potSize}
                onChange={(e) => setPotSize(Math.max(0, Number(e.target.value)))}
                className="w-full bg-transparent font-mono text-sm font-bold text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="bg-zinc-900/60 p-2.5 rounded-xl border border-zinc-800">
            <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
              Cost to Call ($ / chips)
            </label>
            <div className="flex items-center gap-1">
              <span className="text-zinc-500 text-sm">$</span>
              <input
                type="number"
                min="0"
                step="5"
                value={callAmount}
                onChange={(e) => setCallAmount(Math.max(0, Number(e.target.value)))}
                className="w-full bg-transparent font-mono text-sm font-bold text-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Pot Odds Breakdown Matrix */}
        <div className="grid grid-cols-3 gap-2 p-3 bg-zinc-900/40 rounded-xl border border-zinc-800/80 text-center">
          <div>
            <span className="text-[10px] font-mono text-zinc-400 uppercase">
              Pot Odds
            </span>
            <span className="block text-sm font-mono font-bold text-white mt-0.5">
              {potOddsCalc.potOddsRatio}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-mono text-zinc-400 uppercase">
              Required Equity
            </span>
            <span className="block text-sm font-mono font-bold text-amber-400 mt-0.5">
              {potOddsCalc.requiredEquityPct}%
            </span>
          </div>
          <div>
            <span className="text-[10px] font-mono text-zinc-400 uppercase">
              Net Edge (+EV)
            </span>
            <span
              className={`block text-sm font-mono font-bold mt-0.5 ${
                potOddsCalc.evDifference >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {potOddsCalc.evDifference >= 0 ? '+' : ''}
              {potOddsCalc.evDifference}%
            </span>
          </div>
        </div>

        {/* Advice text */}
        <p className="mt-2.5 text-[11px] text-zinc-400 leading-relaxed">
          {potOddsCalc.evDifference >= 0 ? (
            <span className="text-emerald-400">
              Positive Expected Value: You have {potOddsCalc.heroEquityPct}% equity but
              only need {potOddsCalc.requiredEquityPct}% to break even on this call.
            </span>
          ) : (
            <span className="text-rose-400">
              Negative Expected Value: You need {potOddsCalc.requiredEquityPct}% equity
              to justify calling, but only hold {potOddsCalc.heroEquityPct}%. Unless you
              have deep implied odds against an opponent who will pay off big, folding is standard.
            </span>
          )}
        </p>
      </div>

      {/* 4. Hand Final Outcomes Distribution (by River) */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-4 sm:p-5 shadow-xl">
        <h4 className="text-sm font-bold text-white mb-2.5 flex items-center justify-between">
          <span>Final Hand Probabilities by River</span>
          <span className="text-[11px] font-mono text-zinc-400 font-normal">
            Likelihood of making hand
          </span>
        </h4>

        <div className="space-y-1.5">
          {handProbabilities.map((hp) => {
            if (hp.probability <= 0) return null;
            return (
              <div
                key={hp.category}
                className="flex items-center justify-between text-xs py-1 px-2 rounded-lg hover:bg-zinc-900/60 transition-colors"
              >
                <span className="text-zinc-300 font-medium">{hp.category}</span>
                <div className="flex items-center gap-2">
                  <div className="w-20 sm:w-28 h-2 bg-zinc-900 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, hp.probability)}%` }}
                      className="h-full bg-emerald-500 rounded-full"
                    />
                  </div>
                  <span className="font-mono font-bold text-zinc-200 text-[11px] w-12 text-right">
                    {hp.probability.toFixed(1)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
