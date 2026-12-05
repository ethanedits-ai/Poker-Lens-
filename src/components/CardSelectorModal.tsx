import React from 'react';
import { Card, Rank, Suit } from '../types/poker';
import {
  ALL_RANKS,
  ALL_SUITS,
  SUIT_NAMES,
  SUIT_SYMBOLS,
  cardKey,
} from '../utils/pokerEvaluator';
import { X, Trash2, Sparkles } from 'lucide-react';
import { sounds } from '../utils/soundEffects';

interface CardSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCard: (card: Card) => void;
  onClearSlot?: () => void;
  currentSelectedSlotTitle?: string;
  usedCards: Set<string>;
  fourColorDeck?: boolean;
}

export const CardSelectorModal: React.FC<CardSelectorModalProps> = ({
  isOpen,
  onClose,
  onSelectCard,
  onClearSlot,
  currentSelectedSlotTitle = 'Select Card',
  usedCards,
  fourColorDeck = true,
}) => {
  if (!isOpen) return null;

  const getSuitButtonColor = (suit: Suit) => {
    if (fourColorDeck) {
      switch (suit) {
        case 'h':
          return 'text-red-500 border-red-500/30 hover:border-red-400 bg-red-950/20 hover:bg-red-900/30';
        case 'd':
          return 'text-blue-400 border-blue-500/30 hover:border-blue-400 bg-blue-950/20 hover:bg-blue-900/30';
        case 'c':
          return 'text-emerald-400 border-emerald-500/30 hover:border-emerald-400 bg-emerald-950/20 hover:bg-emerald-900/30';
        case 's':
        default:
          return 'text-zinc-200 border-zinc-700 hover:border-zinc-500 bg-zinc-900/60 hover:bg-zinc-800/80';
      }
    } else {
      if (suit === 'h' || suit === 'd') {
        return 'text-red-500 border-red-500/30 hover:border-red-400 bg-red-950/20 hover:bg-red-900/30';
      }
      return 'text-zinc-200 border-zinc-700 hover:border-zinc-500 bg-zinc-900/60 hover:bg-zinc-800/80';
    }
  };

  const handlePickRandomAvailable = () => {
    const available: Card[] = [];
    for (const s of ALL_SUITS) {
      for (const r of ALL_RANKS) {
        const c: Card = { rank: r, suit: s };
        if (!usedCards.has(cardKey(c))) {
          available.push(c);
        }
      }
    }
    if (available.length > 0) {
      const chosen = available[Math.floor(Math.random() * available.length)];
      sounds.playCardDeal();
      onSelectCard(chosen);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/80 bg-zinc-900/70">
          <div>
            <span className="text-xs uppercase font-mono tracking-widest text-emerald-400">
              Manual Card Selector
            </span>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              {currentSelectedSlotTitle}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {onClearSlot && (
              <button
                type="button"
                onClick={() => {
                  sounds.playChipClick();
                  onClearSlot();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-400 bg-red-950/40 hover:bg-red-900/60 border border-red-800/50 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Action bar */}
        <div className="px-5 py-2.5 bg-zinc-900/30 border-b border-zinc-800/50 flex items-center justify-between text-xs text-zinc-400">
          <span>Tap any card to assign. Cards in play are dimmed.</span>
          <button
            type="button"
            onClick={handlePickRandomAvailable}
            className="flex items-center gap-1 text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Pick Random
          </button>
        </div>

        {/* 4 Suits Grid */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {ALL_SUITS.map((suit) => (
            <div key={suit} className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <span className="text-base">{SUIT_SYMBOLS[suit]}</span>
                <span>{SUIT_NAMES[suit]}</span>
              </div>

              <div className="grid grid-cols-7 sm:grid-cols-13 gap-1.5">
                {ALL_RANKS.map((rank) => {
                  const card: Card = { rank, suit };
                  const key = cardKey(card);
                  const isUsed = usedCards.has(key);

                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={isUsed}
                      onClick={() => {
                        sounds.playCardDeal();
                        onSelectCard(card);
                      }}
                      className={`relative flex flex-col items-center justify-center p-2 rounded-lg border font-mono font-bold text-sm transition-all duration-150 ${getSuitButtonColor(
                        suit
                      )} ${
                        isUsed
                          ? 'opacity-20 cursor-not-allowed bg-zinc-950 border-zinc-800 text-zinc-600 line-through'
                          : 'cursor-pointer hover:scale-105 active:scale-95 shadow-sm'
                      }`}
                    >
                      <span>{rank === 'T' ? '10' : rank}</span>
                      <span className="text-xs opacity-75">{SUIT_SYMBOLS[suit]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-zinc-800/80 bg-zinc-900/50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
