# DealerDAO — Web3 Live Gaming Platform

Лабораторна робота №5 з дисципліни «Технології веб-розробки та дизайну».
Тема: «Семантична верстка та рефакторинг базового каркасу».

Варіант: «Web3-платформа децентралізованого стрімінг-геймінгу 'DealerDAO' з модулем верифікації чесності гри (Provably Fair) та фіатним шлюзом».

## Стек технологій

- **Astro 5** — сучасний компонентний MPA-фреймворк із високою продуктивністю та нульовим JS за замовчуванням
- **Svelte 5** — реактивні інтерактивні острови (Islands Architecture) без гігантських callback-функцій:
  - `AuthModal.svelte` — прогресивний онбординг, перевірка штатів США, відкладене додавання email, 2FA та апгрейд лімітів після KYC
  - `DepositModal.svelte` — фіатні та крипто-депозити із захистом AML та ваулту
  - `Calculator.svelte` — інтерактивний калькулятор банку та буфера ризику для стрімера
  - `DealerCalc.svelte` — калькулятор прогнозованого прибутку ділера за зміну
  - `DealerApplicationForm.svelte` — покрокова анкета ділера з валідацією
  - `FaqAccordion.svelte` — живий пошук і фільтрація категорій
  - `LegalTabs.svelte` — таби для 6 юридичних документів із синхронізацією URL-хешів
  - `HeaderNav.svelte` — адаптивна шапка із реактивним віджетом профілю гравця
- **Tailwind CSS 3.4** — згруповані у `@layer components` класи (`.btn-gold`, `.card-glass`, `.badge-gold`, `.input-base`, тощо)
- **Svelte Stores** — централізований реактивний стейт-менеджмент (`authStore`, `modalStore`, `langStore`)
- **Шрифти:** Inter (body) + Manrope (headings)
- **Іконки:** власні SVG та оптимізовані векторні асети

## Команди для запуску

```bash
# Встановлення залежностей
npm install

# Запуск локального dev-сервера
npm run dev

# Збірка продакшн-білду
npm run build

# Попередній перегляд збірки
npm run preview
```

## Структура проєкту

```
DealerDAO/
├── index.html              # Семантичний HTML5
├── css/
│   ├── tokens.css          # :root дизайн-токени (палітра, типографіка, spacing)
│   ├── base.css            # Reset + базові стилі + skip-link
│   ├── layout.css          # Grid/Flexbox макет + адаптивність
│   └── components.css      # Картки, кнопки, форми, модалки
├── js/
│   ├── main.js             # Smooth scroll для якорів
│   ├── menu.js             # Бургер-меню з aria-expanded
│   ├── modal.js            # Модалки з focus trap + Escape
│   └── calculator.js       # Калькулятор стартового депозиту
├── assets/
│   ├── Logo/               # SVG + PNG (з ЛР №3)
│   ├── Icons/              # 4 SVG іконки (з ЛР №3)
│   └── Hero/               # Hero-банер PNG (з ЛР №3)
└── docs/
    ├── content.md          # Тексти з ЛР №2
    ├── components.md       # Опис компонентів
    ├── calculator.md       # Логіка калькулятора
    ├── DealerDAO-design-tokens.json  # Токени з ЛР №4
    └── prompt-log.md       # Промпт-паспорт для ЛР №5
```

## Адаптивні брейкпоінти

| Ширина | Картки Live Rooms | Footer | Примітка |
|--------|-------------------|--------|----------|
| < 600px | 1 колонка | 2 колонки | Mobile-first |
| 600–767px | 2 колонки | 2 колонки | Планшет |
| 768–1439px | 3 колонки | 3 колонки | Десктоп |
| ≥ 1440px | 3 колонки | 3 колонки | Великий десктоп |

## Доступність (WCAG 2.2 AA)

- **Skip-link** на початку `<body>` для клавіатурної навігації
- Семантичні landmarks (`<header> <nav> <main> <footer>`)
- `aria-labelledby` прив'язка заголовків до секцій
- `aria-expanded` стан бургер-меню
- `role="dialog"` + `aria-modal="true"` для модалок
- `aria-live="polite"` для результату калькулятора
- `:focus-visible` стилі з контрастним outline (2px + 3px offset)
- Контраст тексту ≥ 4.5:1 (перевірено через WebAIM)
- Touch target ≥ 44px для всіх інтерактивних елементів
- **Focus trap** у модалках + закриття по Escape
- `<label for>` прив'язка до `<input id>` для всіх полів форми
- `<fieldset>` + `<legend>` для радіогрупи

## Запуск

Відкрий `index.html` у VS Code → правий клік → **Open with Live Server**.
Сторінка автоматично перезавантажуватиметься при збереженні файлів.
