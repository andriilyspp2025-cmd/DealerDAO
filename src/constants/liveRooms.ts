import { MIN_WAGER_USDT } from '../lib/limits';

export type HealthStatus = 'healthy' | 'watch' | 'low';
export type GameType = 'blackjack' | 'roulette' | 'baccarat' | 'poker';

export interface LiveRoom {
  id: string;
  title: string;
  gameType: GameType;
  gameLabel: string;
  dealerName: string;
  icon: string;
  cvScore: string;
  health: { status: HealthStatus; pct: number };
  bankrollUsdt: number;
  minBet: number;
  maxBet: number;
}

export const HEALTH_STATUS_LABELS: Record<HealthStatus, string> = {
  healthy: 'Healthy',
  watch: 'Watch',
  low: 'Low'
};

export const GAME_TYPE_LABELS: Record<GameType, string> = {
  blackjack: 'Blackjack',
  roulette: 'Roulette',
  baccarat: 'Baccarat',
  poker: 'Poker'
};

export const LIVE_ROOMS: LiveRoom[] = [
  {
    id: 'blackjack-vip',
    title: 'Blackjack · High stakes',
    gameType: 'blackjack',
    gameLabel: 'Blackjack',
    dealerName: 'Dealer Marcus',
    icon: '🃏',
    cvScore: 'CV 99.8%',
    health: { status: 'healthy', pct: 100 },
    bankrollUsdt: 25000,
    minBet: MIN_WAGER_USDT,
    maxBet: 500
  },
  {
    id: 'roulette-european',
    title: 'European Roulette',
    gameType: 'roulette',
    gameLabel: 'Roulette',
    dealerName: 'Dealer Elena',
    icon: '🎡',
    cvScore: 'CV 99.4%',
    health: { status: 'healthy', pct: 98 },
    bankrollUsdt: 12000,
    minBet: MIN_WAGER_USDT,
    maxBet: 200
  },
  {
    id: 'baccarat-squeeze',
    title: 'Baccarat Squeeze',
    gameType: 'baccarat',
    gameLabel: 'Baccarat',
    dealerName: 'Dealer Tom',
    icon: '🎴',
    cvScore: 'CV 99.9%',
    health: { status: 'watch', pct: 62 },
    bankrollUsdt: 8000,
    minBet: MIN_WAGER_USDT,
    maxBet: 250
  },
  {
    id: 'holdem-nolimit',
    title: "Texas Hold'em · No-Limit",
    gameType: 'poker',
    gameLabel: 'Poker',
    dealerName: 'Dealer Alex',
    icon: '♠️',
    cvScore: 'CV 99.7%',
    health: { status: 'healthy', pct: 100 },
    bankrollUsdt: 40000,
    minBet: MIN_WAGER_USDT,
    maxBet: 1000
  },
  {
    id: 'blackjack-classic',
    title: 'Blackjack Classic · Low stakes',
    gameType: 'blackjack',
    gameLabel: 'Blackjack',
    dealerName: 'Dealer Dmytro',
    icon: '🂡',
    cvScore: 'CV 99.6%',
    health: { status: 'low', pct: 28 },
    bankrollUsdt: 3500,
    minBet: MIN_WAGER_USDT,
    maxBet: 50
  },
  {
    id: 'roulette-speed',
    title: 'Speed Roulette · Turbo',
    gameType: 'roulette',
    gameLabel: 'Roulette',
    dealerName: 'Dealer Solomiya',
    icon: '🎯',
    cvScore: 'CV 99.2%',
    health: { status: 'healthy', pct: 95 },
    bankrollUsdt: 9500,
    minBet: MIN_WAGER_USDT,
    maxBet: 100
  }
];

export const LIVE_ROOMS_PAGE_TEXT = {
  badge: 'Live rooms',
  title: 'Verified rooms streaming live',
  subtitle: 'Choose a room by bankroll, bet limits and bankroll health status. Every deal is verified by Computer Vision in real time.',
  searchPlaceholder: 'Search by game or dealer…',
  filters: {
    all: 'All games',
    blackjack: 'Blackjack',
    roulette: 'Roulette',
    baccarat: 'Baccarat',
    poker: 'Poker'
  },
  emptyTitle: 'Nothing found',
  emptySubtitle: 'Try changing your query or game type — new rooms appear every day.'
} as const;

export const ROOM_DETAIL_TEXT = {
  breadcrumb: {
    home: 'Home',
    rooms: 'Live rooms'
  },
  hero: {
    liveBadge: 'Live now',
    ctaPrimary: 'Watch stream',
    ctaSecondary: 'Verify a deal',
    stats: {
      bankroll: 'Room bankroll',
      limits: 'Bet limits',
      cv: 'CV accuracy'
    }
  },
  liveTable: {
    badge: 'Live table',
    title: 'The table, streaming live',
    subtitle: 'A video stream with Computer Vision card recognition — every deal is recorded with a cryptographic hash.',
    streamPlaceholder: 'LIVE STREAM',
    lastHandTitle: 'Last verified hand',
    lastHand: {
      cardsLabel: 'Cards on table',
      cardsValue: 'A♠ K♥ 9♦ · 20 vs 19',
      resultLabel: 'Result',
      resultValue: 'Player wins ×2',
      hashLabel: 'Hand hash (SHA-256)',
      confidenceLabel: 'CV confidence',
      confidenceValue: '99.98%',
      timeLabel: 'Recorded',
      timeValue: '12 seconds ago'
    },
    verifyButton: 'Verify this hand',
    seedNote: 'Provably Fair: the server seed is embedded in the hand hash and published once the hand completes.'
  },
  verified: {
    badge: 'Provably Fair',
    title: 'Why this room can be trusted',
    subtitle: 'Three independent layers of verification for every room.',
    pillars: [
      {
        iconUrl: '/assets/Icons/icon-security.svg',
        title: 'Real-time Computer Vision',
        description: 'The neural network recognises the cards directly from the table felt and cross-checks the result reported by the dealer.'
      },
      {
        iconUrl: '/assets/Icons/icon-analytics-bankroll.svg',
        title: 'Every hand verifiable',
        description: 'The hand hash, server seed and CV log are available to the player immediately after the round ends.'
      },
      {
        iconUrl: '/assets/Icons/icon-mpc-vault.svg',
        title: 'Isolated bankroll',
        description: 'Room funds are locked in a separate MPC vault — the platform cannot move or swap them.'
      }
    ]
  },
  faq: {
    badge: 'About this room',
    title: 'Common questions about this room',
    items: [
      {
        q: 'What do the Healthy / Watch / Low bankroll statuses mean?',
        a: 'It is a health indicator of the room’s bankroll. Healthy — the buffer covers more than 80% of a possible drawdown, Watch — 40–80%, Low — below 40%. Rooms with the Low status receive a liquidity credit or get suspended.'
      },
      {
        q: 'How do I verify the fairness of a specific hand?',
        a: 'Click “Verify this hand” — you will receive the hand hash, server seed and the card recognition log. You can compute the hash yourself and compare it with the result.'
      },
      {
        q: 'How fast are winnings paid out?',
        a: 'Winnings are credited to your balance right after Computer Vision verifies the hand — usually within 5 seconds of the round ending.'
      }
    ]
  },
  backToRooms: '← All live rooms'
} as const;
