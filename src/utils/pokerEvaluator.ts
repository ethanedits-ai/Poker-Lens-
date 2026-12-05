import { Card, HandEvaluation, HandRankCategory, Rank, Suit, CardOut } from '../types/poker';

export const ALL_RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
export const ALL_SUITS: Suit[] = ['s', 'h', 'd', 'c'];

export const RANK_VALUES: Record<Rank, number> = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  'T': 10,
  'J': 11,
  'Q': 12,
  'K': 13,
  'A': 14,
};

export const RANK_NAMES: Record<Rank, string> = {
  '2': 'Deuces',
  '3': 'Threes',
  '4': 'Fours',
  '5': 'Fives',
  '6': 'Sixes',
  '7': 'Sevens',
  '8': 'Eights',
  '9': 'Nines',
  'T': 'Tens',
  'J': 'Jacks',
  'Q': 'Queens',
  'K': 'Kings',
  'A': 'Aces',
};

export const RANK_SINGULAR_NAMES: Record<Rank, string> = {
  '2': 'Two',
  '3': 'Three',
  '4': 'Four',
  '5': 'Five',
  '6': 'Six',
  '7': 'Seven',
  '8': 'Eight',
  '9': 'Nine',
  'T': 'Ten',
  'J': 'Jack',
  'Q': 'Queen',
  'K': 'King',
  'A': 'Ace',
};

export const SUIT_SYMBOLS: Record<Suit, string> = {
  s: '♠',
  h: '♥',
  d: '♦',
  c: '♣',
};

export const SUIT_NAMES: Record<Suit, string> = {
  s: 'Spades',
  h: 'Hearts',
  d: 'Diamonds',
  c: 'Clubs',
};

export function getFullDeck(): Card[] {
  const deck: Card[] = [];
  for (const s of ALL_SUITS) {
    for (const r of ALL_RANKS) {
      deck.push({ rank: r, suit: s });
    }
  }
  return deck;
}

export function cardKey(card: Card): string {
  return `${card.rank}${card.suit}`;
}

export function areCardsEqual(a: Card, b: Card): boolean {
  return a.rank === b.rank && a.suit === b.suit;
}

export function parseCard(cardStr: string): Card | null {
  if (!cardStr || cardStr.length < 2) return null;
  let r = cardStr.charAt(0).toUpperCase();
  if (r === '1' && cardStr.charAt(1) === '0') {
    r = 'T';
    cardStr = 'T' + cardStr.slice(2);
  }
  const s = cardStr.charAt(1).toLowerCase();
  if (ALL_RANKS.includes(r as Rank) && ALL_SUITS.includes(s as Suit)) {
    return { rank: r as Rank, suit: s as Suit };
  }
  return null;
}

// Helper to evaluate combinations of 5 from n cards (n=5, 6, or 7)
export function evaluateHand(cards: Card[]): HandEvaluation {
  if (cards.length < 5) {
    // If fewer than 5 cards, evaluate what's currently there (e.g. 2 hole cards)
    return evaluatePartialHand(cards);
  }

  const combinations = getCombinations(cards, 5);
  let bestScore = -1;
  let bestEval: HandEvaluation | null = null;

  for (const combo of combinations) {
    const currentEval = evaluateExact5Cards(combo);
    if (currentEval.score > bestScore) {
      bestScore = currentEval.score;
      bestEval = currentEval;
    }
  }

  return bestEval!;
}

function getCombinations<T>(arr: T[], k: number): T[][] {
  const result: T[][] = [];
  function backtrack(start: number, current: T[]) {
    if (current.length === k) {
      result.push([...current]);
      return;
    }
    for (let i = start; i < arr.length; i++) {
      current.push(arr[i]);
      backtrack(i + 1, current);
      current.pop();
    }
  }
  backtrack(0, []);
  return result;
}

function evaluateExact5Cards(cards: Card[]): HandEvaluation {
  // Sort descending by rank value
  const sorted = [...cards].sort((a, b) => RANK_VALUES[b.rank] - RANK_VALUES[a.rank]);
  const values = sorted.map((c) => RANK_VALUES[c.rank]);
  const isFlush = cards.every((c) => c.suit === cards[0].suit);

  // Check straight
  let isStraight = false;
  let straightHigh = 0;

  // Regular straight check
  if (
    values[0] - values[1] === 1 &&
    values[1] - values[2] === 1 &&
    values[2] - values[3] === 1 &&
    values[3] - values[4] === 1
  ) {
    isStraight = true;
    straightHigh = values[0];
  } else if (
    // Ace-low wheel straight: A-5-4-3-2
    values[0] === 14 &&
    values[1] === 5 &&
    values[2] === 4 &&
    values[3] === 3 &&
    values[4] === 2
  ) {
    isStraight = true;
    straightHigh = 5;
  }

  // Count rank frequencies
  const counts: Record<number, number> = {};
  for (const v of values) {
    counts[v] = (counts[v] || 0) + 1;
  }
  const freqPairs = Object.entries(counts)
    .map(([val, count]) => ({ val: Number(val), count }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return b.val - a.val;
    });

  // Category Multipliers:
  // 9: Straight Flush / Royal
  // 8: Four of a Kind
  // 7: Full House
  // 6: Flush
  // 5: Straight
  // 4: Three of a Kind
  // 3: Two Pair
  // 2: One Pair
  // 1: High Card

  // 1. Straight Flush / Royal Flush
  if (isFlush && isStraight) {
    const isRoyal = straightHigh === 14;
    const category: HandRankCategory = isRoyal ? 'Royal Flush' : 'Straight Flush';
    const score = 9000000 + straightHigh;
    const suitName = SUIT_NAMES[cards[0].suit];
    const description = isRoyal
      ? `Royal Flush of ${suitName}`
      : `Straight Flush, ${getRankFromVal(straightHigh)} High (${suitName})`;
    return { category, score, description, bestFiveCards: sorted };
  }

  // 2. Four of a Kind
  if (freqPairs[0].count === 4) {
    const quadVal = freqPairs[0].val;
    const kickerVal = freqPairs[1].val;
    const score = 8000000 + quadVal * 100 + kickerVal;
    return {
      category: 'Four of a Kind',
      score,
      description: `Four of a Kind, ${RANK_NAMES[getRankFromVal(quadVal)]}`,
      bestFiveCards: sorted,
    };
  }

  // 3. Full House
  if (freqPairs[0].count === 3 && freqPairs[1].count === 2) {
    const tripsVal = freqPairs[0].val;
    const pairVal = freqPairs[1].val;
    const score = 7000000 + tripsVal * 100 + pairVal;
    return {
      category: 'Full House',
      score,
      description: `Full House, ${RANK_NAMES[getRankFromVal(tripsVal)]} full of ${RANK_NAMES[getRankFromVal(pairVal)]}`,
      bestFiveCards: sorted,
    };
  }

  // 4. Flush
  if (isFlush) {
    const score =
      6000000 +
      values[0] * 10000 +
      values[1] * 1000 +
      values[2] * 100 +
      values[3] * 10 +
      values[4];
    return {
      category: 'Flush',
      score,
      description: `Flush, ${RANK_SINGULAR_NAMES[getRankFromVal(values[0])]} High`,
      bestFiveCards: sorted,
    };
  }

  // 5. Straight
  if (isStraight) {
    const score = 5000000 + straightHigh;
    return {
      category: 'Straight',
      score,
      description: `Straight, ${RANK_SINGULAR_NAMES[getRankFromVal(straightHigh)]} High`,
      bestFiveCards: sorted,
    };
  }

  // 6. Three of a Kind
  if (freqPairs[0].count === 3) {
    const tripsVal = freqPairs[0].val;
    const kickers = [freqPairs[1].val, freqPairs[2].val].sort((a, b) => b - a);
    const score = 4000000 + tripsVal * 1000 + kickers[0] * 10 + kickers[1];
    return {
      category: 'Three of a Kind',
      score,
      description: `Three of a Kind, ${RANK_NAMES[getRankFromVal(tripsVal)]}`,
      bestFiveCards: sorted,
    };
  }

  // 7. Two Pair
  if (freqPairs[0].count === 2 && freqPairs[1].count === 2) {
    const highPair = Math.max(freqPairs[0].val, freqPairs[1].val);
    const lowPair = Math.min(freqPairs[0].val, freqPairs[1].val);
    const kicker = freqPairs[2].val;
    const score = 3000000 + highPair * 1000 + lowPair * 50 + kicker;
    return {
      category: 'Two Pair',
      score,
      description: `Two Pair, ${RANK_NAMES[getRankFromVal(highPair)]} and ${RANK_NAMES[getRankFromVal(lowPair)]}`,
      bestFiveCards: sorted,
    };
  }

  // 8. One Pair
  if (freqPairs[0].count === 2) {
    const pairVal = freqPairs[0].val;
    const kickers = [freqPairs[1].val, freqPairs[2].val, freqPairs[3].val].sort((a, b) => b - a);
    const score = 2000000 + pairVal * 10000 + kickers[0] * 100 + kickers[1] * 10 + kickers[2];
    return {
      category: 'One Pair',
      score,
      description: `Pair of ${RANK_NAMES[getRankFromVal(pairVal)]}, ${RANK_SINGULAR_NAMES[getRankFromVal(kickers[0])]} Kicker`,
      bestFiveCards: sorted,
    };
  }

  // 9. High Card
  const score =
    1000000 +
    values[0] * 10000 +
    values[1] * 1000 +
    values[2] * 100 +
    values[3] * 10 +
    values[4];
  return {
    category: 'High Card',
    score,
    description: `High Card, ${RANK_SINGULAR_NAMES[getRankFromVal(values[0])]}`,
    bestFiveCards: sorted,
  };
}

function evaluatePartialHand(cards: Card[]): HandEvaluation {
  if (cards.length === 0) {
    return {
      category: 'High Card',
      score: 0,
      description: 'No cards selected',
      bestFiveCards: [],
    };
  }
  const sorted = [...cards].sort((a, b) => RANK_VALUES[b.rank] - RANK_VALUES[a.rank]);
  if (cards.length === 2) {
    if (cards[0].rank === cards[1].rank) {
      return {
        category: 'One Pair',
        score: 2000000 + RANK_VALUES[cards[0].rank] * 10000,
        description: `Pocket ${RANK_NAMES[cards[0].rank]}`,
        bestFiveCards: sorted,
      };
    }
    const isSuited = cards[0].suit === cards[1].suit;
    return {
      category: 'High Card',
      score: 1000000 + RANK_VALUES[sorted[0].rank] * 100 + RANK_VALUES[sorted[1].rank],
      description: `${RANK_SINGULAR_NAMES[sorted[0].rank]}-${RANK_SINGULAR_NAMES[sorted[1].rank]} ${isSuited ? 'Suited' : 'Offsuit'}`,
      bestFiveCards: sorted,
    };
  }

  // 3 or 4 cards evaluation
  const counts: Record<number, number> = {};
  for (const c of sorted) {
    const v = RANK_VALUES[c.rank];
    counts[v] = (counts[v] || 0) + 1;
  }
  const hasTrips = Object.values(counts).some((c) => c >= 3);
  const pairCount = Object.values(counts).filter((c) => c === 2).length;

  if (hasTrips) {
    return {
      category: 'Three of a Kind',
      score: 4000000,
      description: 'Three of a Kind made',
      bestFiveCards: sorted,
    };
  }
  if (pairCount >= 2) {
    return {
      category: 'Two Pair',
      score: 3000000,
      description: 'Two Pair made',
      bestFiveCards: sorted,
    };
  }
  if (pairCount === 1) {
    return {
      category: 'One Pair',
      score: 2000000,
      description: 'One Pair made',
      bestFiveCards: sorted,
    };
  }

  return {
    category: 'High Card',
    score: 1000000 + RANK_VALUES[sorted[0].rank],
    description: `High Card ${RANK_SINGULAR_NAMES[sorted[0].rank]}`,
    bestFiveCards: sorted,
  };
}

export function getRankFromVal(val: number): Rank {
  const entry = Object.entries(RANK_VALUES).find(([, v]) => v === val);
  return (entry ? entry[0] : '2') as Rank;
}

// Find all single card outs for the hero on Flop or Turn
export function calculateDirectOuts(heroCards: Card[], communityCards: Card[]): CardOut[] {
  if (heroCards.length !== 2 || (communityCards.length !== 3 && communityCards.length !== 4)) {
    return [];
  }

  const currentHand = [...heroCards, ...communityCards];
  const currentEval = evaluateHand(currentHand);
  const knownCardKeys = new Set(currentHand.map(cardKey));
  const fullDeck = getFullDeck();
  const remainingDeck = fullDeck.filter((c) => !knownCardKeys.has(cardKey(c)));

  const outs: CardOut[] = [];

  for (const card of remainingDeck) {
    const nextHand = [...currentHand, card];
    const nextEval = evaluateHand(nextHand);

    // If next evaluation produces a strictly higher rank category or notable upgrade
    if (getCategoryRank(nextEval.category) > getCategoryRank(currentEval.category)) {
      outs.push({
        card,
        targetCategory: nextEval.category,
        description: `Makes ${nextEval.category} (${nextEval.description})`,
      });
    }
  }

  return outs;
}

export function getCategoryRank(category: HandRankCategory): number {
  switch (category) {
    case 'Royal Flush':
      return 10;
    case 'Straight Flush':
      return 9;
    case 'Four of a Kind':
      return 8;
    case 'Full House':
      return 7;
    case 'Flush':
      return 6;
    case 'Straight':
      return 5;
    case 'Three of a Kind':
      return 4;
    case 'Two Pair':
      return 3;
    case 'One Pair':
      return 2;
    case 'High Card':
    default:
      return 1;
  }
}
