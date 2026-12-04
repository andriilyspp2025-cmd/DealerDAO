export const riskProfileKeys = {
  conservative: 'calcRiskConservative',
  balanced: 'calcRiskBalanced',
  aggressive: 'calcRiskAggressive',
} as const;

export const CALCULATOR_TEXT = {
  badge: "Interactive estimate",
  title: "Streamer deposit calculator",
  subtitle: "Learn the exact recommended bankroll, risk buffer and break-even point for your room.",
  inputs: {
    title: "Starting deposit calculator",
    description: "Choose your room parameters for an automatic protected-bankroll estimate.",
    gameLabel: "Game type",
    games: [
      { id: "blackjack", label: "Blackjack (Blackjack Classic 3:2)" },
      { id: "roulette", label: "European Roulette (European Roulette)" },
      { id: "baccarat", label: "Baccarat (Baccarat Squeeze / Speed)" },
      { id: "poker", label: "Texas Hold'em (Texas Hold'em P2P)" }
    ],
    minBetLabel: "Min. bet (USDT)",
    maxBetLabel: "Max. bet (USDT)",
    riskProfileLabel: "Bankroll risk profile",
    riskProfiles: [
      { id: "conservative", label: "Conservative" },
      { id: "balanced", label: "Balanced" },
      { id: "aggressive", label: "Aggressive" }
    ]
  },
  results: {
    badge: "Calculation result",
    bankrollLabel: "Recommended vault bankroll:",
    currency: "USDT",
    bufferLabel: "Risk buffer:",
    drawdownLabel: "Max. theoretical drawdown:",
    breakEvenLabel: "Break-even point:",
    breakEvenSuffix: "hands",
    ctaButton: "Create a room with this bankroll"
  }
} as const;
