# Codebase audit — 2026-11-14

Scope: `src/`, all Netlify handlers and shared server helpers, migrations 0001–0009,
configuration, deployment documentation, and the financial/browser test suites.
Corrections for existing databases are in `0010_codebase_audit_hardening.sql`.

## Findings fixed

| Area | Finding and correction |
| --- | --- |
| Build / QR | The static `qrcode` default import produced an unused SSR import warning. Load it only in the browser; catch generation failures and clear stale QR images. |
| Localization | Wallet, withdrawal, live-room and tournament controls had untranslated labels, statuses, dynamic amounts, outcomes, proof labels, errors and accessibility text. Add reactive EN/UK rendering, template translations and coverage tests, including nested header controls. Preserve addresses, seeds and player nicknames. |
| Language switching | DOM translation could restore an obsolete English value after a dynamic update. Refresh the original-text cache; audited Svelte widgets now own their translations. |
| Duplicate keys | No duplicate `EN_UK` keys remained on current main. Retain the duplicate-key regression and verify EN/UK language-store key parity. |
| Dead code | Remove unused legacy profile/balance stubs, obsolete mock room API, unused deposit-insert helper, nonexistent sandbox URL builder and unused country lookup. Keep the explicitly gated sandbox deposit RPC and labeled tournament demo. |
| Server configuration | Deposit handlers used raw environment values while provisioning/withdrawals sanitized them separately. Centralize URL fallback, service key, mnemonic and Polygon RPC normalization. Normalize webhook signing secrets as well. All server clients go through the HTTP-only WebSocket-compatible factory. |
| HTTP contract | Unify JSON/no-store headers, POST method guards, same-origin CORS policy and OPTIONS preflight. Withdrawal limits now use POST with `{"action":"limits"}`; update UI, mocks and documentation together. The Netlify scheduled reconciler remains a scheduled job, with safe top-level failure handling. |
| Error handling | Replace broad error-message substring reflection with fixed public allowlists, shared credential/token/URL redaction and a top-level catch. Retain sanitized provisioning diagnostics. Browser widgets show translated public errors instead of transport/SQL diagnostics. |
| Receipt safety | Check receipt transaction identity before handling a reverted withdrawal, so an unrelated receipt cannot trigger a refund. |
| Fresh migrations | Migration 0001 contained invalid SQL apostrophe escaping. Migration 0003 skipped upgrading its legacy transaction table. Correct escaping; archive legacy history privately and preserve IDs, amounts, statuses and existing profile funds when building the wallet ledger. |
| SQL test coverage | The previous bootstrap substituted profiles/rooms/transactions and skipped 0001–0002. Test the actual full migration chain, including a real legacy balance/history fixture and repeatable upgrades. |
| Ledger types | Extend the enum to support deposit, withdrawal, bet, win, payout, tournament_buyin and tournament_prize. Verify pending/processing/completed/failed statuses. Use distinct game and tournament ledger types and reclassify identifiable historical game/prize rows. |
| Tournament references | Link new buy-ins to entries. Give buy-ins and prizes separate unique indexes, so one entry can have both without blocking its prize or allowing duplicate credits. Historical unlinked buy-ins are preserved rather than guessed. |
| Settlement locking | Normalize withdrawal transitions to wallet → transaction → job locking, matching preparation/gameplay; lock idempotent request reads and reject signing/claiming terminal jobs. Validate saved transaction/hash shapes. Preserve durable signed state and existing ambiguous-broadcast/refund rules. |
| Accounting consistency | Keep the wallet delta trigger as the single source of `balance_usdt - onchain_settled_usdt`. Exercise coin-flip loss-pool-first settlement, live-room payouts/pushes, tournament buy-ins/prizes, withdrawal reservation/finalization/refunds and concurrent overspending attempts. |
| Internal withdrawal destinations | A withdrawal to another custodial address cannot be credited through the existing globally unique chain-hash deposit ledger. Reject active/loss/house custody destinations before reserving funds; tell the player to use an external Polygon address. Internal account transfers need a separate ledger flow. |
| Checkout RLS | Client checkout inserts could populate newer tournament/withdrawal references. Require an owned Polygon USDT checkout with no game, tournament, settlement, withdrawal or failure references. |
| Definer security | Pin every public SECURITY DEFINER function to `pg_catalog, public, extensions`. This retains `public`, protects built-ins and supports Supabase pgcrypto placement. Revoke player schema CREATE privileges. |
| Profile / verification | Self-editable profile columns and local store helpers could display fabricated verification. Restrict profile UPDATE to nickname/country/state. Read verification from trusted KYC records and Auth factors; remove local fake 2FA/KYC activation. Until enrollment/provider integration exists, controls explicitly report unavailable and do not change verification. Email linking now calls Supabase Auth and requires its confirmation flow. |
| Nickname login | The browser called an email lookup unavailable to signed-out users. Add a POST server endpoint that privately resolves the nickname and authenticates the password through Supabase Auth before returning a session. Restrict email lookup execution to service_role; unknown names return the same invalid-credentials response. |
| Wallet synchronization | Transaction-history retries could block later balance refreshes. Decouple history loading, ignore stale history responses and prevent a previous account's wallet replacing the current wallet. Existing explicit refreshes and Realtime feed the same header/modal balance store. |
| Withdrawal UI state | Clear pending requests/limits/checkout state only when the account ID changes. A same-account wallet refresh previously reran reset logic and erased completion state. Retain request IDs across uncertain outcomes, refresh balances after failures, and guard late limit responses. |
| Private round state | Guard asynchronous room-history/proof verification and tournament responses against logout/account changes so old private results cannot repopulate the new account's UI. |
| Embeds / documentation | Keep the supplied YouTube embed and Onramper URLs. Existing X-Frame-Options protects these pages from framing and does not block their child iframes; no CSP currently restricts frame-src. Permissions-Policy allows Onramper payment/camera. Replace the real Supabase URL in DEPLOY and the project reference in .env.example with placeholders. |

## Validation

- `npm run check`: 0 errors, 0 warnings.
- `npm run test:unit`: 42 passed.
- `npm run test:sql`: disposable PostgreSQL 16; full 0001–0010 chain, repeatable corrective migration, settlement/RLS/privilege checks, concurrent commitment replay and concurrent withdrawal reservations.
- `npm run build`: 22 static pages; no compiler/Vite warnings. All Netlify entrypoints also bundle for Node 22, import successfully and enforce their request guards.
- `npm run test:e2e`: 28 passed, 2 merchant cases skipped in the default configuration; both merchant cases passed separately with a dummy key. Chromium; auth, signup, wallet/QR, deposits, coin flip, withdrawals, live rooms, tournaments, Realtime and EN/UK round trips. Merchant-enabled branches run without contacting a live payment provider.

Tests use local fixtures and mocked chain/provider responses. They do not apply a
production migration, inspect production secrets, sign with a live mnemonic or
transfer real funds. A mocked iframe verifies application embedding and URL
configuration; provider availability/merchant approval still requires a live
merchant smoke test.

## Deployment and remaining limitations

Deploy the new server functions together with migration 0010 and the frontend.
Apply the enum-addition transaction before the correction transaction (the file
contains explicit COMMIT boundaries). Existing databases need only 0010; fixes to
0001/0003 support fresh installations. Migration 0010 does not reset balances,
re-key wallets, delete history or enable sandbox credits. Back up the database and
verify the ledger against chain balances before funding; the historical seeded
house book balance is not proof of on-chain reserves.

Keep a stable, high-entropy, backed-up custody mnemonic. The previously requested
deterministic custom-secret/service-key fallback remains compatible; rotating
its effective input changes derived addresses and is rejected for established HD
wallets. Do not treat a public/default fallback or a weak custom phrase as live
custody key material.

Actual 2FA enrollment/challenge UI, KYC provider onboarding, merchant off-ramp
approval, stalled signed-withdrawal fee replacement and tournament cancellation/
unclaimed-reserve policy are operational/feature follow-ups. A pending signed
withdrawal is deliberately retained for reconciliation rather than refunded on
an uncertain broadcast. Live-room CV telemetry and tournament demo standings
remain explicitly simulated.

### Dependency advisories

`npm audit --omit=dev` reports **14 affected packages**: 1 critical, 7 high and
6 low, including indirect advisory chains. This is not a clean dependency audit.
The current Astro 5 and @astrojs/svelte 7 ranges have no in-range patched upgrade
for the reported Astro/Svelte renderer issues. Other reports include sharp
(native image libraries), Zod, deepmerge and esbuild. Dependency versions are
unchanged; forcing incompatible transitive versions would not establish a safe
fix. Plan and test a supported framework/integration upgrade before declaring the
application ready for unrestricted live funding.

This site builds static HTML; the Astro SSR/server-island/image endpoints named
in several advisories are not deployed by this configuration, and templates are
repository-controlled. Netlify custody functions run separately. Those facts
reduce exposure but do not replace upgrading affected dependencies. Relevant
advisory examples:

- Astro AVIF/image RCE: https://github.com/advisories/GHSA-26w7-cxv4-gfx2
- Astro renderer XSS: https://github.com/advisories/GHSA-mh32-jxcr-mh9f
- Svelte integration slot XSS: https://github.com/advisories/GHSA-f4j9-crrj-867q
- sharp native libraries: https://github.com/advisories/GHSA-wq5f-xc86-pv6w
- Zod collection memory exhaustion: https://github.com/advisories/GHSA-mrhx-c7xc-m3w5
