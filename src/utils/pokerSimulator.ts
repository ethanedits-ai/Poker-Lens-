import {
  Card,
  HandRankCategory,
  PotOddsCalculation,
  SimulationResult,
} from '../types/poker';
import {
  cardKey,
  evaluateHand,
  getFullDeck,
  calculateDirectOuts,
} from './pokerEvaluator';

export function runHoldemSimulation(
  heroCards: Card[],
  communityCards: Card[],
  opponentsCount: number = 1,
  knownOpponentsCards: Card[][] = [],
  iterations: number = 5000
): SimulationResult {
  if (heroCards.length !== 2) {
    return {
      heroWinPct: 0,
      tiePct: 0,
      heroLossPct: 0,
      totalSimulations: 0,
      handProbabilities: [],
      outs: [],
      currentMadeHand: null,
    };
  }

  // Cards currently in use
  const usedKeys = new Set<string>();
  heroCards.forEach((c) => usedKeys.add(cardKey(c)));
  communityCards.forEach((c) => usedKeys.add(cardKey(c)));
  for (const opp of knownOpponentsCards) {
    opp.forEach((c) => usedKeys.add(cardKey(c)));
  }

  const fullDeck = getFullDeck();
  const availableDeck = fullDeck.filter((c) => !usedKeys.has(cardKey(c)));

  const currentMadeHand =
    communityCards.length >= 3
      ? evaluateHand([...heroCards, ...communityCards])
      : evaluateHand(heroCards);

  // If board is already complete (River dealt, 5 cards)
  if (communityCards.length === 5) {
    return simulateCompletedBoard(
      heroCards,
      communityCards,
      opponentsCount,
      knownOpponentsCards,
      availableDeck,
      currentMadeHand
    );
  }

  let heroWins = 0;
  let ties = 0;
  let heroLosses = 0;

  const categoryCounts: Record<HandRankCategory, number> = {
    'Royal Flush': 0,
    'Straight Flush': 0,
    'Four of a Kind': 0,
    'Full House': 0,
    Flush: 0,
    Straight: 0,
    'Three of a Kind': 0,
    'Two Pair': 0,
    'One Pair': 0,
    'High Card': 0,
  };

  const neededCommunityCount = 5 - communityCards.length;
  const unknownOpponentsCount = Math.max(1, opponentsCount - knownOpponentsCards.length);

  // Fisher-Yates shuffle array helper
  const deckLength = availableDeck.length;
  const deckIndices = new Int32Array(deckLength);
  for (let i = 0; i < deckLength; i++) deckIndices[i] = i;

  const actualIterations = iterations;

  for (let sim = 0; sim < actualIterations; sim++) {
    // Shuffle only as many cards as needed for this iteration
    const totalCardsNeeded = neededCommunityCount + unknownOpponentsCount * 2;
    for (let i = 0; i < totalCardsNeeded; i++) {
      const rand = i + Math.floor(Math.random() * (deckLength - i));
      const temp = deckIndices[i];
      deckIndices[i] = deckIndices[rand];
      deckIndices[rand] = temp;
    }

    let ptr = 0;
    // Deal remaining community cards
    const simCommunity: Card[] = [...communityCards];
    for (let c = 0; c < neededCommunityCount; c++) {
      simCommunity.push(availableDeck[deckIndices[ptr++]]);
    }

    // Hero hand score
    const heroFullCards = [...heroCards, ...simCommunity];
    const heroEval = evaluateHand(heroFullCards);
    categoryCounts[heroEval.category]++;

    let heroIsBest = true;
    let isSplit = false;

    // Check known opponents first
    for (const oppCards of knownOpponentsCards) {
      if (oppCards.length === 2) {
        const oppEval = evaluateHand([...oppCards, ...simCommunity]);
        if (oppEval.score > heroEval.score) {
          heroIsBest = false;
          break;
        } else if (oppEval.score === heroEval.score) {
          isSplit = true;
        }
      }
    }

    if (heroIsBest) {
      // Check unknown opponents
      for (let o = 0; o < unknownOpponentsCount; o++) {
        const oppHole1 = availableDeck[deckIndices[ptr++]];
        const oppHole2 = availableDeck[deckIndices[ptr++]];
        const oppEval = evaluateHand([oppHole1, oppHole2, ...simCommunity]);

        if (oppEval.score > heroEval.score) {
          heroIsBest = false;
          break;
        } else if (oppEval.score === heroEval.score) {
          isSplit = true;
        }
      }
    }

    if (heroIsBest) {
      if (isSplit) {
        ties++;
      } else {
        heroWins++;
      }
    } else {
      heroLosses++;
    }
  }

  const heroWinPct = (heroWins / actualIterations) * 100;
  const tiePct = (ties / actualIterations) * 100;
  const heroLossPct = (heroLosses / actualIterations) * 100;

  const categoriesOrder: HandRankCategory[] = [
    'Royal Flush',
    'Straight Flush',
    'Four of a Kind',
    'Full House',
    'Flush',
    'Straight',
    'Three of a Kind',
    'Two Pair',
    'One Pair',
    'High Card',
  ];

  const handProbabilities = categoriesOrder.map((cat) => ({
    category: cat,
    probability: (categoryCounts[cat] / actualIterations) * 100,
  }));

  const outs = calculateDirectOuts(heroCards, communityCards);

  return {
    heroWinPct: Number(heroWinPct.toFixed(1)),
    tiePct: Number(tiePct.toFixed(1)),
    heroLossPct: Number(heroLossPct.toFixed(1)),
    totalSimulations: actualIterations,
    handProbabilities,
    outs,
    currentMadeHand,
  };
}

function simulateCompletedBoard(
  heroCards: Card[],
  communityCards: Card[],
  opponentsCount: number,
  knownOpponentsCards: Card[][],
  availableDeck: Card[],
  currentMadeHand: any
): SimulationResult {
  const heroEval = evaluateHand([...heroCards, ...communityCards]);
  let heroWins = 0;
  let ties = 0;
  let heroLosses = 0;
  const unknownOpponentsCount = Math.max(1, opponentsCount - knownOpponentsCards.length);
  const iters = 4000;

  for (let s = 0; s < iters; s++) {
    let heroIsBest = true;
    let isSplit = false;

    // Check known
    for (const oppCards of knownOpponentsCards) {
      if (oppCards.length === 2) {
        const oppEval = evaluateHand([...oppCards, ...communityCards]);
        if (oppEval.score > heroEval.score) {
          heroIsBest = false;
          break;
        } else if (oppEval.score === heroEval.score) {
          isSplit = true;
        }
      }
    }

    if (heroIsBest) {
      // Pick random 2 cards per unknown opponent without replacement
      const used = new Set<number>();
      for (let o = 0; o < unknownOpponentsCount; o++) {
        let idx1 = Math.floor(Math.random() * availableDeck.length);
        while (used.has(idx1)) idx1 = Math.floor(Math.random() * availableDeck.length);
        used.add(idx1);

        let idx2 = Math.floor(Math.random() * availableDeck.length);
        while (used.has(idx2)) idx2 = Math.floor(Math.random() * availableDeck.length);
        used.add(idx2);

        const oppEval = evaluateHand([availableDeck[idx1], availableDeck[idx2], ...communityCards]);
        if (oppEval.score > heroEval.score) {
          heroIsBest = false;
          break;
        } else if (oppEval.score === heroEval.score) {
          isSplit = true;
        }
      }
    }

    if (heroIsBest) {
      if (isSplit) ties++;
      else heroWins++;
    } else {
      heroLosses++;
    }
  }

  const heroWinPct = (heroWins / iters) * 100;
  const tiePct = (ties / iters) * 100;
  const heroLossPct = (heroLosses / iters) * 100;

  return {
    heroWinPct: Number(heroWinPct.toFixed(1)),
    tiePct: Number(tiePct.toFixed(1)),
    heroLossPct: Number(heroLossPct.toFixed(1)),
    totalSimulations: iters,
    handProbabilities: [
      {
        category: heroEval.category,
        probability: 100,
      },
    ],
    outs: [],
    currentMadeHand,
  };
}

export function calculatePotOdds(
  potSize: number,
  callAmount: number,
  heroWinPct: number,
  tiePct: number = 0
): PotOddsCalculation {
  const safePot = Math.max(0, potSize);
  const safeCall = Math.max(0, callAmount);
  const totalPotAfterCall = safePot + safeCall;

  // Required Equity = Call / (Pot + Call)
  const requiredEquityPct =
    totalPotAfterCall > 0 ? (safeCall / totalPotAfterCall) * 100 : 0;

  // Hero total equity = Win% + (Tie% / 2)
  const heroEquityPct = heroWinPct + tiePct / 2;
  const evDifference = heroEquityPct - requiredEquityPct;

  let ratioStr = '0:1';
  if (safeCall > 0) {
    const r = (safePot / safeCall).toFixed(1);
    ratioStr = `${r}:1`;
  }

  let recommendation: PotOddsCalculation['recommendation'];
  if (heroEquityPct >= 75) {
    recommendation = 'DOMINATING';
  } else if (evDifference >= 10) {
    recommendation = 'STRONG CALL / RAISE';
  } else if (evDifference >= 0) {
    recommendation = 'PROFITABLE CALL (+EV)';
  } else if (evDifference >= -6) {
    recommendation = 'MARGINAL / POT ODDS CALL';
  } else {
    recommendation = 'FOLD (-EV)';
  }

  return {
    potSize: safePot,
    callAmount: safeCall,
    totalPotAfterCall,
    potOddsRatio: ratioStr,
    requiredEquityPct: Number(requiredEquityPct.toFixed(1)),
    heroEquityPct: Number(heroEquityPct.toFixed(1)),
    evDifference: Number(evDifference.toFixed(1)),
    recommendation,
  };
}
