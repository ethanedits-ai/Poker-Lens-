import React from 'react';
import { Card, Suit } from '../types/poker';
import { SUIT_SYMBOLS } from '../utils/pokerEvaluator';
import { X, Plus } from 'lucide-react';

interface CardViewProps {
  card?: Card | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isHighlighted?: boolean;
  isEmptyPlaceholder?: boolean;
  emptyLabel?: string;
  onClick?: () => void;
  onRemove?: () => void;
  fourColorDeck?: boolean;
  disabled?: boolean;
  showRemoveButton?: boolean;
}

export const CardView: React.FC<CardViewProps> = ({
  card,
  size = 'md',
  isHighlighted = false,
  isEmptyPlaceholder = false,
  emptyLabel = 'Add Card',
  onClick,
  onRemove,
  fourColorDeck = true,
  disabled = false,
  showRemoveButton = false,
}) => {
  // Suit color scheme
  const getSuitColors = (suit: Suit) => {
    if (fourColorDeck) {
      switch (suit) {
        case 'h': // Hearts = Crimson Red
          return { text: 'text-red-600', bg: 'bg-red-500/10', border: 'border-red-400/40' };
        case 'd': // Diamonds = Royal Blue
          return { text: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-400/40' };
        case 'c': // Clubs = Emerald Green
          return { text: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-400/40' };
        case 's': // Spades = Slate Black
        default:
          return { text: 'text-zinc-900 dark:text-zinc-100', bg: 'bg-zinc-500/10', border: 'border-zinc-400/40' };
      }
    } else {
      // Classic 2-color
      if (suit === 'h' || suit === 'd') {
        return { text: 'text-red-600', bg: 'bg-red-500/10', border: 'border-red-400/40' };
      }
      return { text: 'text-zinc-900 dark:text-zinc-100', bg: 'bg-zinc-500/10', border: 'border-zinc-400/40' };
    }
  };

  const sizeClasses = {
    xs: 'w-8 h-12 text-xs rounded',
    sm: 'w-11 h-16 text-sm rounded-md',
    md: 'w-14 h-20 text-base sm:w-16 sm:h-24 sm:text-lg rounded-lg',
    lg: 'w-18 h-26 text-lg sm:w-20 sm:h-28 sm:text-xl rounded-xl',
    xl: 'w-22 h-32 text-xl sm:w-24 sm:h-36 sm:text-2xl rounded-2xl',
  };

  if (!card || isEmptyPlaceholder) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={`group relative flex flex-col items-center justify-center border-2 border-dashed border-emerald-500/30 bg-emerald-950/20 hover:bg-emerald-900/30 hover:border-emerald-400/60 transition-all duration-200 cursor-pointer shadow-inner ${sizeClasses[size]} ${
          disabled ? 'opacity-40 cursor-not-allowed' : ''
        }`}
        title={emptyLabel}
      >
        <div className="flex flex-col items-center justify-center gap-1 p-1 text-center">
          <div className="w-6 h-6 rounded-full bg-emerald-500/10 group-hover:bg-emerald-500/20 flex items-center justify-center transition-colors">
            <Plus className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
          </div>
          {size !== 'xs' && size !== 'sm' && (
            <span className="text-[10px] font-medium tracking-tight text-emerald-400/70 group-hover:text-emerald-300 leading-none">
              {emptyLabel}
            </span>
          )}
        </div>
      </button>
    );
  }

  const suitStyle = getSuitColors(card.suit);
  const suitSymbol = SUIT_SYMBOLS[card.suit];
  const isFaceCard = ['J', 'Q', 'K', 'A'].includes(card.rank);

  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`group relative select-none font-bold tracking-tight bg-gradient-to-b from-white via-zinc-50 to-zinc-100 text-zinc-900 shadow-lg border transition-all duration-200 flex flex-col justify-between p-1 sm:p-1.5 ${
        sizeClasses[size]
      } ${
        isHighlighted
          ? 'ring-3 ring-amber-400 ring-offset-2 ring-offset-zinc-950 shadow-amber-500/30 scale-105 z-10 border-amber-300'
          : 'border-zinc-200 hover:border-zinc-300 hover:shadow-xl hover:-translate-y-0.5'
      } ${onClick && !disabled ? 'cursor-pointer' : ''} ${
        disabled ? 'opacity-50 grayscale' : ''
      }`}
    >
      {/* Remove quick button */}
      {showRemoveButton && onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="absolute -top-1.5 -right-1.5 z-20 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md hover:bg-red-700 hover:scale-110 transition-transform"
          title="Remove card"
        >
          <X className="w-3 h-3 stroke-[3]" />
        </button>
      )}

      {/* Top Left Rank & Suit */}
      <div className={`flex flex-col items-center leading-none ${suitStyle.text}`}>
        <span className="font-mono tracking-tighter text-sm sm:text-base font-black">
          {card.rank === 'T' ? '10' : card.rank}
        </span>
        <span className="text-xs sm:text-sm -mt-0.5">{suitSymbol}</span>
      </div>

      {/* Center Motif */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {isFaceCard && size !== 'xs' ? (
          <div className="flex flex-col items-center justify-center opacity-90">
            <span
              className={`text-xl sm:text-3xl font-serif font-black ${suitStyle.text} drop-shadow-sm`}
            >
              {card.rank}
            </span>
            <span className={`text-xs sm:text-sm ${suitStyle.text} -mt-1`}>
              {suitSymbol}
            </span>
          </div>
        ) : (
          <span
            className={`text-xl sm:text-2xl ${suitStyle.text} opacity-85 group-hover:scale-110 transition-transform`}
          >
            {suitSymbol}
          </span>
        )}
      </div>

      {/* Bottom Right Inverted Rank & Suit */}
      <div
        className={`flex flex-col items-center leading-none ${suitStyle.text} rotate-180 self-end`}
      >
        <span className="font-mono tracking-tighter text-sm sm:text-base font-black">
          {card.rank === 'T' ? '10' : card.rank}
        </span>
        <span className="text-xs sm:text-sm -mt-0.5">{suitSymbol}</span>
      </div>
    </div>
  );
};
