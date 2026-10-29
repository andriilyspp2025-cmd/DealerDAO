import { writable, derived } from 'svelte/store';

export type Language = 'uk' | 'en';

const STORAGE_KEY = 'dealerdao_lang';

export const translations = {
  uk: {
    pageTitle: "DealerDAO — децентралізований live-геймінг",
    navLiveRooms: "Лайв-кімнати",
    navHowItWorks: "Як це працює",
    navSecurity: "Безпека",
    navAbout: "Про нас",
    navForDealers: "Дилерам",
    navSignIn: "Увійти / Реєстрація",
    navDeposit: "Внести депозит",
    footerFaq: "FAQ",
    footerContact: "Контакти",
    footerLegal: "Правова інформація",
    footerTerms: "Умови використання",
    footerPrivacy: "Політика конфіденційності",
    footerAmlPolicy: "Політика AML / KYC",
    footerResponsible: "Відповідальна гра",
    footerDealerAgreement: "Угода Ділера",
    footerCookies: "Політика Cookie",
    heroTitle: "Чесний live-геймінг із власним банкролом та Provably Fair",
    heroSubtitle: "Поєднуємо прозорість блокчейну, комп'ютерний зір нейромереж та зручні депозити у USD.",
    heroCtaPrimary: "Розрахувати депозит і створити кімнату",
    heroCtaSecondary: "Обрати кімнату для гри",
    badgeLive: "Наживо",
    badgeVerified: "CV-Верифіковано",
    bankrollHealth: "Здоров'я банкролу"
  },
  en: {
    pageTitle: "DealerDAO — Decentralized Live Streaming Gaming",
    navLiveRooms: "Live rooms",
    navHowItWorks: "How it works",
    navSecurity: "Security",
    navAbout: "About us",
    navForDealers: "For dealers",
    navSignIn: "Sign in / Register",
    navDeposit: "Deposit",
    footerFaq: "FAQ",
    footerContact: "Contact",
    footerLegal: "Legal & Trust",
    footerTerms: "Terms of Service",
    footerPrivacy: "Privacy Policy",
    footerAmlPolicy: "AML / KYC Policy",
    footerResponsible: "Responsible Gaming",
    footerDealerAgreement: "Dealer Agreement",
    footerCookies: "Cookie Policy",
    heroTitle: "Provably fair live gaming with your own bankroll",
    heroSubtitle: "Combining blockchain transparency, computer vision card verification, and frictionless USD deposits.",
    heroCtaPrimary: "Calculate deposit & create room",
    heroCtaSecondary: "Explore live rooms",
    badgeLive: "Live",
    badgeVerified: "CV-Verified",
    bankrollHealth: "Bankroll health"
  }
};

function createLangStore() {
  const initial: Language = typeof window !== 'undefined'
    ? (localStorage.getItem(STORAGE_KEY) as Language) || 'uk'
    : 'uk';

  const { subscribe, set } = writable<Language>(initial);

  return {
    subscribe,
    setLang: (lang: Language) => {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, lang);
      }
      set(lang);
    }
  };
}

export const currentLang = createLangStore();

export const t = derived(currentLang, ($lang) => (key: keyof typeof translations['uk']) => {
  return translations[$lang][key] || translations['uk'][key] || key;
});
