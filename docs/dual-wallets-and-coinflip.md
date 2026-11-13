# Dual vaults and coin flip

## Apply

Run `supabase/migrations/0004_dual_wallets_and_coinflip.sql` in the Supabase SQL
Editor after the existing wallet migration (0003). It is transactional and safe
to run again. It backfills loss addresses without changing active balances and
never resets an existing house balance. Deploy the frontend after applying SQL;
the widget reports an unavailable RPC if the migration is missing.

The initial 100,000 USDT house treasury is **demo book liquidity**, not proof of
on-chain funding. Wallet addresses remain deterministic placeholders. Neither
active nor loss addresses have private keys or actual HD derivation in this
change. Do not send real funds to these placeholders. `derivation_index` reserves
the paths `m/44'/60'/0'/0/{index}` and `m/44'/60'/1'/0/{index}` for future custody.
Logical vault separation alone does not establish AML compliance.

## Accounting

A loss moves the stake from active balance to the same player's loss vault; the
house receives nothing. A win increases active balance by the stake as net
profit, funded first by the loss vault and then by the house. The original stake
is never deducted on a win, so `payout_total = 2 × stake` describes gross payout,
not an additional credit. Locks on wallet and singleton house rows serialize the
fund checks, movements, round log, transaction log, and seed rotation.

Every wallet insert/update derives `unsettled_delta_usdt = balance_usdt -
onchain_settled_usdt`, including existing sandbox deposits. This migration leaves
settled amounts at zero unless a trusted settlement integration sets them. It
does not treat old book balances as confirmed chain funds.

Transactions reuse the existing enums: a loss is a completed `withdrawal`, a win
is a completed `deposit`, both with `direct_crypto` and a `game_round_id` link.
These are NET book adjustments, not actual chain transfers. Financial reports
and external-deposit statistics must distinguish them using `game_round_id`.

Dealer P2P clearing has the wallet balance/delta fields and reserved
`game_type = 'dealer_table'` foundation. Dealer matching, escrow liabilities,
dealer rounds, settlement jobs, and withdrawal chain transfers are not implemented
by this coin-flip RPC. Dealer losses must not be counted as both owned loss funds
and spendable clearing collateral without recording the matching liability.

## Commit and reveal

1. Authenticated clients call `get_coin_flip_commitment(p_user_id)` before betting.
   Its SHA-256 hash commits to a private random 256-bit server seed.
2. `play_coin_flip(p_user_id, p_bet_amount, p_choice, p_expected_seed_hash)` locks
   funds, rejects insufficient balance/liquidity or a stale commitment, and derives
   the outcome. The optional fourth argument preserves three-argument calls; the
   browser always supplies its observed commitment.
3. `SHA256(UTF8(seed + ':outcome'))` first byte even means heads; odd means tails.
   The seed is revealed with the round. `SHA256(UTF8(seed))` must match the prior
   commitment. The browser independently verifies both hash and outcome.
4. A new hidden seed and next commitment replace the old seed atomically. Reusing
   an observed commitment rejects a repeated submission without a second wager.

Unrevealed seeds have RLS and no public/authenticated table privileges. Users can
read only their own revealed rounds; authenticated users can read house liquidity
but cannot write it. Future seed secrecy depends on the server/database remaining
trusted; this is a reproducible commit/reveal demonstration, not an external audit.

## Tests

- `npm run check`: Svelte/TypeScript component diagnostics.
- `npm run build`: all 21 static pages.
- `npm run test:e2e`: Chromium with mocked Supabase HTTP/WebSocket responses.
- `npm run test:sql`: real PostgreSQL 16 in a disposable Docker container; checks
  legacy-row backfill, migration reruns, new-wallet provisioning, all payout
  branches, money conservation, delta invariants, row-level access, private seeds,
  invalid bets, rollback on rejection, and two concurrent bets using one commitment.

Browser tests never execute against a live Supabase project. The SQL test uses
only its disposable database and requires Docker. Production migration execution
and live Supabase integration are separate deployment steps.
