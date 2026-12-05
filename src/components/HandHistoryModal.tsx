import React from 'react';
import { SavedHandRecord } from '../types/poker';
import { CardView } from './CardView';
import { X, Trash2, Calendar, Trophy, Download } from 'lucide-react';
import { sounds } from '../utils/soundEffects';

interface HandHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedHands: SavedHandRecord[];
  onDeleteHand: (id: string) => void;
  onClearAll: () => void;
  onLoadHand: (hand: SavedHandRecord) => void;
  fourColorDeck: boolean;
}

export const HandHistoryModal: React.FC<HandHistoryModalProps> = ({
  isOpen,
  onClose,
  savedHands,
  onDeleteHand,
  onClearAll,
  onLoadHand,
  fourColorDeck,
}) => {
  if (!isOpen) return null;

  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(savedHands, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `pokerlens-history-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-xl bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/80 bg-zinc-900/60">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Hand History</h3>
              <p className="text-[11px] text-zinc-400">
                {savedHands.length} saved {savedHands.length === 1 ? 'hand' : 'hands'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {savedHands.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer"
                  title="Export JSON"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playChipClick();
                    onClearAll();
                  }}
                  className="p-2 text-zinc-400 hover:text-red-400 rounded-xl hover:bg-red-950/30 transition-colors cursor-pointer"
                  title="Clear All History"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* List of saved hands */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          {savedHands.length === 0 ? (
            <div className="py-12 text-center text-zinc-400 text-xs">
              No saved hands yet. Tap &quot;Save Hand&quot; on the table to record your live hands!
            </div>
          ) : (
            savedHands.map((hand) => {
              const dateStr = new Date(hand.timestamp).toLocaleString();
              return (
                <div
                  key={hand.id}
                  className="p-3.5 bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 rounded-2xl transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono text-zinc-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {dateStr}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-emerald-400">
                        {hand.heroWinPct}% Win
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteHand(hand.id)}
                        className="text-zinc-500 hover:text-red-400 p-1 rounded transition-colors cursor-pointer"
                        title="Delete record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {/* Hero Cards */}
                      <div className="flex items-center gap-1">
                        {hand.heroCards.map((c, i) => (
                          <CardView
                            key={i}
                            card={c}
                            size="xs"
                            fourColorDeck={fourColorDeck}
                          />
                        ))}
                      </div>

                      {/* Board Cards */}
                      {hand.communityCards.length > 0 && (
                        <div className="flex items-center gap-1 pl-2 border-l border-zinc-800">
                          {hand.communityCards.map((c, i) => (
                            <CardView
                              key={i}
                              card={c}
                              size="xs"
                              fourColorDeck={fourColorDeck}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        sounds.playCardDeal();
                        onLoadHand(hand);
                        onClose();
                      }}
                      className="px-3 py-1.5 text-xs font-bold text-emerald-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors cursor-pointer"
                    >
                      Load
                    </button>
                  </div>

                  <div className="mt-2 text-xs text-zinc-300 font-medium">
                    {hand.madeHand}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
