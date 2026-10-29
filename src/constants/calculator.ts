export const CALCULATOR_TEXT = {
  badge: "Інтерактивний розрахунок",
  title: "Калькулятор депозиту для стрімерів",
  subtitle: "Дізнайтеся точний розмір рекомендованого банку, буфер ризику та точку беззбитковості для вашої кімнати.",
  inputs: {
    title: "Калькулятор стартового депозиту",
    description: "Оберіть параметри кімнати для автоматичного розрахунку захищеного банку.",
    gameLabel: "Тип ігрової дисципліни",
    games: [
      { id: "blackjack", label: "Блекджек (Blackjack Classic 3:2)" },
      { id: "roulette", label: "Європейська рулетка (European Roulette)" },
      { id: "baccarat", label: "Баккара (Baccarat Squeeze / Speed)" },
      { id: "poker", label: "Техаський холдем (Texas Hold'em P2P)" }
    ],
    minBetLabel: "Мін. ставка (USDT)",
    maxBetLabel: "Макс. ставка (USDT)",
    riskProfileLabel: "Профіль ризику банку",
    riskProfiles: [
      { id: "conservative", label: "Консервативний" },
      { id: "balanced", label: "Збалансований" },
      { id: "aggressive", label: "Агресивний" }
    ]
  },
  results: {
    badge: "Результат розрахунку",
    bankrollLabel: "Рекомендований банкрол ваулту:",
    currency: "USDT",
    bufferLabel: "Захисний буфер:",
    drawdownLabel: "Макс. теорет. просадка:",
    breakEvenLabel: "Точка беззбитковості:",
    breakEvenSuffix: "роздач",
    ctaButton: "Створити кімнату з цим банком"
  }
} as const;
