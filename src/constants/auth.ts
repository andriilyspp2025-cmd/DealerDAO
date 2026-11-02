export const AUTH_TEXT = {
  // Guest Registration View
  guest: {
    title: "Quick start at DealerDAO",
    subtitle: "P2P live games with no mandatory KYC. Start in 30 seconds.",
    web3ButtonTitle: "Web3 wallet",
    web3ButtonDesc: "MetaMask, Rabby, WalletConnect",
    mpcButtonTitle: "Google / Apple",
    mpcButtonDesc: "Autonomous MPC vault",
    dividerText: "or enter your details manually",
    nicknameLabel: "Table nickname",
    nicknameAvailable: "Available ✓",
    nicknamePlaceholder: "e.g. CryptoKnight",
    nicknameRandomizeTitle: "Generate a random nickname",
    countryLabel: "Country of residence",
    countryDefaultOption: "Choose a country from the list...",
    usStateLabel: "US state",
    usStateRegulatoryNote: "iGaming regulation",
    usStateDefaultOption: "Choose your state...",
    usStateAllowedGroup: "Allowed jurisdictions (Legal & Regulated)",
    usStateRestrictedGroup: "Strictly restricted states (Restricted)",
    usStateAllowedAlert: "Region confirmed: P2P games are allowed in your state.",
    usStateRestrictedAlert: "State law prohibits online gaming: registration is blocked for state residents.",
    emailLabel: "Recovery email",
    emailRecommendedBadge: "Recommended",
    emailPlaceholder: "your@email.com",
    emailBalanceNoteTitle: "Balance protection:",
    emailBalanceNoteBody: "guarantees account recovery. 0% fee on your first withdrawal!",
    termsPart1: "I am",
    termsAge: "18+ years old",
    termsPart2: "I agree to the",
    termsTermsLink: "Platform Terms",
    termsPrivacyLink: "Privacy Policy",
    termsResponsibleLink: "Responsible Gaming",
    initialLimitNoticeTitle: "Initial limit:",
    initialLimitNoticeBody: "withdrawals up to $100/day with no documents. Activate 2FA or KYC to raise the limits.",
    errorFillRequired: "Please fill in all required fields and confirm you are 18+.",
    errorStateRestricted: "The law of the selected state prohibits online gaming.",
    submitButton: "Create account & enter the tables"
  },

  // Dashboard / Security Center
  dashboard: {
    title: "Security & limits center",
    subtitle: "Progressive withdrawal levels",
    logoutButton: "Log out ⏻",
    profileMpcLabel: "MPC:",
    profileUsedTodayLabel: "Used today:",
    profileVipUnlimited: "(VIP Unlimited)",
    emailLinkedTitle: "Backup email:",
    emailLinkedBadge: "✓ Linked · 0% fee active",
    emailAddPromptTitle: "✉️ Add an email to protect your account",
    emailNotLinkedBadge: "Not linked",
    emailAddPromptDesc: "You skipped the email step during registration. Add it now to enable account recovery and a 0% fee on your first withdrawal!",
    emailSaveButton: "Save email",
    emailInvalidError: "Enter a valid email address.",
    stage1Title: "Stage 1: Start",
    stage1Subtitle: "Active · $100/d",
    stage2Title: "Stage 2: Security",
    stage2Subtitle: "2FA · $2,000/d",
    stage3Title: "Stage 3: KYC",
    stage3Subtitle: "VIP · $50,000+",
    stage2CardTitle: "Stage 2: 2FA & whitelisting",
    stage2CardDesc: "Raises the withdrawal limit to $2,000/day",
    stage2BadgeActive: "2FA active ✓",
    stage2Placeholder: "123456",
    stage2ActivateButton: "Activate 2FA",
    stage2SuccessMsg: "✅ 2FA activated! Limit raised to $2,000/day.",
    stage2InvalidCodeError: "Enter a 6-digit numeric code.",
    stage3CardTitle: "Stage 3: Raising the limit to $50,000+ / day (KYC)",
    stage3CardDesc: "⚡ The limit increase to $50,000+ USDT/day (VIP) happens ONLY after identity verification via the Sumsub SDK.",
    stage3VerifiedTitle: "Identity verified (Sumsub ID approved)!",
    stage3VerifiedDesc: "The daily limit has been raised after KYC to $50,000+ / day. All VIP tables are available.",
    stage3ButtonDefault: "Run Sumsub verification (raise the limit to $50,000+)",
    stage3ButtonVerifying: "Sumsub document check…"
  }
} as const;

export const RANDOM_NICKNAMES = [
  "CryptoKnight", "Alex_ETH", "VaultMaster", "Vortex_P2P",
  "SatoshiBlade", "CyberDealer", "NeonRoller", "ArbitrumAce"
] as const;

export const COUNTRY_OPTIONS = [
  { value: "UA", label: "Ukraine (UKR)" },
  { value: "PL", label: "Poland (POL)" },
  { value: "DE", label: "Germany (DEU)" },
  { value: "GB", label: "United Kingdom (GBR)" },
  { value: "US", label: "USA — state selection required" },
  { value: "CA", label: "Canada (CAN)" },
  { value: "OTHER", label: "Other jurisdiction" }
] as const;
