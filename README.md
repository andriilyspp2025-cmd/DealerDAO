# DealerDAO

**Decentralized Live-Dealer Gaming & Tournament Protocol** combining Computer Vision (CV) card/wheel telemetry, Provably Fair SHA-256 cryptography, and non-inflationary Polygon USDT settlement.

DealerDAO brings player wallets, verifiable games, dealer bankrolls, and tournament prize reserves into one bilingual gaming interface. Its accounting model records verified deposits, conserves game funds across player/dealer/treasury ledgers, and reserves withdrawals and prizes atomically.

The current implementation uses **operator-custodial HD wallets and a PostgreSQL ledger**. Gameplay settles in the ledger; deposits and withdrawals are verified on Polygon. The CV HUD currently displays labeled simulated telemetry, and tournament elimination uses a committed-seed stage simulator. See [feature details](#3-key-features--game-modules) and the [audit report](docs/codebase-audit.md) for implementation boundaries and release limitations.

## 1. Project Overview & Core Value Proposition

- **Verifiable outcomes:** commit-reveal SHA-256 proofs let players check Coin Flip outcomes and independently replay live-room cards, wheel results, and payouts.
- **Conserved accounting:** wallet changes, dealer solvency checks, loss-pool recovery, buy-ins, and prize claims execute inside atomic SQL transactions. The protocol does not mint USDT or a platform reward token.
- **Accessible payments:** a single wallet modal combines Onramper checkout, direct Polygon deposits, USDT withdrawals, and provider-managed card payout flows.
- **Shared player state:** balances update across the header, wallet modal, and game islands through explicit refreshes and Supabase Realtime, with reactive English/Ukrainian localization.
- **Separated custody branches:** active balances, isolated loss pools, and house treasury addresses have distinct HD derivation paths. Actual asset backing and treasury liquidity require operator reconciliation.

## 2. System Architecture & Tech Stack

### Application layers

| Layer | Implementation |
| --- | --- |
| Frontend | **Astro 5** static pages and **Svelte 5** interactive islands; TypeScript; reactive Svelte stores; bilingual **EN / UK** i18n. |
| Design system | **Tailwind CSS 3.4**, custom luxury dark/gold components, Inter and Manrope fonts. Brand reference palette: `#0A0D0C`, `#004225`, `#C5A059`. Current semantic tokens live in [tailwind.config.mjs](tailwind.config.mjs) and [src/styles/app.css](src/styles/app.css), including surface/gold variants `#090909` / `#A6824A`; gateway theming uses `#0B0F0E` / `#C5A059`. |
| Backend | **Netlify Functions on Node 22**, bundled with esbuild. Shared environment sanitization, HTTP-only WebSocket compatibility, JSON/no-store responses, same-origin POST guards, and sanitized errors. |
| Database | **Supabase PostgreSQL**, Auth, RLS, and Realtime. The migration/integration suite runs on **PostgreSQL 16**. Financial RPCs use `FOR UPDATE` locking, ownership checks, and transaction-level idempotency. |
| Blockchain | **Polygon Mainnet, chain ID 137**; allowlisted ERC-20 receipts, canonical-block checks, and 12-confirmation settlement. `viem` handles RPC, accounts, transaction signing, and broadcast. |
| Custody | **BIP-39 / BIP-44, secp256k1** HD derivation; `@scure/bip39` validation; server-only signing material. |
| Verification | Svelte compiler checks, Node/tsx unit tests, disposable PostgreSQL integration tests, and Playwright browser tests. |

```mermaid
flowchart LR
    Player["Astro / Svelte player interface"] -->|"Auth, owner reads, game RPCs, Realtime"| DB["Supabase Auth + PostgreSQL / RLS"]
    Player -->|"Same-origin POST"| API["Netlify Functions / Node 22"]
    Player -->|"Embedded buy / sell checkout"| Gateway["Onramper providers"]
    Gateway -->|"Signed deposit callback"| API
    API -->|"Privileged settlement RPCs"| DB
    API -->|"Verify receipts / broadcast signed USDT payouts"| Polygon["Polygon Mainnet / 137"]
```

The browser can submit permitted game RPCs and pending checkout intents. Privileged settlement and withdrawal RPCs run through server-side service-role clients; RLS restricts player reads and writes. Upcoming game seeds and signed withdrawal jobs are private.

### Serverless functions

Public HTTP functions use **POST**, with OPTIONS preflight, JSON responses, and same-origin browser guards. Provider callbacks authenticate their signature. The reconciler runs on Netlify's production scheduler.

| Function | Purpose / authentication |
| --- | --- |
| `provision-wallet` | Validate a Supabase bearer token, derive the owner's HD addresses, and upgrade placeholder wallets without re-keying established custody. |
| `verify-onchain-deposit` | Validate a bearer token and independently verify a transfer to that user's active wallet before idempotent credit. |
| `onramp-webhook` | Verify the configured Onramper, Alchemy, or Moralis signature, then independently verify the chain transfer before settlement. |
| `process-withdrawal` | Validate a bearer token; return limits with `{"action":"limits"}` or reserve/sign/reconcile an idempotent USDT withdrawal. |
| `reconcile-withdrawals` | **Scheduled every five minutes**: reconcile durable signed transactions and release expired, unsigned reservations when safe. |
| `sign-in-with-nickname` | Privately resolve a nickname and authenticate the supplied password through Supabase Auth before returning a session. |

Shared helpers normalize `SUPABASE_URL || PUBLIC_SUPABASE_URL`, service credentials, the custody mnemonic, and an ordered Polygon RPC failover pool. The pool starts with `POLYGON_RPC_URL` when configured, followed by PublicNode, 1RPC, dRPC and polygon-rpc.com; see [RPC resilience](docs/micro-limits-and-rpc.md#ordered-rpc-pool). The server Supabase factory preserves native WebSocket support or installs an HTTP-only compatibility transport before client creation; browser Realtime remains enabled.

### Custodial ledger and wallet branches

The wallet delta trigger maintains:

```text
balance_usdt = onchain_settled_usdt + unsettled_delta_usdt
```

`balance_usdt` is the playable ledger balance. `onchain_settled_usdt` tracks recognized settled holdings for the active wallet; `unsettled_delta_usdt` records the difference after games, reserves, and other book entries. It can be negative. On-chain receipts and ledger liabilities must be reconciled operationally; a database balance alone does not establish chain liquidity.

| Vault | BIP-44 derivation path | Role |
| --- | --- | --- |
| Active Player Vault | `m/44'/60'/0'/0/{index}` | Primary deposit address and an eligible USDT withdrawal signer. |
| Loss Pool Vault | `m/44'/60'/1'/0/{index}` | Segregated address branch associated with the player's isolated loss-pool accounting. |
| House Treasury | `m/44'/60'/2'/0/0` | Treasury address and fallback withdrawal signer when sufficiently funded. |

Game movements between ledger pools do not automatically sweep tokens between these addresses. Signing material remains server-side; only public addresses and derivation metadata are exposed. Use a dedicated, high-entropy, backed-up mnemonic before funding. Compatibility fallback derivation exists, but weak/custom/default seeds are unsuitable for funded custody. See [HD custody details](docs/hd-wallet-custody.md).

## 3. Key Features & Game Modules

### Custodial wallet modal

`DepositModal.svelte` and `WithdrawalPanel.svelte` provide:

- **Fiat on-ramp:** embedded Onramper buy checkout with a pending transaction UUID. Iframe messages only trigger refreshes; verified server settlement controls credit.
- **Direct deposits:** Polygon **USDT and native USDC**, checked against allowlisted contracts, the owner's address, canonical receipts, and **12 confirmations**. USDC is booked at nominal 1:1 USDT; credits truncate to cents. USDC.e and other chains/contracts are unsupported.
- **Crypto withdrawals:** automated ERC-20 **USDT** payouts to external Polygon addresses, minimum **0.05 USDT** with cent precision, with persistent request IDs, signer leases, durable signed transactions recorded before broadcast, and scheduled reconciliation. Active and house signers require real USDT and POL for gas.
- **Card off-ramp:** an Onramper sell-mode widget, available withdrawal balance, and a capability fallback when the merchant key is not approved. Payouts follow the provider's eligibility/KYC flow. The widget does not automatically send custody funds to the provider; users follow its instructions and use the crypto withdrawal path when funding is required.
- **Rolling 24-hour limits:** usage includes pending, processing, and completed external withdrawals; failed/refunded withdrawals release the allowance.

| Verification level | Withdrawal allowance per rolling 24 hours |
| --- | --- |
| Tier 0 | **100 USDT** |
| Verified Supabase Auth 2FA factor | **2,000 USDT** |
| Approved Sumsub KYC, level 2 or above | **50,000 USDT** |

Limits come from trusted Auth/KYC records, not editable profile tiers. Full 2FA enrollment/challenge UI and KYC-provider onboarding remain integration work; current controls do not fabricate verification. A signed withdrawal with an uncertain broadcast remains reserved for reconciliation rather than being refunded on a timeout. See [payment and withdrawal operations](docs/real-payment-gateway.md).

### Provably Fair Coin Flip

A SHA-256 commitment fixes the hidden seed before the wager. The minimum wager is **0.01 USDT**, with micro-stake chip presets. After settlement, the revealed seed lets the browser verify the commitment and outcome. Wins pay **2× gross**, including the stake; losses route into the player's isolated loss pool. Profit recovery draws from that pool first and then the house treasury, under wallet/treasury row locks. The player-facing widget exposes balance, results, and a collapsible fairness proof.

### Interactive live dealer rooms — `/live-rooms` and `/room/[id]`

Six canonical rooms cover Blackjack VIP/Classic, European/Speed Roulette, Baccarat Squeeze, and No-Limit Hold'em. All six canonical rooms accept wagers from **0.01 USDT**. The terminal offers micro-stake controls, a CV telemetry HUD, round history, revealed seeds, and independent browser replay. Atomic solvency checks reject a wager when the dealer reserve cannot cover its maximum net win.

| Game | Implemented settlement rules |
| --- | --- |
| Blackjack | Single deck; automatic draws to 17, stand on soft 17. Standard win **2×**, natural blackjack **2.5×**, push **1×** gross. |
| European / Speed Roulette | 37 pockets; red/black/even/odd **2×** gross, green zero **36×**; rejection sampling avoids modulo bias. |
| Baccarat Squeeze | Natural and third-card tableau rules; player **2×**, banker **1.95×**, tie **9×**; main-hand ties push. |
| No-Limit Hold'em room | Heads-up, best-five-of-seven showdown evaluation, including wheel straights, kickers, and split pots; winning main bet **2×** gross. |

The CV HUD currently shows **simulated recognition telemetry derived from the generated outcome**; live camera/CV ingestion is not connected. Blackjack is an automatic main-bet terminal, and the Hold'em room implements a showdown rather than a full multi-street no-limit engine. Production room bankrolls require backed operator funding. Migration 0011 changes limits only and never seeds capital. Optional isolated test fixtures live outside migrations; see [micro-stakes operations](docs/micro-limits-and-rpc.md). See [game rules and backing](docs/live-rooms-and-tournaments.md).

### Tournaments arena — `/tournaments`

- **Broadcast showcase:** embedded YouTube stream with an external watch link.
- **Knockout / Elimination:** chip stacks, bounties counted as eliminations, frozen elimination positions, a final survivor, and in-the-money prize claims. Current hands use a committed-seed **50/50 tournament-stage simulator**, independent of the broadcast.
- **Live Table Leaderboard Race:** funded race points accrue from settled net live-room wins; prizes become claimable after the event ends.
- **Reserved prizes:** position payouts are **45% / 27% / 18% / 5% / 5%**. Funded registration debits the buy-in once; prize claims credit the caller once under locks and unique ledger references.
- **Explicit demo mode:** seeded showcase competitors, chips, and prizes are virtual. Operators activate funded events from existing reserves. Bounties are counts, with separate cash-bounty funding, cancellation/refund policies, and unclaimed-prize closeout left for further implementation.

## 4. Repository Structure & Database Migrations (0001–0011)

```text
DealerDAO/
├── src/
│   ├── pages/                 # Astro routes, including room/[id] and tournaments
│   ├── layouts/               # Shared page layout
│   ├── components/            # Wallet, auth, navigation, games and tournament islands
│   ├── lib/
│   │   ├── api/               # Browser auth, wallet and live-game data access
│   │   ├── games/             # Browser proof replay and game evaluators
│   │   └── server/            # Server-only HD custody and environment configuration
│   ├── stores/                # Shared auth/wallet, modal and language state
│   ├── i18n/                  # Static, reactive player and legal translations
│   ├── constants/             # Route, game, navigation and content definitions
│   ├── config/                # Optional auth-provider feature flags
│   ├── data/                  # Country/state and onboarding data
│   ├── styles/                # Tailwind application styles and fonts
│   └── types/                 # Wallet and transaction contracts
├── netlify/functions/         # Six HTTP/scheduled entrypoints
│   └── lib/                   # Shared Supabase, HTTP and deposit-verification helpers
├── supabase/migrations/       # Ordered schema, RPC and hardening migrations
├── supabase/manual/           # Explicit manual test fixtures and legacy-helper cleanup
├── tests/
│   ├── unit/                  # Offline runtime, proof and custody tests
│   ├── sql/                   # Disposable PostgreSQL migration/settlement tests
│   └── auth-wallet.spec.mjs    # Playwright auth, wallet, games and localization flows
├── public/                    # Files served directly: assets, fonts and legal documents
├── docs/                      # Architecture, audit, operations and design references
├── assets/, fonts/            # Retained legacy design/prototype source assets
├── .env.example               # Variable names without credentials
├── astro.config.mjs
├── tailwind.config.mjs
├── netlify.toml               # Static build, Functions directory, Node 22 and headers
├── package-lock.json          # Reproducible dependency versions
└── DEPLOY.md                  # Netlify + Supabase deployment runbook
```

| Migration | Responsibility |
| --- | --- |
| `0001_init.sql` | Initial profiles, dealers, rooms, legacy transactions, KYC/legal records, and RLS. |
| `0002_auth_profiles.sql` | Signup profile/legal trigger, unique nicknames, nickname lookup and availability RPCs. |
| `0003_wallets_and_transactions.sql` | Wallets, typed transaction ledger, pending checkout policies and initial deposit RPCs; privately archives/upgrades the legacy ledger while preserving funds/history. |
| `0004_dual_wallets_and_coinflip.sql` | Loss-pool and house accounting, wallet delta trigger, private commitments and atomic Coin Flip settlement. |
| `0005_hd_wallet_custody.sql` | HD derivation metadata, immutable address upgrades and service-only custody RPCs. |
| `0006_restore_signup_profile.sql` | Consolidates signup into one atomic profile + wallet + legal-acceptance trigger. |
| `0007_real_gateway_and_onchain_deposits.sql` | Verified deposit settlement, unique chain hashes, callback/manual reconciliation, and sandbox credits disabled by default. |
| `0008_real_polygon_withdrawals.sql` | Processing status, rolling limits, reservations, signer leases, durable withdrawal jobs, finalization and safe refunds. |
| `0009_live_rooms_and_tournaments.sql` | Canonical room metadata, funded reserves, game evaluators/proofs, tournaments, entries, seeds, buy-ins and prizes. |
| `0010_codebase_audit_hardening.sql` | Complete ledger types, game/tournament references and unique claim lanes, consistent withdrawal locks, stricter RLS/profile privileges, private nickname lookup, and pinned SECURITY DEFINER search paths. |
| `0011_micro_limits_and_rpc_resilience.sql` | Cent-level wager/round constraints, five-cent withdrawal minimum, canonical room minimum metadata, without any capital allocation or sandbox helpers. RPC failover is implemented in the matching application release. |

**Fresh database:** apply every migration in numerical order. **Existing database:** inspect its migration history and apply only pending migrations. Preserve explicit transaction/COMMIT boundaries, especially enum additions in 0008/0010. Apply 0011 after 0010. Reapplying an older function migration after 0010 can undo hardening. Detailed application and rollout steps are in [DEPLOY.md](DEPLOY.md).

## 5. Local Development, Environment Variables & Testing

### Prerequisites and setup

Use **Node.js 22**, npm, Git, and a separate development Supabase project. SQL tests additionally require Bash and a running Docker engine; browser tests require Playwright Chromium.

```bash
git clone https://github.com/andriilyspp2025-cmd/DealerDAO.git
cd DealerDAO
npm ci
cp .env.example .env
# Edit .env with development-only values from the tables below.
npm run dev
```

Astro serves the frontend at `http://localhost:4321`. Public browsing/demo content can render without Supabase configuration; real sessions and financial RPCs require Supabase. Missing payment credentials do not create a local authenticated session or enable database sandbox credits.

For local HTTP Functions, run the Netlify proxy **instead of a second Astro server**:

```bash
npx netlify-cli dev --command "npm run dev" --target-port 4321 --port 8888
```

Open `http://localhost:8888`; the proxy serves `/.netlify/functions/*`. Plain `npm run dev` and `npm run preview` serve the Astro frontend, not the Netlify Functions runtime. Add the local origin used for auth to your development Supabase redirect allowlist.

### Public / build-time configuration

Values prefixed with `PUBLIC_` may be bundled into browser code. Use development credentials locally; never put a service-role key or custody mnemonic in this namespace.

| Variable | Purpose / example | Scope |
| --- | --- | --- |
| `PUBLIC_SUPABASE_URL` | Supabase project URL: `https://<your-project-ref>.supabase.co` | Build; also Functions if used as the server URL fallback. |
| `PUBLIC_SUPABASE_ANON_KEY` | `<your-public-anon-key>`; RLS-limited browser access | Build; optionally Functions for nickname password authentication. |
| `PUBLIC_ONRAMP_API_KEY` | `<your-onramper-public-widget-key>` | Build; needed for real buy/sell checkout. Without it the UI offers the gated test-deposit flow. |
| `SITE_URL` | `https://<your-site>.netlify.app` | Optional canonical URL fallback when Netlify's `URL` is absent. |

### Server-only / Functions configuration

Configure secrets with Netlify **Functions scope**, separately from build-only public values. These values are never returned to the browser.

| Variable | Purpose / requirement |
| --- | --- |
| `SUPABASE_URL` | `https://<your-project-ref>.supabase.co`; uses sanitized `PUBLIC_SUPABASE_URL` when absent. |
| `SUPABASE_SERVICE_ROLE_KEY` | `<your-service-role-key>`; required for privileged HTTP and scheduled operations. |
| `WALLET_MASTER_MNEMONIC` | Dedicated BIP-39 phrase, generated privately and backed up; stable custody input for funded deployments. |
| `POLYGON_RPC_URL` | Optional dedicated Polygon Mainnet RPC URL, followed by four public fallback endpoints. Provider tokens in a custom URL are secrets. |
| `ONRAMP_WEBHOOK_SECRET` | Secret for the configured Onramper HMAC-SHA256 callback contract. |
| `ALCHEMY_WEBHOOK_SIGNING_KEY` | Optional Alchemy activity-webhook signing key. |
| `MORALIS_WEBHOOK_SECRET` | Optional Moralis Streams signing secret. |
| `SUPABASE_ANON_KEY` | Optional server alias for the public anon key used by nickname login; the request-scoped auth client can fall back to the service key. |

`PUBLIC_ONRAMP_OFFRAMP_ENABLED=false` is a **non-secret, Functions-scoped capability flag**, despite its prefix. Set it to the literal `true` only after merchant sell/card-payout approval; the server returns that capability to the withdrawal UI. It does not replace provider approval, authentication, balance checks, or KYC limits.

Netlify supplies `URL`, `DEPLOY_URL`, and `DEPLOY_PRIME_URL` for site/CORS context. `netlify.toml` sets `NODE_VERSION="22"`. If a site-level `AWS_LAMBDA_JS_RUNTIME` override exists, remove it or set `nodejs22.x` in Netlify's UI/API; there is no supported `[functions].node_version` TOML setting.

### Commands and verification

```bash
npm run dev          # Astro development server
npm run check        # Svelte / TypeScript diagnostics
npm run test:unit    # Offline custody, serverless, accounting-client and proof tests
npm run test:sql     # Full 0001–0011 chain and settlement/concurrency tests in Docker
npm run build        # Static production output in dist/
npm run preview      # Preview the static build
```

Install the browser and run the E2E suite with port 4321 free:

```bash
npx playwright install chromium
# On Linux, use --with-deps if browser system dependencies are missing.
npm run test:e2e
```

Playwright builds and previews the site with a fake Supabase project and mocks Auth, database, chain/provider responses, and Realtime. The two merchant-only cases run with a dummy widget key:

```bash
TEST_ONRAMP_API_KEY=merchant-test-key npm run test:e2e -- --grep 'embedded gateway|enabled merchant'
```

For an existing system Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/path/to/chromium`. SQL tests create and remove an isolated PostgreSQL 16 container; they never connect to your Supabase project. Tests do not move live funds.

### Deployment and release status

Follow [DEPLOY.md](DEPLOY.md) for migration order, environment scopes, Auth/Realtime setup, provider signatures, custody funding and smoke tests. The [0010 audit report](docs/codebase-audit.md) records the tested baseline, dependency advisories and remaining integration work. Passing local tests does not verify live merchant approval, camera/CV ingestion, chain liquidity or complete production readiness.

Further references: [micro-stakes and RPC resilience](docs/micro-limits-and-rpc.md), [HD custody](docs/hd-wallet-custody.md), [deposit/withdrawal operations](docs/real-payment-gateway.md), [live rooms and tournaments](docs/live-rooms-and-tournaments.md), and [audit findings](docs/codebase-audit.md).

## Самостійна робота · DealerDAO Studio

Для локального перегляду потрібні Node.js 22 та npm. Запустіть `npm ci`, потім `npm run dev`. Головна містить галерею студії, демонстраційні відгуки, калькулятор банкролу й опис перевірки роздач. Каталог кімнат, сторінки «Про нас» і контактів доступні з навігації та підвалу.

- `src/layouts/Layout.astro`, `src/components/header/ThemeToggle.svelte` і `src/styles/editorial-theme.css` відповідають за теми й Rift Transition.
- `src/scripts/editorial-motion.ts` керує реакцією сітки, нахилом карток і появою секцій.
- `public/data/data.json` містить демонстраційні відгуки. Fancybox 5 і Swiper 11 завантажуються з jsDelivr поруч із відповідною секцією. За відсутності CDN залишаються доступними прямі посилання на фото й статичний список відгуків.
- `public/assets/studio/` містить оригінальні ілюстративні зображення, згенеровані за допомогою OpenAI Image Generation й оптимізовані у WebP.
- Контактна форма перевіряє введені дані локально і створює поштову чернетку за окремою дією. Надсилання відбувається в поштовій програмі.
- Для Vercel Web Analytics увімкніть Web Analytics у проєкті й додайте `PUBLIC_VERCEL_ANALYTICS=1` до середовища збірки Vercel. На інших збірках цей скрипт не завантажується.

Команди перевірки — `npm run check`, `npm run test:unit`, `npm run test:e2e` і `npm run build`.
