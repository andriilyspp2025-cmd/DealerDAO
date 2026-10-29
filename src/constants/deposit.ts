export const DEPOSIT_TEXT = {
  header: {
    title: "Внести депозит",
    subtitle: "Миттєве поповнення ігрового балансу без прихованих комісій"
  },
  tabs: {
    fiat: "Картка / Фіат",
    crypto: "USDT / Крипто"
  },
  fiat: {
    amountLabel: "Сума поповнення (USD)",
    currencySymbol: "$",
    presets: [20, 50, 100, 250],
    submitButton: "Оплатити карткою Visa / Mastercard / Apple Pay",
    noticeMinTitle: "Мінімальний депозит:",
    noticeMinBody: "10 USDT. Конвертація відбувається автоматично без комісій мережі.",
    successAlert: (amount: number) => `Успішно ініційовано поповнення на $${amount} USD через платіжний шлюз.`
  },
  crypto: {
    addressLabel: "USDT адреса депозиту (Arbitrum One):",
    addressValue: "0x71C83e440B4800845a7F1296B032f6D3e8a4319e",
    copySuccess: "Скопійовано ✓",
    copyDefault: "Копіювати",
    amlNoticeTitle: "AML та Кастодіальний захист балансу",
    amlNoticeBody: "Кошти зараховуються на ваш захищений внутрішній баланс платформи після 12 підтверджень мережі. Усі вхідні транзакції проходять автоматичний AML-скринінг."
  }
} as const;
