export const AUTH_TEXT = {
  // Guest Registration View
  guest: {
    title: "Швидкий старт у DealerDAO",
    subtitle: "P2P live-ігри без обов’язкового KYC. Почніть за 30 секунд.",
    web3ButtonTitle: "Web3-гаманець",
    web3ButtonDesc: "MetaMask, Rabby, WalletConnect",
    mpcButtonTitle: "Google / Apple",
    mpcButtonDesc: "Автономний MPC-ваулт",
    dividerText: "або вкажіть дані вручну",
    nicknameLabel: "Нікнейм за столом",
    nicknameAvailable: "Вільний ✓",
    nicknamePlaceholder: "Наприклад: CryptoKnight",
    nicknameRandomizeTitle: "Згенерувати випадковий нікнейм",
    countryLabel: "Країна проживання",
    countryDefaultOption: "Оберіть країну зі списку...",
    usStateLabel: "Штат США",
    usStateRegulatoryNote: "Регулювання iGaming",
    usStateDefaultOption: "Оберіть ваш штат...",
    usStateAllowedGroup: "Дозволені юрисдикції (Legal & Regulated)",
    usStateRestrictedGroup: "Штати з суворою забороною (Restricted)",
    usStateAllowedAlert: "Регіон підтверджено: P2P-ігри дозволені у вашому штаті.",
    usStateRestrictedAlert: "Законодавство штату забороняє онлайн-ігри: реєстрація для резидентів штату заблокована.",
    emailLabel: "Email для відновлення доступу",
    emailRecommendedBadge: "Рекомендовано",
    emailPlaceholder: "your@email.com",
    emailBalanceNoteTitle: "Захист балансу:",
    emailBalanceNoteBody: "гарантує відновлення акаунта. 0% комісії на перше виведення коштів!",
    termsPart1: "Мені виповнилося",
    termsAge: "18+ років",
    termsPart2: "Я погоджуюся з",
    termsTermsLink: "Умовами платформи",
    termsPrivacyLink: "Політикою конфіденційності",
    termsResponsibleLink: "Відповідальною грою",
    initialLimitNoticeTitle: "Початковий ліміт:",
    initialLimitNoticeBody: "виведення до $100/день без документів. Для збільшення лімітів активуйте 2FA або KYC.",
    errorFillRequired: "Будь ласка, заповніть усі обов'язкові поля та підтвердьте вік 18+.",
    errorStateRestricted: "Законодавство обраного штату забороняє участь в онлайн-іграх.",
    submitButton: "Створити акаунт і перейти до столів"
  },

  // Dashboard / Security Center
  dashboard: {
    title: "Центр безпеки та лімітів",
    subtitle: "Керування прогресивними рівнями виведення",
    logoutButton: "Вийти 🚪",
    profileMpcLabel: "MPC:",
    profileUsedTodayLabel: "Використано сьогодні:",
    profileVipUnlimited: "(VIP Безліміт)",
    emailLinkedTitle: "Резервний Email:",
    emailLinkedBadge: "✓ Прив'язано · 0% fee активний",
    emailAddPromptTitle: "✉️ Додайте Email для захисту акаунта",
    emailNotLinkedBadge: "Не прив'язано",
    emailAddPromptDesc: "Ви пропустили вказання email під час реєстрації. Додайте його зараз для відновлення доступу та активації 0% комісії на перше виведення!",
    emailSaveButton: "Зберегти Email",
    emailInvalidError: "Введіть дійсну адресу електронної пошти.",
    stage1Title: "Етап 1: Старт",
    stage1Subtitle: "Активно · $100/д",
    stage2Title: "Етап 2: Захист",
    stage2Subtitle: "2FA · $2,000/д",
    stage3Title: "Етап 3: KYC",
    stage3Subtitle: "VIP · $50,000+",
    stage2CardTitle: "Етап 2: 2FA та Whitelisting",
    stage2CardDesc: "Підвищує ліміт виведення до $2,000/добу",
    stage2BadgeActive: "2FA Активно ✓",
    stage2Placeholder: "123456",
    stage2ActivateButton: "Активувати 2FA",
    stage2SuccessMsg: "✅ 2FA активовано! Ліміт збільшено до $2,000/добу.",
    stage2InvalidCodeError: "Введіть 6-значний числовий код.",
    stage3CardTitle: "Етап 3: Збільшення ліміту до $50,000+ / добу (KYC)",
    stage3CardDesc: "⚡ Збільшення ліміту до $50,000+ USDT/добу (VIP) відбувається САМЕ ПІСЛЯ підтвердження особи через Sumsub SDK.",
    stage3VerifiedTitle: "Особу верифіковано (Sumsub ID Approved)!",
    stage3VerifiedDesc: "Добовий ліміт успішно збільшено саме після KYC до $50,000+ / добу. Доступні всі VIP-столи.",
    stage3ButtonDefault: "Пройти верифікацію Sumsub (Збільшити ліміт до $50,000+)",
    stage3ButtonVerifying: "Перевірка документів Sumsub..."
  }
} as const;

export const RANDOM_NICKNAMES = [
  "CryptoKnight", "Alex_ETH", "VaultMaster", "Vortex_P2P",
  "SatoshiBlade", "CyberDealer", "NeonRoller", "ArbitrumAce"
] as const;

export const COUNTRY_OPTIONS = [
  { value: "UA", label: "Україна (UKR)" },
  { value: "PL", label: "Польща (POL)" },
  { value: "DE", label: "Німеччина (DEU)" },
  { value: "GB", label: "Велика Британія (GBR)" },
  { value: "US", label: "США (USA) — Потрібен вибір штату" },
  { value: "CA", label: "Канада (CAN)" },
  { value: "OTHER", label: "Інша юрисдикція" }
] as const;

export const US_STATE_OPTIONS = {
  allowed: [
    { value: "NV", label: "Невада (Nevada / NV) — Дозволено ✓" },
    { value: "NJ", label: "Нью-Джерсі (New Jersey / NJ) — Дозволено ✓" },
    { value: "PA", label: "Пенсильванія (Pennsylvania / PA) — Дозволено ✓" },
    { value: "MI", label: "Мічиган (Michigan / MI) — Дозволено ✓" },
    { value: "CA", label: "Каліфорнія (California / CA) — Дозволено ✓" },
    { value: "FL", label: "Флорида (Florida / FL) — Дозволено ✓" },
    { value: "TX", label: "Техас (Texas / TX) — Дозволено ✓" },
    { value: "NY", label: "Нью-Йорк (New York / NY) — Дозволено ✓" },
    { value: "OTHER_US", label: "Інший штат без прямої заборони — Дозволено ✓" }
  ],
  restricted: [
    { value: "WA", label: "Вашингтон (Washington / WA) — Заборонено ❌" },
    { value: "UT", label: "Юта (Utah / UT) — Заборонено ❌" },
    { value: "ID", label: "Айдахо (Idaho / ID) — Заборонено ❌" },
    { value: "HI", label: "Гаваї (Hawaii / HI) — Заборонено ❌" }
  ],
  restrictedCodes: ['WA', 'UT', 'ID', 'HI']
} as const;
