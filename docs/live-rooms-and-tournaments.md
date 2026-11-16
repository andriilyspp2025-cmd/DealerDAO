# Live room settlement and tournament arena

Apply migration `0009_live_rooms_and_tournaments.sql` after 0008, then deploy the
new static build. Existing deposits, withdrawals and Coin Flip remain available.
No production migration, funded bet or transfer was performed in repository tests.
The PR is intentionally left open for owner review.

## Canonical rooms and backing

All six room slugs are seeded with live status, limits, game type and canonical
dealer names. Initial production spendable dealer bankroll is **zero**. Migration 0011 lowers canonical minimum wagers to **0.01 USDT** without allocating any reserves. Optional virtual test funding is a separate manual script outside migrations. See [micro-stakes and sandbox funding](micro-limits-and-rpc.md). Legacy marketing
bankroll fields and illustrative card previews are not converted into real funds.
An operator must allocate existing house book reserves using the service-only
`fund_live_room(room_slug, amount, dealer_user_id)` RPC before real wagers can pass.
An optional real dealer profile ID creates/assigns its public.dealers row. The
existing dealers.id FK requires a real profile/auth account: the migration does
not fabricate auth users or counterfeit dealer profiles. Dealer identities are
seeded in room metadata until the operator assigns verified dealer accounts.

Funding subtracts house balance and adds room reserve plus the house
`dealer_clearing_liability_usdt` aggregate. Settlement moves player book funds
against the room's reserve and changes that aggregate by the opposite net player
result. It does not debit the house's available balance a second time. Total
player balance + room reserve is conserved. On-chain settled holdings are unchanged
by gaming; the existing wallet delta trigger recomputes book minus settled amount.
Actual custody backing/replenishment is still an operator responsibility.

`play_live_room_round` locks player wallet, room, all relevant race tournaments in
ID order, then house and the player's seed. Tournament joins/hands use wallet then
tournament then house where needed; there is no house-to-room reverse lock order.
The stake, room min/max, and maximum selected-bet net win are checked before any
seed is consumed or funds moved. Pushes leave balances unchanged. Every round gets a completed transactions ledger row linked to the game_rounds
audit, including a zero-net push row. Amount constraints allow zero only for
linked game audit rows; external deposits and withdrawals remain positive.

## Exact game rules and proof

- Blackjack uses a single shuffled 52-card deck. Player and dealer automatically
  draw to 17 and stand on soft 17; there are no hit/stand, split, insurance, or
  surrender choices in this main-bet terminal. Natural blackjack pays 2.5x gross,
  standard win 2x, push 1x, loss 0x.
- European roulette uses all 37 pockets. Zero loses red/black/even/odd and pays
  36x gross on green_zero. Byte rejection sampling avoids modulo bias.
- Baccarat uses natural 8/9 and standard player/banker third-card tableau rules.
  Player pays 2x, banker 1.95x including commission, tie 9x. A tie pushes main bets.
- Hold'em evaluates all 21 five-card combinations from seven cards, including
  ace-low straights, grouped kickers and split pots. It is a heads-up showdown,
  not a street-by-street multiplayer betting engine.

The server commits a hidden random seed hash before receiving the play call's
client seed/choice. SHA-256 of `seed:client_seed:nonce:card_id` sorts a deterministic
single deck; wheel rejection draws hash `seed:client_seed:nonce:wheel:counter`.
A successful round reveals the seed and rotates to an unrelated next seed.
The browser sends the observed hash, checks nonce and client seed, and independently
reconstructs cards, wheel, multipliers and summary. A stale commitment rejects
without charging. Failed responses trigger a history read rather than automatic
re-betting. All private upcoming seeds have RLS and no client table grants.

CV telemetry is **simulated recognition data** derived from the dealt outcome,
with illustrative 99.4% confidence. It is explicitly labeled in the HUD and is not
live optical evidence from the broadcast. A real camera/CV ingestion service is
not connected by this change. Room liquidity and tournament entries use Supabase
Realtime; history/proofs remain private to each player under existing round RLS.

## Tournament money vs demo standings

The two canonical events are seeded in demo mode with fictional competitors,
250,000 starting chips, showcase prize amounts, and the requested broadcast URL.
Anonymous/offline/demo UI actions use deterministic local virtual chips and never
change the authenticated wallet. Failed funded RPCs show errors; they do not
silently turn a funded hand into a purported cash result.

Activate an event before registration using service-only
`fund_tournament(slug, actual_sponsor_amount, buy_in)`. It debits existing house
funds, deletes fictional demo entries, and replaces virtual prizes with actual
reserved funds. Funded registration deducts buy-in once and adds it to the pool.
Elimination requires at least two active entrants, preventing a lone registration
from immediately capturing the sponsored first prize. The first hand closes registration; joining an existing entry is
idempotent. Race registration closes at ends_at, and only settled net live-table
wins award points. Ranks update under tournament locks. A race cannot be claimed
before ends_at.

Elimination hands are a committed-seed simulation: the first byte of SHA-256 of
`seed:strategy:nonce:0` gives a 50/50 stage (even loses, odd wins). Entire stacks transfer to the rival/winner, conserving chips. Elimination
positions are frozen in reverse knockout order; the final survivor is position 1.
This is a clearly described tournament-stage simulator, not a poker-hand evaluator
or a mechanism tied to the external YouTube broadcast. Strategies alter the hash
input, not a promised skill advantage. Upcoming tournament seeds are private and
rotated; the UI exposes the revealed commitment proof.

Only when the event finishes can each real entrant claim their fixed 45%, 27%,
18%, 5%, 5% position prize. Each claim credits only that caller's wallet and writes
one unique prize ledger row. Completed claims are idempotent; remaining reserve
cannot go negative. Missing/unclaimed prize positions remain reserved, not silently
redistributed. Bounties are knockout counts, not additional unbacked cash. Separate
cash bounty funding, entry cancellation refunds, operator cancellation/closeout,
prize redistribution, and trusted human-dealer/CV result attestation are outside
this milestone and must be added before offering those production policies.

The existing YouTube URL is a supplied broadcast/showcase embed; availability and
rights remain with the publisher. No CSP blocks YouTube and X-Frame-Options on the
site does not prohibit child embeds. The requested allow/referrer/fullscreen
attributes are set.

## Verification

Run `npm run check`, `npm run test:unit`, `npm run test:sql`, `npm run build`, and
`npm run test:e2e`. Unit tests cover all four game's multipliers and boundaries,
telemetry, deterministic replay, poker ranking, demo elimination and duplicate
translation keys. Static SQL golden vectors cross-check the independently written
browser and PostgreSQL engines. SQL tests cover atomic bankroll/delta accounting,
limits, solvency, stale proofs, demo isolation, registration, funded one-time prize
claims, elimination, leaderboard points and time-gated race payouts. Browser tests
cover Blackjack and Roulette terminals, wallet refresh, proofs, broadcast attributes,
format switching, and demo knockouts/standings. These tests use mocked providers
and disposable PostgreSQL; they do not establish live camera or funded deployment
validation.
