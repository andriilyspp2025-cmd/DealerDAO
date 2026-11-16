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

## Optional 50,000-USDT sandbox room reserves

**Production behavior:** applying 0011 lowers wager/withdrawal limits but preserves existing room and house reserves. It does not create playable production capital. Real tables still require backed reserves allocated through the existing funding workflow.

As selected for micro-stakes testing, automatic room seeding is available **only in an explicitly enabled, isolated sandbox database**:

```sql
-- ISOLATED SANDBOX ONLY: this also enables the existing test-deposit faucet.
UPDATE public.deposit_configuration SET sandbox_enabled = true WHERE id = 1;
SELECT public.seed_sandbox_room_bankrolls();
```

If the flag is already enabled when 0011 runs, the migration calls the helper automatically. Otherwise the helper is installed but direct calls fail until the flag is enabled. Only `service_role`/database administration can execute it; players cannot enable the configuration or call the seeder.

The helper brings the six canonical `dealer_bankroll_usdt` values to **at least 50,000 each**, preserving higher existing amounts. It injects virtual test capital through the room funding workflow, increases dealer clearing liability by the allocated amount, and leaves house available balance unchanged after allocation. A repeated call adds zero when every room is already at target; a later explicit call can replenish reserves spent in sandbox rounds. The helper does not credit player wallets, move tokens, or establish physical custody backing.

Keep sandbox databases, seeds, credentials and signers separate from funded production. Do not enable this flag against a funded house: it also enables the existing test-deposit faucet and creates synthetic book capital. Disabling the flag later does not remove already-created virtual balances or make them backed; use a fresh/reconciled production database for funded operation.

## Verification

Run `npm run check`, `npm run test:unit`, `npm run test:sql`, `npm run build` and `npm run test:e2e`. SQL coverage includes a production-safe migration, sandbox opt-in/seeder permissions, all six rooms, cent-level conservation, five-cent reservation/finalization/refund, invalid precision, and migration reruns. Unit tests simulate RPC failures and verify both viem clients and the scheduled worker. Browser tests use a 0.38-USDT fixture for repeated Coin Flips, all live-room games and a 0.05-USDT withdrawal, including live balance updates and EN/UK minimum copy. Provider, chain and signer fixtures remain offline.
