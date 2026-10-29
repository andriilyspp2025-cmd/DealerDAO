export const DEALER_CALC_TEXT = {
  sliders: {
    title: "Калькулятор потенційного доходу дилера",
    description: "Налаштуйте параметри своєї майбутньої кімнати та перегляньте орієнтовні виплати.",
    hoursLabel: "Тривалість стріму на день:",
    hoursUnit: "год.",
    hoursSteps: ["1 год", "6 год", "12 год"],
    playersLabel: "Середня кількість гравців за столом:",
    playersUnit: "гравців",
    playersSteps: ["1 гравець", "4 гравці", "7 гравців (Full Ring)"],
    betLabel: "Середня ставка за раунд:",
    betUnit: "USDT",
    betSteps: ["5 USDT", "100 USDT", "200 USDT"]
  },
  earnings: {
    badge: "Прогнозований дохід дилера",
    monthlySuffix: "USDT / міс",
    dailyPrefix: "Орієнтовно",
    dailySuffix: "USDT за зміну",
    turnoverLabel: "Денний оборот столу:",
    shareLabel: "Частка дилера:",
    shareValue: "90% від GGR столу",
    ctaButton: "Подати анкету дилера →"
  }
} as const;
