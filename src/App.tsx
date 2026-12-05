import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, SavedHandRecord, SimulationResult } from './types/poker';
import {
  ALL_RANKS,
  ALL_SUITS,
  cardKey,
  getFullDeck,
} from './utils/pokerEvaluator';
import { runHoldemSimulation } from './utils/pokerSimulator';
import { sounds } from './utils/soundEffects';
import { PokerTable } from './components/PokerTable';
import { OddsDashboard } from './components/OddsDashboard';
import { CameraScannerModal } from './components/CameraScannerModal';
import { CardSelectorModal } from './components/CardSelectorModal';
import { HandHistoryModal } from './components/HandHistoryModal';
import { PokerScenario, ScenarioPresets } from './components/ScenarioPresets';
import confetti from 'canvas-confetti';
import {
  Camera,
  Volume2,
  VolumeX,
  Palette,
  History,
  BookmarkPlus,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  Eye,
} from 'lucide-react';

export default function App() {
  // State: Hero private cards (max 2)
  const [heroCards, setHeroCards] = useState<Card[]>([
    { rank: 'A', suit: 's' },
    { rank: 'K', suit: 's' },
  ]);

  // State: Community cards (Flop 3, Turn 1, River 1)
  const [communityCards, setCommunityCards] = useState<Card[]>([
    { rank: 'Q', suit: 's' },
    { rank: '7', suit: 's' },
    { rank: '2', suit: 'd' },
  ]);

  // State: Opponents count (1 to 9)
  const [opponentsCount, setOpponentsCount] = useState<number>(2);

  // Settings
  const [fourColorDeck, setFourColorDeck] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Modals
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [scannerMode, setScannerMode] = useState<'hole' | 'board' | 'all'>('hole');

  const [activeSlotTarget, setActiveSlotTarget] = useState<string | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(false);

  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [savedHands, setSavedHands] = useState<SavedHandRecord[]>(() => {
    try {
      const stored = localStorage.getItem('pokerlens_saved_hands');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Track all cards currently in use to prevent illegal duplicates
  const usedCards = useMemo(() => {
    const set = new Set<string>();
    heroCards.forEach((c) => set.add(cardKey(c)));
    communityCards.forEach((c) => set.add(cardKey(c)));
    return set;
  }, [heroCards, communityCards]);

  // Run simulation whenever cards or opponents count changes
  const simulationResult: SimulationResult = useMemo(() => {
    return runHoldemSimulation(
      heroCards,
      communityCards,
      opponentsCount,
      [],
      4000
    );
  }, [heroCards, communityCards, opponentsCount]);

  // Trigger celebratory confetti on dominating made monster or 90%+ equity
  useEffect(() => {
    if (simulationResult.heroWinPct >= 90 && heroCards.length === 2) {
      try {
        confetti({
          particleCount: 40,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#10b981', '#f59e0b', '#3b82f6'],
        });
      } catch {
        // Ignore in environments where canvas-confetti may fail
      }
    }
  }, [simulationResult.heroWinPct, heroCards.length]);

  // Toggle sound
  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sounds.enabled = next;
  };

  // Open camera scanner
  const handleOpenScanner = (mode: 'hole' | 'board' | 'all') => {
    setScannerMode(mode);
    setIsScannerOpen(true);
  };

  // Apply cards identified by Gemini Camera Lens
  const handleApplyDetectedCards = (
    cards: Card[],
    role: 'hole' | 'board' | 'auto'
  ) => {
    // Filter duplicates
    const uniqueCards: Card[] = [];
    const seen = new Set<string>();
    for (const c of cards) {
      const k = cardKey(c);
      if (!seen.has(k)) {
        seen.add(k);
        uniqueCards.push(c);
      }
    }

    if (role === 'hole') {
      // Expecting up to 2 cards for hero
      setHeroCards(uniqueCards.slice(0, 2));
    } else if (role === 'board') {
      // Expecting up to 5 cards for community board
      setCommunityCards(uniqueCards.slice(0, 5));
    } else {
      // Auto distribution: first 2 to hero if empty or requested, rest to board
      if (uniqueCards.length <= 2) {
        setHeroCards(uniqueCards.slice(0, 2));
      } else {
        setHeroCards(uniqueCards.slice(0, 2));
        setCommunityCards(uniqueCards.slice(2, 7));
      }
    }
  };

  // Slot click handler for manual picker
  const handleSlotClick = (
    slot: 'hero1' | 'hero2' | 'flop1' | 'flop2' | 'flop3' | 'turn' | 'river'
  ) => {
    setActiveSlotTarget(slot);
    setIsPickerOpen(true);
  };

  const handleSelectCardFromPicker = (card: Card) => {
    if (!activeSlotTarget) return;

    if (activeSlotTarget === 'hero1') {
      const next: Card[] = [...heroCards];
      next[0] = card;
      setHeroCards(next);
    } else if (activeSlotTarget === 'hero2') {
      const next: Card[] = [...heroCards];
      if (!next[0]) next[0] = { rank: 'A', suit: 's' };
      next[1] = card;
      setHeroCards(next);
    } else if (activeSlotTarget === 'flop1') {
      const next = [...communityCards];
      next[0] = card;
      setCommunityCards(next);
    } else if (activeSlotTarget === 'flop2') {
      const next = [...communityCards];
      next[1] = card;
      setCommunityCards(next);
    } else if (activeSlotTarget === 'flop3') {
      const next = [...communityCards];
      next[2] = card;
      setCommunityCards(next);
    } else if (activeSlotTarget === 'turn') {
      const next = [...communityCards];
      next[3] = card;
      setCommunityCards(next);
    } else if (activeSlotTarget === 'river') {
      const next = [...communityCards];
      next[4] = card;
      setCommunityCards(next);
    }

    setIsPickerOpen(false);
  };

  const handleClearSlot = () => {
    if (!activeSlotTarget) return;
    handleRemoveCard(activeSlotTarget as any);
    setIsPickerOpen(false);
  };

  const handleRemoveCard = (
    slot: 'hero1' | 'hero2' | 'flop1' | 'flop2' | 'flop3' | 'turn' | 'river'
  ) => {
    if (slot === 'hero1') {
      setHeroCards((prev) => (prev[1] ? [prev[1]] : []));
    } else if (slot === 'hero2') {
      setHeroCards((prev) => (prev[0] ? [prev[0]] : []));
    } else if (slot === 'flop1') {
      setCommunityCards((prev) => prev.filter((_, idx) => idx !== 0));
    } else if (slot === 'flop2') {
      setCommunityCards((prev) => prev.filter((_, idx) => idx !== 1));
    } else if (slot === 'flop3') {
      setCommunityCards((prev) => prev.filter((_, idx) => idx !== 2));
    } else if (slot === 'turn') {
      setCommunityCards((prev) => prev.filter((_, idx) => idx !== 3));
    } else if (slot === 'river') {
      setCommunityCards((prev) => prev.filter((_, idx) => idx !== 4));
    }
  };

  // Deal next street
  const handleDealNextStreet = () => {
    const fullDeck = getFullDeck();
    const available = fullDeck.filter((c) => !usedCards.has(cardKey(c)));
    if (available.length === 0) return;

    if (communityCards.length < 3) {
      // Deal 3 flop cards
      const newFlop = available.slice(0, 3);
      setCommunityCards(newFlop);
    } else if (communityCards.length === 3) {
      // Deal 1 turn card
      setCommunityCards([...communityCards, available[0]]);
    } else if (communityCards.length === 4) {
      // Deal 1 river card
      setCommunityCards([...communityCards, available[0]]);
    }
  };

  // Random Hero Pocket Cards
  const handleRandomHeroHand = () => {
    const fullDeck = getFullDeck();
    const available = fullDeck.filter(
      (c) => !communityCards.some((cc) => cardKey(cc) === cardKey(c))
    );
    const shuffled = [...available].sort(() => Math.random() - 0.5);
    setHeroCards([shuffled[0], shuffled[1]]);
  };

  // Clear entire table
  const handleClearTable = () => {
    setHeroCards([]);
    setCommunityCards([]);
  };

  // Load a preset scenario
  const handleLoadScenario = (sc: PokerScenario) => {
    setHeroCards([...sc.heroCards]);
    setCommunityCards([...sc.communityCards]);
    setOpponentsCount(sc.opponentsCount);
  };

  // Save current hand into history
  const handleSaveHand = () => {
    if (heroCards.length !== 2) return;
    sounds.playWinChime();

    const newRecord: SavedHandRecord = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      heroCards: [...heroCards],
      communityCards: [...communityCards],
      opponentsCount,
      heroWinPct: simulationResult.heroWinPct,
      madeHand: simulationResult.currentMadeHand?.description || 'Holdem Hand',
    };

    const updated = [newRecord, ...savedHands];
    setSavedHands(updated);
    try {
      localStorage.setItem('pokerlens_saved_hands', JSON.stringify(updated));
    } catch {}
  };

  const handleDeleteHand = (id: string) => {
    const updated = savedHands.filter((h) => h.id !== id);
    setSavedHands(updated);
    try {
      localStorage.setItem('pokerlens_saved_hands', JSON.stringify(updated));
    } catch {}
  };

  const handleClearAllHands = () => {
    setSavedHands([]);
    try {
      localStorage.removeItem('pokerlens_saved_hands');
    } catch {}
  };

  const handleLoadHandFromHistory = (hand: SavedHandRecord) => {
    setHeroCards([...hand.heroCards]);
    setCommunityCards([...hand.communityCards]);
    setOpponentsCount(hand.opponentsCount);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-zinc-950">
      {/* Top App Header */}
      <header className="sticky top-0 z-40 w-full bg-zinc-950/85 backdrop-blur-md border-b border-zinc-800/80 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-400 text-zinc-950 flex items-center justify-center font-black shadow-lg shadow-emerald-500/20">
              <span className="text-xl">♠</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-white leading-none">
                  PokerLens
                </h1>
                <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-md">
                  AI HUD
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 font-medium hidden sm:block">
                Camera Card Scanner & Texas Hold&apos;em Odds Engine
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Primary Scanner Trigger Button */}
            <button
              type="button"
              onClick={() => handleOpenScanner('hole')}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-zinc-950 bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 rounded-xl shadow-lg shadow-emerald-500/25 active:scale-95 transition-all cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Scan Cards</span>
            </button>

            {/* Save Hand to History Button */}
            {heroCards.length === 2 && (
              <button
                type="button"
                onClick={handleSaveHand}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl transition-all cursor-pointer"
                title="Save current hand to history"
              >
                <BookmarkPlus className="w-4 h-4 text-amber-400" />
                <span>Save Hand</span>
              </button>
            )}

            {/* Hand History Modal Trigger */}
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="relative p-2 text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl transition-colors cursor-pointer"
              title="Hand History"
            >
              <History className="w-4 h-4" />
              {savedHands.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 text-zinc-950 font-mono text-[9px] font-bold rounded-full flex items-center justify-center">
                  {savedHands.length}
                </span>
              )}
            </button>

            {/* 4-Color Deck Toggle */}
            <button
              type="button"
              onClick={() => setFourColorDeck(!fourColorDeck)}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                fourColorDeck
                  ? 'bg-emerald-950/40 text-emerald-400 border-emerald-500/40'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
              }`}
              title={fourColorDeck ? '4-Color Deck (Active)' : 'Standard 2-Color Deck'}
            >
              <Palette className="w-4 h-4" />
            </button>

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={toggleSound}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                soundEnabled
                  ? 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:text-white'
                  : 'bg-zinc-900/40 text-zinc-600 border-zinc-800/50'
              }`}
              title={soundEnabled ? 'Mute Sounds' : 'Unmute Sounds'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 space-y-6">
        {/* Top Info Banner for Phone Camera usage */}
        <div className="bg-gradient-to-r from-emerald-950/40 via-zinc-900/60 to-emerald-950/40 border border-emerald-500/20 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-semibold text-zinc-100">
                AI Vision Camera Recognition Ready
              </p>
              <p className="text-[11px] text-zinc-400">
                Hold phone camera over physical cards to auto-populate hole cards or board, or tap any card slot to manually tweak.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => handleOpenScanner('all')}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-900/40 hover:bg-emerald-900/60 border border-emerald-500/30 rounded-lg transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              Scan Full Table
            </button>
          </div>
        </div>

        {/* Core Layout: Poker Table (Left/Center) + Odds Analytics (Right/Side) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Felt Poker Table View (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <PokerTable
              heroCards={heroCards}
              communityCards={communityCards}
              opponentsCount={opponentsCount}
              knownOpponentsCards={[]}
              onOpponentsCountChange={setOpponentsCount}
              onSlotClick={handleSlotClick}
              onRemoveCard={handleRemoveCard}
              onOpenScanner={handleOpenScanner}
              onClearTable={handleClearTable}
              onDealNextStreet={handleDealNextStreet}
              onRandomHeroHand={handleRandomHeroHand}
              fourColorDeck={fourColorDeck}
              currentMadeHand={simulationResult.currentMadeHand}
              bestFiveCards={simulationResult.currentMadeHand?.bestFiveCards}
            />

            {/* Presets & Poker Scenarios Lab */}
            <ScenarioPresets onLoadScenario={handleLoadScenario} />
          </div>

          {/* Real-time Odds Dashboard & Pot Odds (5 cols) */}
          <div className="lg:col-span-5">
            <OddsDashboard
              simulationResult={simulationResult}
              heroCards={heroCards}
              communityCards={communityCards}
              opponentsCount={opponentsCount}
              fourColorDeck={fourColorDeck}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-zinc-900 py-4 px-4 text-center text-xs text-zinc-500">
        <p>
          PokerLens • Real-Time Texas Hold&apos;em Vision AI & Monte Carlo Odds Engine • Built for Mobile & Desktop
        </p>
      </footer>

      {/* Modals */}
      <CameraScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onApplyDetectedCards={handleApplyDetectedCards}
        fourColorDeck={fourColorDeck}
      />

      <CardSelectorModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        onSelectCard={handleSelectCardFromPicker}
        onClearSlot={handleClearSlot}
        currentSelectedSlotTitle={
          activeSlotTarget
            ? activeSlotTarget.startsWith('hero')
              ? `Hero Hole ${activeSlotTarget.endsWith('1') ? 'Card 1' : 'Card 2'}`
              : `Board ${activeSlotTarget.toUpperCase()}`
            : 'Select Card'
        }
        usedCards={usedCards}
        fourColorDeck={fourColorDeck}
      />

      <HandHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        savedHands={savedHands}
        onDeleteHand={handleDeleteHand}
        onClearAll={handleClearAllHands}
        onLoadHand={handleLoadHandFromHistory}
        fourColorDeck={fourColorDeck}
      />
    </div>
  );
}
