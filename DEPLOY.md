# DeployDAO — Deployment Guide (Netlify + Supabase)

## Огляд

Статичний Astro-сайт (без серверного коду), розгорнутий на **Netlify**, із
бекендом на **Supabase** (Auth + Postgres). Без Supabase-змінних сайт працює
локально в **mock-режимі** (мокові дані кімнат і локальна демо-сесія).

---

## 1. Supabase: створити проєкт і змінні середовища

1. Створіть проєкт у Supabase (ваш ref: `fpbeiixiufjrmihbhyih`).
2. У **Project Settings → API** знайдіть:
   - `Project URL` (напр. `https://fpbeiixiufjrmihbhyih.supabase.co`)
   - `anon` (public) key — **НЕ** `service_role`.
3. Запишіть їх у Netlify **Site settings → Environment variables**:
   - `PUBLIC_SUPABASE_URL`
   - `PUBLIC_SUPABASE_ANON_KEY`
4. Додатково (необов'язково) — `SITE_URL` (канонічний URL; Netlify сам надає `URL`).

> ⚠️ **Ніколи** не додавайте `SUPABASE_SERVICE_ROLE_KEY` чи будь-який секрет у
> змінну з `PUBLIC_`-префіксом або у фронтенд-код. Сервісні ключі живуть лише
> в серверному коді/Edge Functions (яких у цьому статичному деплої немає).

## 2. Supabase: запустити міграцію

Запустіть SQL із `supabase/migrations/0001_init.sql`:

- **Через SQL Editor**: відкрийте Supabase → SQL Editor → вставте весь вміст
  файлу → Run. Або
- **Через CLI**: `supabase db push` (якщо налаштований Supabase CLI).

Міграція створює таблиці (`profiles`, `dealers`, `rooms`, `transactions`,
`kyc_status`, `legal_acceptance_log`) з увімкненим RLS і політиками доступу.

## 3. Supabase Auth: redirect URLs

Якщо використовуєте OAuth/magic link, додайте URL сайту в
**Authentication → URL Configuration → Redirect URLs**:

- `https://<your-netlify-site>.netlify.app/**`

## 4. Netlify: деплой

1. Підключіть репозиторій у Netlify.
2. Netlify автоматично підхопить `netlify.toml` (build: `npm run build`,
   publish: `dist`, Node 20).
3. Додайте змінні середовища з кроку 1.
4. Deploy. Перевірте, що `npm run build` проходить (сайт статичний —
   серверного адаптера не потрібно).

---

## Контрольний список

- [ ] `PUBLIC_SUPABASE_URL` + `PUBLIC_SUPABASE_ANON_KEY` додані в Netlify.
- [ ] Міграцію `0001_init.sql` запущено в Supabase.
- [ ] Redirect URL додано в Supabase Auth (за потреби OAuth/magic link).
- [ ] `.env` / `.env.local` у `.gitignore` (жодних реальних ключів у репозиторії).
- [ ] `npm run build` проходить без помилок.
- [ ] `npm run preview` віддає сайт і 404-сторінку.
- [ ] Локально без env — сайт у mock-режимі; з env — живе підключення до Supabase.
- [ ] Сторінка `/us-states` показує штати в обох мовах.

---

## Примітки

- Клієнт: `src/lib/supabase.ts` + шар даних `src/lib/api/*.ts` (компоненти
  викликають функції, а не Supabase напряму; mock — фолбек).
- Баланс/депозити/виведення **не** реалізовані на клієнті — це серверні
  операції (заглушки з TODO у `src/lib/api/profile.ts`).
<<<<<<< HEAD

---

## Supabase Auth setup (реальна реєстрація)

1. **Email provider**: Authentication → Providers → Email → увімкнути, позначити
   **«Confirm email»** (обов'язково). Користувач не може увійти, поки не
   підтвердить email.
2. **Site URL / Redirect URLs**: Authentication → URL Configuration:
   - Site URL: `https://<netlify-site>.netlify.app`
   - Redirect URLs: додати `https://<netlify-site>.netlify.app/**` та
     `http://localhost:4321/**` (для локальної розробки).
3. **Email templates**: кастомізуйте «Confirm signup» та «Magic link» шаблони
   (EN/UA). За замовчуванням Supabase SMTP **сильно rate-limited** і не для
   продакшена — налаштуйте власний SMTP (Authentication → Email → SMTP).
4. **Password protection**: Authentication → Password Protection → увімкнути
   перевірку на витік паролів (leaked password check).
5. **CAPTCHA**: Authentication → CAPTCHA (Turnstile/hCaptcha) → увімкнути для
   sign up, додати `SECRET`/`SITE_KEY` у Netlify.
6. **OAuth (опційно)**: Google/Apple у Authentication → Providers. Після
   ввімкнення перемкнути прапорці у `src/config/auth.ts` (`google: true`,
   `apple: true`). Поки вимкнено — кнопки «coming soon».
7. **Web3 wallet** — не підключено (кнопка «coming soon»), без фейкового connect.

> ⚠️ **Блоковані країни**: список `src/data/blocked-countries.ts` — приклад,
> НЕ юридична порада. Обов'язково перегляньте з юристом перед продакшеном.

Реєстрація: `supabase.auth.signUp` з `options.data` (nickname, country,
us_state, accepted_terms). Тригер `0002_auth_profiles.sql` створює профіль
(balance 0, kyc 'none') та журнал прийняття умов. Нікнейм унікальний,
перевіряється в UI (RPC `nickname_available`) і в БД (unique index).
=======
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
