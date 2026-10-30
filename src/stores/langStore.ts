import { writable, derived } from 'svelte/store';

export type Language = 'uk' | 'en';

const STORAGE_KEY = 'dealerdao_lang';

export const translations = {
  en: {
    pageTitle: "DealerDAO — Decentralized Live Streaming Gaming",
    navLiveRooms: "Live rooms",
    navHowItWorks: "How it works",
    navSecurity: "Security",
    navAbout: "About us",
    navForDealers: "For dealers",
    navSignIn: "Sign in / Register",
    navDeposit: "Deposit",
    menuSecurityCenter: "Security center",
    menuLogout: "Log out",
    mobileLimits: "Limits",
    footerFaq: "FAQ",
    footerContact: "Contact",
    footerLegal: "Legal & Trust",
    footerTerms: "Terms of Service",
    footerPrivacy: "Privacy Policy",
    footerAmlPolicy: "AML / KYC Policy",
    footerResponsible: "Responsible Gaming",
    footerDealerAgreement: "Dealer Agreement",
    footerCookies: "Cookie Policy",
    badgeLive: "Live",
    badgeVerified: "CV-Verified",
    bankrollHealth: "Bankroll health",
    searchPlaceholder: "Search by game or dealer…",
    filterAll: "All games",
    filterBlackjack: "Blackjack",
    filterRoulette: "Roulette",
    filterBaccarat: "Baccarat",
    filterPoker: "Poker",
    emptyTitle: "Nothing found",
    emptySubtitle: "Try changing your query or game type — new rooms appear every day.",
    calcInputsTitle: "Starting deposit calculator",
    calcInputsDesc: "Choose your room parameters for an automatic protected-bankroll estimate.",
    calcGameLabel: "Game type",
    calcGameBlackjack: "Blackjack (Blackjack Classic 3:2)",
    calcGameRoulette: "European Roulette (European Roulette)",
    calcGameBaccarat: "Baccarat (Baccarat Squeeze / Speed)",
    calcGamePoker: "Texas Hold'em (Texas Hold'em P2P)",
    calcMinBetLabel: "Min. bet (USDT)",
    calcMaxBetLabel: "Max. bet (USDT)",
    calcRiskProfileLabel: "Bankroll risk profile",
    calcRiskConservative: "Conservative",
    calcRiskBalanced: "Balanced",
    calcRiskAggressive: "Aggressive",
    calcResultBadge: "Calculation result",
    calcBankrollLabel: "Recommended vault bankroll:",
    calcBufferLabel: "Risk buffer:",
    calcDrawdownLabel: "Max. theoretical drawdown:",
    calcBreakEvenLabel: "Break-even point:",
    calcBreakEvenSuffix: "hands",
    calcCtaButton: "Create a room with this bankroll",
    dealerStepOf: "Step {current} of {total}",
    dealerSuccessTitle: "Application submitted successfully!",
    dealerSuccessDesc: "Thank you, {name}! The platform compliance officer will review your application and test results within 24 hours. A notification will be sent to {email}.",
    dealerHomeButton: "Back to home",
    depositSuccessAlert: "Successfully initiated a ${amount} USD top-up via the payment gateway.",
    langUa: "Українська",
    langEn: "English",
    andWord: "and",
    termsLinkLabel: "Platform Terms",
    privacyLinkLabel: "Privacy Policy",
    responsibleLinkLabel: "Responsible Gaming",
    sbAuthTitle: "Sign in with email",
    sbAuthEmailLabel: "Email",
    sbAuthEmailPlaceholder: "you@example.com",
    sbAuthPasswordLabel: "Password",
    sbAuthPasswordPlaceholder: "••••••••",
    sbAuthSignIn: "Sign in",
    sbAuthMagicLink: "Send magic link",
    sbAuthMagicLinkSent: "Check your email — we sent you a magic link.",
    sbAuthErrorInvalid: "Enter a valid email and a password of at least 6 characters.",
    sbAuthMockNote: "Demo mode: Supabase is not configured, so a local session will be created.",
    usStatesAllowed: "Allowed",
    usStatesNotAllowed: "Not allowed",
    usStatesLastVerifiedLabel: "Last verified:",
    usStatesDisclaimer: "State laws change. This list is informational, and you are responsible for checking local law."
  },
  uk: {
    pageTitle: "DealerDAO — децентралізований live-геймінг",
    navLiveRooms: "Лайв-кімнати",
    navHowItWorks: "Як це працює",
    navSecurity: "Безпека",
    navAbout: "Про нас",
    navForDealers: "Дилерам",
    navSignIn: "Увійти / Реєстрація",
    navDeposit: "Внести депозит",
    menuSecurityCenter: "Центр безпеки",
    menuLogout: "Вийти",
    mobileLimits: "Ліміти",
    footerFaq: "FAQ",
    footerContact: "Контакти",
    footerLegal: "Правова інформація",
    footerTerms: "Умови використання",
    footerPrivacy: "Політика конфіденційності",
    footerAmlPolicy: "Політика AML / KYC",
    footerResponsible: "Відповідальна гра",
    footerDealerAgreement: "Угода Ділера",
    footerCookies: "Політика Cookie",
    badgeLive: "Наживо",
    badgeVerified: "CV-Верифіковано",
    bankrollHealth: "Здоров'я банкролу",
    searchPlaceholder: "Пошук за грою або дилером…",
    filterAll: "Усі ігри",
    filterBlackjack: "Блекджек",
    filterRoulette: "Рулетка",
    filterBaccarat: "Баккара",
    filterPoker: "Покер",
    emptyTitle: "Нічого не знайдено",
    emptySubtitle: "Спробуйте змінити запит або тип гри — нові кімнати зʼявляються щодня.",
    calcInputsTitle: "Калькулятор стартового депозиту",
    calcInputsDesc: "Оберіть параметри кімнати для автоматичного розрахунку захищеного банку.",
    calcGameLabel: "Тип ігрової дисципліни",
    calcGameBlackjack: "Блекджек (Blackjack Classic 3:2)",
    calcGameRoulette: "Європейська рулетка (European Roulette)",
    calcGameBaccarat: "Баккара (Baccarat Squeeze / Speed)",
    calcGamePoker: "Техаський холдем (Texas Hold'em P2P)",
    calcMinBetLabel: "Мін. ставка (USDT)",
    calcMaxBetLabel: "Макс. ставка (USDT)",
    calcRiskProfileLabel: "Профіль ризику банку",
    calcRiskConservative: "Консервативний",
    calcRiskBalanced: "Збалансований",
    calcRiskAggressive: "Агресивний",
    calcResultBadge: "Результат розрахунку",
    calcBankrollLabel: "Рекомендований банкрол ваулту:",
    calcBufferLabel: "Захисний буфер:",
    calcDrawdownLabel: "Макс. теорет. просадка:",
    calcBreakEvenLabel: "Точка беззбитковості:",
    calcBreakEvenSuffix: "роздач",
    calcCtaButton: "Створити кімнату з цим банком",
    dealerStepOf: "Крок {current} з {total}",
    dealerSuccessTitle: "Заявку успішно надіслано!",
    dealerSuccessDesc: "Дякуємо, {name}! Комплаєнс-офіцер платформи розгляне вашу анкету та результати тесту протягом 24 годин. Сповіщення надійде на {email}.",
    dealerHomeButton: "Повернутися на головну",
    depositSuccessAlert: "Успішно ініційовано поповнення на ${amount} USD через платіжний шлюз.",
    langUa: "Українська",
    langEn: "English",
    andWord: "та",
    termsLinkLabel: "Умовами платформи",
    privacyLinkLabel: "Політикою конфіденційності",
    responsibleLinkLabel: "Відповідальною грою",
    sbAuthTitle: "Вхід через email",
    sbAuthEmailLabel: "Email",
    sbAuthEmailPlaceholder: "you@example.com",
    sbAuthPasswordLabel: "Пароль",
    sbAuthPasswordPlaceholder: "••••••••",
    sbAuthSignIn: "Увійти",
    sbAuthMagicLink: "Надіслати магічне посилання",
    sbAuthMagicLinkSent: "Перевірте пошту — ми надіслали вам магічне посилання.",
    sbAuthErrorInvalid: "Введіть дійсний email та пароль щонайменше з 6 символів.",
    sbAuthMockNote: "Демо-режим: Supabase не налаштовано, тому буде створено локальну сесію.",
    usStatesAllowed: "Дозволено",
    usStatesNotAllowed: "Заборонено",
    usStatesLastVerifiedLabel: "Остання перевірка:",
    usStatesDisclaimer: "Закони штатів змінюються. Цей список є інформаційним, і ви самостійно відповідаєте за перевірку місцевого законодавства."
  }
};

export type TranslationKey = keyof typeof translations['en'];

function createLangStore() {
  const initial: Language = typeof window !== 'undefined'
    ? ((localStorage.getItem(STORAGE_KEY) as Language) === 'uk' ? 'uk' : 'en')
    : 'en';

  const { subscribe, set } = writable<Language>(initial);

  if (typeof window !== 'undefined') {
    // Синхронізація між кількома екземплярами модуля (окремі Vite-чанки островів):
    // подія langchange + storage-подія (інші вкладки) оновлюють кожен store.
    window.addEventListener('dealerdao:langchange', (event) => {
      set((event as CustomEvent<Language>).detail === 'uk' ? 'uk' : 'en');
    });
    window.addEventListener('storage', (event) => {
      if (event.key === STORAGE_KEY) {
        set(event.newValue === 'uk' ? 'uk' : 'en');
      }
    });
  }

  return {
    subscribe,
    setLang: (lang: Language) => {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, lang);
        document.documentElement.lang = lang === 'en' ? 'en' : 'uk';
        window.dispatchEvent(new CustomEvent<Language>('dealerdao:langchange', { detail: lang }));
      }
      set(lang);
    }
  };
}

export const currentLang = createLangStore();

// EN — базовий та fallback: відсутній ключ ніколи не повертає український текст.
export const t = derived(currentLang, ($lang) => (
  key: TranslationKey,
  params?: Record<string, string | number>
) => {
  let str = translations[$lang][key] || translations['en'][key] || key;
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      str = str.replaceAll(`{${name}}`, String(value));
    }
  }
  return str;
});
