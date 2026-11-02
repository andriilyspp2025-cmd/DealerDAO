export const CONTACT_PAGE_TEXT = {
  meta: {
    title: "Contact | DealerDAO",
    description: "Contact the DealerDAO team about partnerships, room launches or technical support."
  },
  header: {
    badge: "Support & contact",
    title: "Get in touch with DealerDAO",
    subtitle: "Have a question about integration, launching a game room, or need help? Write to us."
  },
  form: {
    nameLabel: "Your name",
    namePlaceholder: "Oleksandr",
    emailLabel: "Email",
    emailPlaceholder: "name@example.com",
    reasonLabel: "Reason for contact",
    reasonDefaultOption: "Choose a category...",
    reasons: [
      { value: "dealer", label: "Dealer application & opening a room" },
      { value: "support", label: "Technical support / Deposits" },
      { value: "partnership", label: "Partnership & integration" },
      { value: "legal", label: "Legal questions / AML compliance" }
    ],
    messageLabel: "Message",
    messagePlaceholder: "Describe your question in detail...",
    submitButton: "Send message →",
    successAlert: "Message sent! Our team will get back to you shortly."
  },
  channels: {
    telegramLabel: "Telegram:",
    telegramHandle: "@DealerDAO",
    telegramUrl: "https://t.me/DealerDAO",
    emailLabel: "Email:",
    emailAddress: "support@dealerdao.com"
  }
} as const;
