export interface NavLinkItem {
  href: string;
  label: string;
  isSpecial?: boolean;
}

export const MAIN_NAV_LINKS: NavLinkItem[] = [
  { href: "/#live-rooms", label: "Лайв-кімнати" },
  { href: "/#how-it-works", label: "Як це працює" },
  { href: "/#security", label: "Безпека" },
  { href: "/about", label: "Про нас" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Контакти" },
  { href: "/dealer", label: "Дилерам", isSpecial: true }
];

export const MOBILE_DRAWER_LINKS: NavLinkItem[] = [
  ...MAIN_NAV_LINKS,
  { href: "/legal", label: "Правова інформація" }
];

export const FOOTER_SECTIONS = {
  brandDescription: "Чесний live-геймінг із прозорим банкролом, захистом MPC-ваултів та грою без криптобар’єрів.",
  platform: {
    title: "Платформа",
    links: [
      { href: "/", label: "Головна" },
      { href: "/dealer", label: "Дилерам" },
      { href: "/dealer-application", label: "Заявка дилера" },
      { href: "/#live-rooms", label: "Лайв-кімнати" }
    ]
  },
  company: {
    title: "Компанія",
    links: [
      { href: "/about", label: "Про нас" },
      { href: "/#security", label: "Безпека" },
      { href: "/#how-it-works", label: "Як це працює" },
      { href: "/faq", label: "Часті питання" },
      { href: "/contact", label: "Контакти" }
    ]
  },
  resources: {
    title: "Ресурси",
    links: [
      { href: "/#security", label: "Доказова чесність" },
      { href: "/#calculator", label: "Калькулятор депозиту" },
      { href: "/#security", label: "AML-перевірка" },
      { href: "/#security", label: "Комп'ютерний зір" }
    ]
  },
  legal: {
    title: "Правова інформація",
    links: [
      { href: "/legal#terms", label: "Умови використання" },
      { href: "/legal#privacy", label: "Політика конфіденційності" },
      { href: "/legal#aml", label: "Політика AML / KYC" },
      { href: "/legal#responsible", label: "Відповідальна гра" },
      { href: "/legal#dealer", label: "Угода Ділера" },
      { href: "/legal#cookies", label: "Політика Cookie" }
    ]
  },
  bottomLinks: [
    { href: "/legal#privacy", label: "Політика конфіденційності" },
    { href: "/legal#terms", label: "Умови використання" },
    { href: "/legal#aml", label: "AML / KYC" },
    { href: "/legal#responsible", label: "Відповідальна гра" },
    { href: "/legal#cookies", label: "Cookie" }
  ]
} as const;
