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
    usStatesDisclaimer: "State laws change. This list is informational, and you are responsible for checking local law.",
    authSignInTitle: "Sign in",
    authSignUpTitle: "Create account",
    authIdentifierLabel: "Email or nickname",
    authIdentifierPlaceholder: "you@example.com or nickname",
    authEmailLabel: "Email",
    authEmailPlaceholder: "you@example.com",
    authPasswordLabel: "Password",
    authPasswordPlaceholder: "At least 10 characters",
    authPasswordHint: "At least 10 characters",
    authStrengthWeak: "Weak",
    authStrengthMedium: "Okay",
    authStrengthStrong: "Strong",
    authSignInButton: "Sign in",
    authSignUpButton: "Create account",
    authMagicLinkButton: "Send magic link",
    authMagicLinkSent: "Check your email — we sent you a magic link.",
    authMagicLinkHint: "No password needed — we will email you a secure sign-in link.",
    authNoAccount: "No account yet?",
    authHaveAccount: "Already have an account?",
    authSignUpLink: "Create one",
    authSignInLink: "Sign in",
    authCheckEmailTitle: "Confirm your email",
    authCheckEmailBody: "We sent a confirmation link to {email}. Confirm it to activate your account and sign in.",
    authResendButton: "Resend email",
    authResendCooldown: "Resend in {s}s",
    authResendSent: "Email sent again — check your inbox.",
    authNicknameLabel: "Nickname",
    authNicknameAvailable: "Available",
    authNicknameChecking: "Checking…",
    authNicknameTaken: "This nickname is already taken.",
    authNicknameUnknown: "Could not check availability, try again.",
    authNicknameInvalid: "3–20 characters: letters, digits, underscore.",
    authCountryLabel: "Country of residence",
    authCountrySearchPlaceholder: "Search country…",
    authStateLabel: "US state",
    authCountryBlocked: "Registration is not available in your country.",
    authErrorInvalidCredentials: "Incorrect email/nickname or password.",
    authErrorEmailNotConfirmed: "Please confirm your email before signing in.",
    authErrorRateLimit: "Too many attempts. Try again in a moment.",
    authErrorPasswordWeak: "Password is too weak. Use at least 10 characters.",
    authErrorGeneric: "Something went wrong. Please try again.",
    authErrorNotConfigured: "Authentication is not configured. Set the Supabase environment variables.",
    authGoogle: "Continue with Google",
    authApple: "Continue with Apple",
    authWeb3: "Web3 wallet",
    authComingSoon: "Coming soon",
    authPasswordStrength: "Password strength",
    termsCheckbox18: "I confirm I am 18+ years old and I agree to the",
    authOrDivider: "or",
    dealerSignInRequired: "Sign in to submit a dealer application."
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
    usStatesDisclaimer: "Закони штатів змінюються. Цей список є інформаційним, і ви самостійно відповідаєте за перевірку місцевого законодавства.",
    authSignInTitle: "Увійти",
    authSignUpTitle: "Створити акаунт",
    authIdentifierLabel: "Email або нікнейм",
    authIdentifierPlaceholder: "you@example.com або нікнейм",
    authEmailLabel: "Email",
    authEmailPlaceholder: "you@example.com",
    authPasswordLabel: "Пароль",
    authPasswordPlaceholder: "Щонайменше 10 символів",
    authPasswordHint: "Щонайменше 10 символів",
    authStrengthWeak: "Слабкий",
    authStrengthMedium: "Нормальний",
    authStrengthStrong: "Надійний",
    authSignInButton: "Увійти",
    authSignUpButton: "Створити акаунт",
    authMagicLinkButton: "Надіслати магічне посилання",
    authMagicLinkSent: "Перевірте пошту — ми надіслали вам магічне посилання.",
    authMagicLinkHint: "Пароль не потрібен — ми надішлемо вам безпечне посилання для входу.",
    authNoAccount: "Ще немає акаунта?",
    authHaveAccount: "Вже є акаунт?",
    authSignUpLink: "Створити",
    authSignInLink: "Увійти",
    authCheckEmailTitle: "Підтвердьте вашу пошту",
    authCheckEmailBody: "Ми надіслали посилання для підтвердження на {email}. Підтвердьте його, щоб активувати акаунт і увійти.",
    authResendButton: "Надіслати ще раз",
    authResendCooldown: "Повторно через {s} с",
    authResendSent: "Лист надіслано ще раз — перевірте вхідні.",
    authNicknameLabel: "Нікнейм",
    authNicknameAvailable: "Вільний",
    authNicknameChecking: "Перевірка…",
    authNicknameTaken: "Цей нікнейм уже зайнятий.",
    authNicknameUnknown: "Не вдалося перевірити доступність, спробуйте ще раз.",
    authNicknameInvalid: "3–20 символів: літери, цифри, нижнє підкреслення.",
    authCountryLabel: "Країна проживання",
    authCountrySearchPlaceholder: "Пошук країни…",
    authStateLabel: "Штат США",
    authCountryBlocked: "Реєстрація недоступна у вашій країні.",
    authErrorInvalidCredentials: "Невірний email/нікнейм або пароль.",
    authErrorEmailNotConfirmed: "Спершу підтвердьте вашу пошту.",
    authErrorRateLimit: "Забагато спроб. Спробуйте за хвилину.",
    authErrorPasswordWeak: "Пароль занадто слабкий. Використайте щонайменше 10 символів.",
    authErrorGeneric: "Щось пішло не так. Спробуйте ще раз.",
    authErrorNotConfigured: "Аутентифікація не налаштована. Налаштуйте змінні середовища Supabase.",
    authGoogle: "Увійти через Google",
    authApple: "Увійти через Apple",
    authWeb3: "Web3-гаманець",
    authComingSoon: "Незабаром",
    authPasswordStrength: "Надійність пароля",
    termsCheckbox18: "Я підтверджую, що мені 18+ років, і погоджуюся з",
    authOrDivider: "або",
    dealerSignInRequired: "Увійдіть, щоб подати заявку дилера."
  }
};

export type TranslationKey = keyof typeof translations['en'];

export type TranslationKey = keyof typeof translations['en'];

function createLangStore() {
  const initial: Language = typeof window !== 'undefined'
    ? ((localStorage.getItem(STORAGE_KEY) as Language) === 'uk' ? 'uk' : 'en')
    : 'en';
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
