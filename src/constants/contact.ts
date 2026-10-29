export const CONTACT_PAGE_TEXT = {
  meta: {
    title: "Контакти | DealerDAO",
    description: "Зв'яжіться з командою DealerDAO щодо партнерства, запуску кімнат або технічної підтримки."
  },
  header: {
    badge: "Підтримка та зв'язок",
    title: "Зв'яжіться з DealerDAO",
    subtitle: "Маєте запитання щодо інтеграції, запуску ігрової кімнати чи потребуєте допомоги? Напишіть нам."
  },
  form: {
    nameLabel: "Ваше ім'я",
    namePlaceholder: "Олександр",
    emailLabel: "Email",
    emailPlaceholder: "name@example.com",
    reasonLabel: "Причина звернення",
    reasonDefaultOption: "Оберіть категорію...",
    reasons: [
      { value: "dealer", label: "Заявка дилера та відкриття кімнати" },
      { value: "support", label: "Технічна підтримка / Депозити" },
      { value: "partnership", label: "Партнерство та інтеграція" },
      { value: "legal", label: "Юридичні питання / AML комплаєнс" }
    ],
    messageLabel: "Повідомлення",
    messagePlaceholder: "Опишіть ваше запитання детально...",
    submitButton: "Надіслати повідомлення →",
    successAlert: "Повідомлення надіслано! Наша команда зв'яжеться з вами."
  },
  channels: {
    telegramLabel: "Telegram:",
    telegramHandle: "@DealerDAO",
    telegramUrl: "https://t.me/DealerDAO",
    emailLabel: "Email:",
    emailAddress: "support@dealerdao.com"
  }
} as const;
