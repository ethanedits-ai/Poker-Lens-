import React from 'react';
import { Card, HandEvaluation } from '../types/poker';
import { CardView } from './CardView';
import {
  Camera,
  RotateCcw,
  Users,
  Sparkles,
  Trophy,
  Plus,
  Trash2,
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

interface PokerTableProps {
  heroCards: Card[];
  communityCards: Card[];
  opponentsCount: number;
  knownOpponentsCards: Card[][];
  onOpponentsCountChange: (count: number) => void;
  onSlotClick: (slot: 'hero1' | 'hero2' | 'flop1' | 'flop2' | 'flop3' | 'turn' | 'river') => void;
  onRemoveCard: (slot: 'hero1' | 'hero2' | 'flop1' | 'flop2' | 'flop3' | 'turn' | 'river') => void;
  onOpenScanner: (mode: 'hole' | 'board' | 'all') => void;
  onClearTable: () => void;
  onDealNextStreet: () => void;
  onRandomHeroHand: () => void;
  fourColorDeck: boolean;
  currentMadeHand: HandEvaluation | null;
  bestFiveCards?: Card[];
}

export const PokerTable: React.FC<PokerTableProps> = ({
  heroCards,
  communityCards,
  opponentsCount,
  onOpponentsCountChange,
  onSlotClick,
  onRemoveCard,
  onOpenScanner,
  onClearTable,
  onDealNextStreet,
  onRandomHeroHand,
  fourColorDeck,
  currentMadeHand,
  bestFiveCards = [],
}) => {
  const isBestCard = (card?: Card | null) => {
    if (!card || bestFiveCards.length === 0) return false;
    return bestFiveCards.some((b) => b.rank === card.rank && b.suit === card.suit);
  };

  const flopCards = communityCards.slice(0, 3);
  const turnCard = communityCards[3] || null;
  const riverCard = communityCards[4] || null;

  const canDealNext = heroCards.length === 2 && communityCards.length < 5;

  return (
    <div className="relative w-full rounded-3xl overflow-hidden border border-emerald-500/20 shadow-2xl bg-gradient-to-b from-zinc-950 via-zinc-900 to-zinc-950 p-3 sm:p-6">
      {/* Table Background Felt Texture */}
      <div className="relative w-full rounded-2xl bg-gradient-to-b from-emerald-950/80 via-emerald-900/60 to-emerald-950/90 border-4 border-emerald-800/40 shadow-[inset_0_0_50px_rgba(0,0,0,0.85)] p-4 sm:p-7 flex flex-col items-center justify-between min-h-[460px]">
        {/* Felt Gold Line Inlay */}
        <div className="absolute inset-2 sm:inset-4 border border-amber-500/20 rounded-xl pointer-events-none" />

        {/* Top Bar: Table Controls & Opponents Counter */}
        <div className="w-full flex flex-wrap items-center justify-between gap-3 z-10">
          {/* Opponents Count Pill */}
          <div className="flex items-center gap-2 bg-black/50 border border-emerald-500/30 px-3 py-1.5 rounded-full backdrop-blur-md">
            <Users className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-semibold text-zinc-300">
              Opponents:
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 5, 8].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    sounds.playChipClick();
                    onOpponentsCountChange(num);
                  }}
                  className={`w-6 h-6 rounded-full text-xs font-mono font-bold transition-all cursor-pointer ${
                    opponentsCount === num
                      ? 'bg-amber-400 text-zinc-950 shadow-md font-black scale-110'
                      : 'text-zinc-400 hover:text-white hover:bg-white/10'
                  }`}
                  title={`${num} Opponent${num > 1 ? 's' : ''}`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          {/* Table Actions */}
          <div className="flex items-center gap-2">
            {canDealNext && (
              <button
                type="button"
                onClick={() => {
                  sounds.playCardDeal();
                  onDealNextStreet();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-300 bg-amber-950/40 hover:bg-amber-900/50 border border-amber-500/40 rounded-xl transition-all cursor-pointer shadow-sm hover:scale-105"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {communityCards.length < 3
                    ? 'Deal Flop'
                    : communityCards.length === 3
                    ? 'Deal Turn'
                    : 'Deal River'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                sounds.playChipClick();
                onClearTable();
              }}
              className="p-1.5 text-zinc-400 hover:text-red-400 bg-black/40 hover:bg-red-950/30 border border-zinc-800 rounded-xl transition-colors cursor-pointer"
              title="Clear Table"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Center: Community Cards (The Board) */}
        <div className="my-6 w-full flex flex-col items-center z-10">
          <div className="flex items-center justify-between w-full max-w-md px-2 mb-2">
            <span className="text-[11px] font-mono tracking-widest text-emerald-400/90 uppercase font-semibold flex items-center gap-1.5">
              <span>Community Board</span>
              <span className="text-zinc-400">({communityCards.length}/5)</span>
            </span>

            <button
              type="button"
              onClick={() => onOpenScanner('board')}
              className="flex items-center gap-1 text-[11px] font-semibold text-emerald-300 hover:text-emerald-200 bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/40 px-2.5 py-1 rounded-lg transition-all cursor-pointer"
            >
              <Camera className="w-3 h-3" />
              Scan Board
            </button>
          </div>

          {/* Board Slots Container */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 p-3 bg-black/40 border border-emerald-500/20 rounded-2xl backdrop-blur-sm shadow-xl">
            {/* Flop 1 */}
            <div className="flex flex-col items-center gap-1">
              <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-400">
                Flop 1
              </span>
              <CardView
                card={flopCards[0]}
                emptyLabel="Flop 1"
                isEmptyPlaceholder={!flopCards[0]}
                isHighlighted={isBestCard(flopCards[0])}
                fourColorDeck={fourColorDeck}
                onClick={() => onSlotClick('flop1')}
                onRemove={() => onRemoveCard('flop1')}
                showRemoveButton={Boolean(flopCards[0])}
              />
            </div>

            {/* Flop 2 */}
            <div className="flex flex-col items-center gap-1">
              <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-400">
                Flop 2
              </span>
              <CardView
                card={flopCards[1]}
                emptyLabel="Flop 2"
                isEmptyPlaceholder={!flopCards[1]}
                isHighlighted={isBestCard(flopCards[1])}
                fourColorDeck={fourColorDeck}
                onClick={() => onSlotClick('flop2')}
                onRemove={() => onRemoveCard('flop2')}
                showRemoveButton={Boolean(flopCards[1])}
              />
            </div>

            {/* Flop 3 */}
            <div className="flex flex-col items-center gap-1">
              <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-400">
                Flop 3
              </span>
              <CardView
                card={flopCards[2]}
                emptyLabel="Flop 3"
                isEmptyPlaceholder={!flopCards[2]}
                isHighlighted={isBestCard(flopCards[2])}
                fourColorDeck={fourColorDeck}
                onClick={() => onSlotClick('flop3')}
                onRemove={() => onRemoveCard('flop3')}
                showRemoveButton={Boolean(flopCards[2])}
              />
            </div>

            {/* Street Separator */}
            <div className="w-[1px] h-14 bg-emerald-500/30 hidden sm:block mx-0.5" />

            {/* Turn */}
            <div className="flex flex-col items-center gap-1">
              <span className="text-[9px] font-mono uppercase tracking-wider text-amber-400/90 font-bold">
                Turn
              </span>
              <CardView
                card={turnCard}
                emptyLabel="Turn"
                isEmptyPlaceholder={!turnCard}
                isHighlighted={isBestCard(turnCard)}
                fourColorDeck={fourColorDeck}
                onClick={() => onSlotClick('turn')}
                onRemove={() => onRemoveCard('turn')}
                showRemoveButton={Boolean(turnCard)}
              />
            </div>

            {/* River */}
            <div className="flex flex-col items-center gap-1">
              <span className="text-[9px] font-mono uppercase tracking-wider text-rose-400/90 font-bold">
                River
              </span>
              <CardView
                card={riverCard}
                emptyLabel="River"
                isEmptyPlaceholder={!riverCard}
                isHighlighted={isBestCard(riverCard)}
                fourColorDeck={fourColorDeck}
                onClick={() => onSlotClick('river')}
                onRemove={() => onRemoveCard('river')}
                showRemoveButton={Boolean(riverCard)}
              />
            </div>
          </div>
        </div>

        {/* Bottom Section: Hero's Hand (My Hole Cards) */}
        <div className="w-full flex flex-col items-center z-10">
          <div className="w-full max-w-sm flex items-center justify-between mb-2 px-2">
            <div className="flex items-center gap-2">
              <div className="px-2.5 py-0.5 bg-amber-400 text-zinc-950 rounded-md font-mono font-black text-xs tracking-wider uppercase shadow-md flex items-center gap-1">
                <Trophy className="w-3 h-3" />
                Hero
              </div>
              <span className="text-xs font-semibold text-zinc-200">
                Your Hole Cards
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  sounds.playCardDeal();
                  onRandomHeroHand();
                }}
                className="text-[11px] font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
                title="Random Pocket Hand"
              >
                Random
              </button>
              <button
                type="button"
                onClick={() => onOpenScanner('hole')}
                className="flex items-center gap-1 text-[11px] font-bold text-emerald-950 bg-emerald-400 hover:bg-emerald-300 px-2.5 py-1 rounded-lg transition-all shadow-md cursor-pointer hover:scale-105"
              >
                <Camera className="w-3 h-3" />
                Scan Hand
              </button>
            </div>
          </div>

          {/* Hero Cards Pair */}
          <div className="flex items-center gap-3 p-3 bg-black/60 border border-amber-500/30 rounded-2xl shadow-2xl backdrop-blur-md">
            <CardView
              card={heroCards[0] || null}
              size="lg"
              emptyLabel="Card 1"
              isEmptyPlaceholder={!heroCards[0]}
              isHighlighted={isBestCard(heroCards[0])}
              fourColorDeck={fourColorDeck}
              onClick={() => onSlotClick('hero1')}
              onRemove={() => onRemoveCard('hero1')}
              showRemoveButton={Boolean(heroCards[0])}
            />
            <CardView
              card={heroCards[1] || null}
              size="lg"
              emptyLabel="Card 2"
              isEmptyPlaceholder={!heroCards[1]}
              isHighlighted={isBestCard(heroCards[1])}
              fourColorDeck={fourColorDeck}
              onClick={() => onSlotClick('hero2')}
              onRemove={() => onRemoveCard('hero2')}
              showRemoveButton={Boolean(heroCards[1])}
            />
          </div>

          {/* Made Hand Banner */}
          {currentMadeHand && heroCards.length === 2 && (
            <div className="mt-3 px-4 py-1.5 bg-gradient-to-r from-amber-500/20 via-emerald-500/20 to-amber-500/20 border border-amber-500/40 rounded-xl text-center shadow-lg backdrop-blur-md animate-in fade-in">
              <span className="text-xs font-mono uppercase tracking-widest text-amber-400 mr-2 font-bold">
                {currentMadeHand.category}
              </span>
              <span className="text-xs text-zinc-200 font-medium">
                ({currentMadeHand.description})
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
