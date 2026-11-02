import { faqData, type FaqQuestion } from '../data/faqData';

export type { FaqQuestion };

export const FAQ_PAGE_TEXT = {
  meta: {
    title: "FAQ | DealerDAO",
    description: "Answers about live games, MPC vaults, Provably Fair and withdrawals."
  },
  header: {
    badge: "Help center",
    title: "Frequently asked questions (FAQ)",
    subtitle: "Learn everything about decentralized live gaming, isolated MPC vaults and the rules of playing without crypto barriers."
  },
  searchPlaceholder: "Search questions or keywords...",
  noResultsText: "Nothing found for your query. Try changing the keywords.",
  categories: [
    { id: 'all', label: 'All questions' },
    { id: 'players', label: 'For players' },
    { id: 'dealers', label: 'For dealers' },
    { id: 'security', label: 'Security & CV' },
    { id: 'payments', label: 'Payments & AML' }
  ] as const,
  items: faqData
} as const;
