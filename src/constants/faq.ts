import { faqData, type FaqQuestion } from '../data/faqData';

export type { FaqQuestion };

export const FAQ_PAGE_TEXT = {
  meta: {
    title: "Часті питання (FAQ) | DealerDAO",
    description: "Відповіді на запитання щодо live-ігор, MPC-ваултів, Provably Fair та виведення коштів."
  },
  header: {
    badge: "Довідковий центр",
    title: "Часті питання (FAQ)",
    subtitle: "Дізнайтеся все про децентралізований live-геймінг, роботу ізольованих MPC-ваултів та правила гри без криптобар’єрів."
  },
  searchPlaceholder: "Пошук за питаннями або ключовими словами...",
  noResultsText: "Нічого не знайдено за вашим запитом. Спробуйте змінити ключові слова.",
  categories: [
    { id: 'all', label: 'Всі питання' },
    { id: 'players', label: 'Гравцям' },
    { id: 'dealers', label: 'Дилерам' },
    { id: 'security', label: 'Безпека та CV' },
    { id: 'payments', label: 'Платежі та AML' }
  ] as const,
  items: faqData
} as const;
