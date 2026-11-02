export const DEPOSIT_TEXT = {
  header: {
    title: "Make a deposit",
    subtitle: "Instant top-up of your gaming balance with no hidden fees"
  },
  tabs: {
    fiat: "Card / Fiat",
    crypto: "USDT / Crypto"
  },
  fiat: {
    amountLabel: "Top-up amount (USD)",
    currencySymbol: "$",
    presets: [20, 50, 100, 250],
    submitButton: "Pay with Visa / Mastercard / Apple Pay",
    noticeMinTitle: "Minimum deposit:",
    noticeMinBody: "10 USDT. Conversion happens automatically with no network fees."
  },
  crypto: {
    addressLabel: "USDT deposit address (Arbitrum One):",
    addressValue: "0x71C83e440B4800845a7F1296B032f6D3e8a4319e",
    copySuccess: "Copied ✓",
    copyDefault: "Copy",
    amlNoticeTitle: "AML & custodial balance protection",
    amlNoticeBody: "Funds are credited to your protected internal platform balance after 12 network confirmations. All incoming transactions undergo automatic AML screening."
  }
} as const;
