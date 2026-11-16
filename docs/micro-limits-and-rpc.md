# Micro-stakes and Polygon RPC resilience (0011)

Apply `0011_micro_limits_and_rpc_resilience.sql` after 0010, then deploy the matching frontend and Netlify Functions. The migration is transactional and repeatable. It updates RPC definitions and the round-ledger CHECK constraint while preserving hardened privileges, wallet-first locks, the loss-pool-first waterfall, idempotent withdrawals and delta triggers.

## Limits

| Operation | Minimum | Precision |
| --- | --- | --- |
| Coin Flip wager | 0.01 USDT | Two decimal places |
| All six canonical live-room wagers | 0.01 USDT | Two decimal places |
| Direct Polygon USDT withdrawal | 0.05 USDT | Two decimal places |

The frontend and HTTP withdrawal handler share `src/lib/limits.ts`; SQL validates the same thresholds before moving balances. Fiat on-ramp and provider-managed off-ramp flows retain their own eligibility and amount requirements. This change does not promise a fixed Polygon gas cost; signing still checks actual POL liquidity and gas estimates.

Coin Flip chips: **$0.01, $0.05, $0.10, $1, $5, $25**. Live-room chips: **$0.01, $0.10, $1, $5, $25, $100**. Existing room maximum wagers and rolling withdrawal/KYC limits remain enforced. Fractional cents, non-finite/negative values and sub-minimum amounts are rejected. Live-game gross payouts retain the existing downward cent truncation, so a 1.95× win on a 0.01-USDT wager returns 0.01 USDT gross.

## Ordered RPC pool

The normalized, deduplicated pool starts with a valid `POLYGON_RPC_URL`, when configured, then:

1. `https://polygon-bor-rpc.publicnode.com`
2. `https://1rpc.io/matic`
3. `https://polygon.drpc.org`
4. `https://polygon-rpc.com`

Surrounding quotes/whitespace are removed, canonical URL duplicates are collapsed, and unsupported/malformed URL values cannot disable the public pool. Keep a dedicated provider first for production capacity and privacy; public endpoints have their own rate limits and see fallback requests, including signed-transaction broadcasts when used.

Deposit verification tries providers in order, with **10 seconds per endpoint**. HTTP failures (including 429/5xx), network/timeouts, malformed responses and provider RPC failures advance to the next endpoint. Invalid JSON-RPC request/parameter errors stop with the fixed `Polygon RPC failed` message; an exhausted pool returns `Polygon RPC unavailable` without reflecting credentials or URLs. A valid `null` receipt remains a pending receipt, rather than an outage.

Interactive withdrawals and scheduled reconciliation share viem `fallback(http(...))` clients with the same URL order, no ranking, 10-second HTTP timeouts and one pool pass per request. HTTP/timeout exhaustion is normalized to `Polygon RPC unavailable`. Broadcast retries reuse the already persisted signed bytes; they do not generate a second withdrawal, nonce or signature. Existing mainnet checks, canonical-block checks and 12 confirmations remain required.

A full failed pool can consume up to roughly 40 seconds with public endpoints alone, or 50 seconds with a distinct dedicated endpoint, per RPC method. Client/function deadlines can expire earlier. Deposit hash idempotency and persisted withdrawal request IDs handle uncertain responses; use the same ID when checking a pending withdrawal. Public fallbacks do not guarantee uptime or a complete operation within a function deadline.

## Production-only migration; optional manual test fixtures

Migration 0011 only changes wager/withdrawal minima and their supporting constraints/permissions. It never allocates capital, installs a funding helper, checks a sandbox flag, or seeds rooms, the treasury, or users. This holds even if an older database has `sandbox_enabled=true`. Production tables require actual backed reserves through the normal funding workflow.

Optional virtual room funding lives exclusively in [`supabase/manual/sandbox_seed.sql`](../supabase/manual/sandbox_seed.sql), outside the migration chain. The disposable SQL test harness explicitly runs it; production migrations never do. For an isolated, unfunded sandbox only:

```sql
-- ISOLATED TEST DATABASE ONLY: also enables the existing test-deposit faucet.
UPDATE public.deposit_configuration SET sandbox_enabled = true WHERE id = 1;
-- Then manually execute supabase/manual/sandbox_seed.sql in that test database.
```

The manual script refuses to run without opt-in, brings only the six canonical room reserves to at least 50,000 virtual USDT, and maintains the matching clearing liability. It preserves higher reserves and house availability, never credits players, and installs no callable helper. Running it again at target adds nothing. It creates test book capital, not real tokens or custody backing; keep its database/signers separate from funded production.

**If an earlier version of 0011 was already applied:** editing the migration file does not remove an existing database function or undo previous test funding. Run [`supabase/manual/remove_legacy_sandbox_helper.sql`](../supabase/manual/remove_legacy_sandbox_helper.sql) to remove the old `seed_sandbox_room_bankrolls()` entrypoint, then review/reconcile existing balances separately. The cleanup script changes no balances; do not blindly subtract test amounts from legitimate funds.

## Actionable withdrawal diagnostics

Withdrawal failures expose a bounded, redacted operational reason in `error`/`reason`. Missing POL gas, insufficient estimated-fee gas and missing USDT identify the affected signer; DB signature/schema errors identify the RPC and advise applying pending migrations through 0011 and reloading the PostgREST schema cache. After a confirmed migration, a database operator can request a cache refresh with `NOTIFY pgrst, 'reload schema';`.

Unexpected DB/provider messages are retained after credential, mnemonic, bearer/JWT, key/hash and URL redaction. The wallet UI displays the server's sanitized reason instead of substituting a generic error. Normal public messages still use the existing translations.

Diagnostics do not change settlement safety. An unsigned reservation is released only after its refund RPC succeeds. Signed/uncertain withdrawals or an unconfirmed refund remain `processing`, preserve the same request ID and show their diagnostic alongside the retry instructions. A receipt-query timeout does not trigger an unsafe refund.

## Verification

Run `npm run check`, `npm run test:unit`, `npm run test:sql`, `npm run build` and `npm run test:e2e`. SQL coverage proves balance preservation with either sandbox flag value, separate manual-fixture opt-in, all six rooms, cent-level conservation, five-cent reservation/finalization/refund, invalid precision, and migration reruns. Unit tests simulate RPC failures and verify both viem clients and the scheduled worker. Browser tests use a 0.38-USDT fixture for repeated Coin Flips, all live-room games and a 0.05-USDT withdrawal, including live balance updates and EN/UK minimum copy. Provider, chain and signer fixtures remain offline.
