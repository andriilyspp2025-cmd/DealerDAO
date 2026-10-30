export const DEALER_CALC_TEXT = {
  sliders: {
    title: "Dealer income potential calculator",
    description: "Configure your future room and see estimated payouts.",
    hoursLabel: "Streaming hours per day:",
    hoursUnit: "h",
    hoursSteps: ["1 h", "6 h", "12 h"],
    playersLabel: "Average number of players at the table:",
    playersUnit: "players",
    playersSteps: ["1 player", "4 players", "7 players (Full Ring)"],
    betLabel: "Average bet per round:",
    betUnit: "USDT",
    betSteps: ["5 USDT", "100 USDT", "200 USDT"]
  },
  earnings: {
    badge: "Projected dealer income",
    monthlySuffix: "USDT / month",
    dailyPrefix: "Approximately",
    dailySuffix: "USDT per shift",
    turnoverLabel: "Daily table turnover:",
    shareLabel: "Dealer share:",
    shareValue: "90% of the table GGR",
    ctaButton: "Submit the dealer application →"
  }
} as const;
