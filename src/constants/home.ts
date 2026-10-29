export interface LiveRoomCard {
  id: string;
  badgeLive: string;
  badgeCv: string;
  icon: string;
  title: string;
  dealerNote: string;
  bankrollLabel: string;
  bankrollStatus: string;
  isWarning?: boolean;
}

export const HOME_PAGE_TEXT = {
  hero: {
    badge: "Computer Vision Provably Fair",
    titlePrefix: "Чесний live-геймінг із власним банкролом та ",
    titleHighlight: "грою без криптобар’єрів",
    subtitle: "DealerDAO поєднує пряму відеотрансляцію роздач із нейромережевим контролем карт (Computer Vision) та ізольованими MPC-ваултами. Створюйте авторські стрім-кімнати або робіть ставки з миттєвим поповненням карткою чи Apple Pay.",
    ctaPrimary: "Розрахувати депозит і створити кімнату",
    ctaSecondary: "Обрати live-кімнату для гри →"
  },
  liveRooms: {
    badgeCount: "4 кімнати у прямому ефірі",
    title: "Верифіковані live-ігри онлайн",
    subtitle: "Кожна кімната фінансується власним банкролом дилера в USDT та перевіряється Computer Vision.",
    rooms: [
      {
        id: "room-1",
        badgeLive: "Live",
        badgeCv: "CV 99.8%",
        icon: "🃏",
        title: "Blackjack Classic VIP",
        dealerNote: "Дилер Marcus · 3:2 виплата",
        bankrollLabel: "Здоров'я банку:",
        bankrollStatus: "100% (Healthy)"
      },
      {
        id: "room-2",
        badgeLive: "Live",
        badgeCv: "CV 99.4%",
        icon: "🎡",
        title: "European Roulette",
        dealerNote: "Дилер Elena · Single Zero",
        bankrollLabel: "Здоров'я банку:",
        bankrollStatus: "98% (Healthy)"
      },
      {
        id: "room-3",
        badgeLive: "Live",
        badgeCv: "CV 99.9%",
        icon: "🎴",
        title: "Baccarat Squeeze",
        dealerNote: "Дилер Tom · 0.95 Banker",
        bankrollLabel: "Здоров'я банку:",
        bankrollStatus: "Warning (84%)",
        isWarning: true
      },
      {
        id: "room-4",
        badgeLive: "Live",
        badgeCv: "CV 99.7%",
        icon: "♠️",
        title: "Texas Hold'em P2P",
        dealerNote: "Дилер Alex · No-Limit",
        bankrollLabel: "Здоров'я банку:",
        bankrollStatus: "100% (Healthy)"
      }
    ] as LiveRoomCard[]
  },
  security: {
    title: "Архітектура довіри та безпеки",
    subtitle: "Кожна роздача прозора, кожен депозит ізольований.",
    pillars: [
      {
        icon: "🔐",
        title: "Ізольовані MPC-ваулти",
        description: "Кожна кімната має окремий смарт-контракт ваулту. Кошти дилера ніколи не змішуються з капіталом платформи."
      },
      {
        icon: "👁️",
        title: "Computer Vision контроль",
        description: "Нейромережа зчитує карти прямо на сукні столу з confidence score > 98%, а результат роздачі фіксується у блокчейні."
      },
      {
        icon: "🛡️",
        title: "AML-скринінг Chainalysis",
        description: "Постійний ончейн-моніторинг захищає ваулти від брудних коштів та мікшерів. Деталі у нашій Політиці AML/KYC."
      }
    ]
  }
} as const;
