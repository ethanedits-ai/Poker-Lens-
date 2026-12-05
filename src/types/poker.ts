export type Suit = 's' | 'h' | 'd' | 'c'; // spades, hearts, diamonds, clubs
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'T' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  rank: Rank;
  suit: Suit;
}

export type HandRankCategory =
  | 'High Card'
  | 'One Pair'
  | 'Two Pair'
  | 'Three of a Kind'
  | 'Straight'
  | 'Flush'
  | 'Full House'
  | 'Four of a Kind'
  | 'Straight Flush'
  | 'Royal Flush';

export interface HandEvaluation {
  category: HandRankCategory;
  score: number;
  description: string;
  bestFiveCards: Card[];
}

export interface SimulationResult {
  heroWinPct: number;
  tiePct: number;
  heroLossPct: number;
  totalSimulations: number;
  handProbabilities: {
    category: HandRankCategory;
    probability: number;
  }[];
  outs: CardOut[];
  currentMadeHand: HandEvaluation | null;
}

export interface CardOut {
  card: Card;
  targetCategory: HandRankCategory;
  description: string;
}

export interface DetectedCard {
  rank: Rank;
  suit: Suit;
  confidence: number;
  suggestedRole?: 'hole' | 'community' | 'other';
  label?: string;
  box_2d?: [number, number, number, number];
}

export interface ScanApiResponse {
  detectedCards: DetectedCard[];
  summary?: string;
  error?: string;
}

export interface PotOddsCalculation {
  potSize: number;
  callAmount: number;
  totalPotAfterCall: number;
  potOddsRatio: string;
  requiredEquityPct: number;
  heroEquityPct: number;
  evDifference: number; // positive = profitable call (+EV)
  recommendation: 'STRONG CALL / RAISE' | 'PROFITABLE CALL (+EV)' | 'MARGINAL / POT ODDS CALL' | 'FOLD (-EV)' | 'DOMINATING';
}

export interface SavedHandRecord {
  id: string;
  timestamp: number;
  heroCards: Card[];
  communityCards: Card[];
  opponentsCount: number;
  heroWinPct: number;
  madeHand: string;
  notes?: string;
}
