# Real Polygon deposits and gateway checkout

## Deployment

1. Apply pending migrations in numerical order through 0011. Deposit settlement is introduced by `0007_real_gateway_and_onchain_deposits.sql` after 0001–0006.
   The requested 0006 filename was already occupied by the signup repair. The new
   migration is transactional/idempotent. Audit historical duplicate tx hashes
   before applying: the unique index intentionally fails on duplicate history.
2. Configure Netlify build variable `PUBLIC_ONRAMP_API_KEY` using your Onramper
   merchant key. Configure Functions-only `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY`, `WALLET_MASTER_MNEMONIC`, `ONRAMP_WEBHOOK_SECRET`,
   and `POLYGON_RPC_URL` (optional dedicated URL, followed by the shared ordered public failover pool). Apply HD migration 0005
   and verify ownership/backups before funding addresses.
3. Configure the merchant to deliver callbacks to
   `https://YOUR_SITE/.netlify/functions/onramp-webhook`. The Onramper adapter
   accepts a hex HMAC-SHA256 of the EXACT raw request body in
   `x-onramper-webhook-signature` or `x-webhook-signature`. Confirm your merchant's
   enabled callback schema and signing protocol against this contract; do not
   disable verification if your provider uses a different protocol.
4. Checkout parameters include buy mode, usdt_polygon, USD, defaultAmount,
   active-wallet mappings, partnerContext/externalCustomerId = pending ledger UUID,
   and dark/gold colors. Ensure the provider returns that UUID and a blockchain
   txHash/transactionHash on completed/paid/settled deliveries. The adapter accepts
   root fields or a `data` object. Unknown schema or missing hashes cannot credit.
5. Optional Alchemy Address Activity uses `x-alchemy-signature` and
   `ALCHEMY_WEBHOOK_SIGNING_KEY`, with transfers in `event.activity` (hash/to).
   Moralis Streams uses `x-signature`, `MORALIS_WEBHOOK_SECRET` (the Streams signing
   API secret), and `erc20Transfers` (transactionHash/to). Its signature is Keccak
   of JSON.stringify(parsed body) + secret. Register the HD addresses with your
   activity provider and update subscriptions as users register. Subscription
   creation is operator configuration, not automatic in this change.

No real merchant credential or funded transfer was available in development.
Before enabling payments, test an actual provider checkout, signed callback,
small funded transfer, confirmations, retry, and manual/callback race on your
configured deployment. Provider checkout/payment-method availability and iframe
permissions must be enabled on the merchant account. The popup link is available
if embedded checkout is blocked by the provider/browser. This repository does not
claim live merchant or chain integration has been exercised by mocked tests.

## Trust and settlement

The iframe cannot credit funds. Its messages must match BOTH origin and iframe
source; they only request an authenticated ledger refresh. Realtime and a 5-second
poll reconcile the exact pending checkout UUID with completed server status.

`verify-onchain-deposit` requires a verified Supabase bearer token. It obtains the
recipient from that user's HD wallet, not from the request. `onramp-webhook` checks
its provider signature before using a service-role client. Declared outAmount,
cryptoAmount, fiat amounts, and provider status never establish token value.
Both paths fetch Polygon receipts and check chain ID 137, successful execution,
canonical block hash, at least 12 confirmations, ERC-20 Transfer topic, allowlisted
contract, and exact recipient. Receipt amounts are summed using BigInt.

Contracts (6 decimals):
- Polygon USDT: `0xc2132D05D31c914a87C6611C10748AEb04B58e8F`
- Native Polygon USDC: `0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359`

Bridged USDC.e and all other contracts/networks are rejected. Transactions that
send both supported currencies to the same recipient require manual review.
Because the requested ledger has one unique tx hash, one transaction cannot be
credited to multiple users. Single-recipient transfers are the supported flow.
Book balances remain two-decimal USDT units: USDC is accounted at nominal 1:1,
raw token quantity retains six decimals, and credits truncate to cents (never
round up). Transfers under 0.01 cannot be credited. Automated dust settlement,
FX/depeg handling, and reorg reversal after 12 confirmations are not implemented.

SQL acquires a hash advisory lock and wallet row lock, inserts/completes a deposit,
and increments balance_usdt AND onchain_settled_usdt in one transaction. A repeat
hash with the same owner/amount/currency returns credited=false; reassignment is
rejected. A later gateway callback can mark its pending checkout completed with
settled_by_transaction_id pointing at the manually credited row, without adding
funds a second time. Reports must exclude these linked reconciliation rows when
summing deposits. The browser never calls privileged settlement RPCs.

Legacy process_deposit_transaction is now service-only. Sandbox minting is
explicitly disabled in deposit_configuration by default and never increments
onchain_settled_usdt. Enable it only in an isolated non-funded sandbox database;
do not enable demo minting alongside a funded house or real withdrawals.

## Verification and operations

Authenticated request: POST `/.netlify/functions/verify-onchain-deposit` with JSON
`{"txHash":"0x…"}`. The UI offers the same flow and generates a real SVG address QR.
Activity/webhook verification failures return retryable 503; retain deliveries
and retry after confirmations. Unsupported activity for unrelated addresses is
ignored. Configure provider retries and RPC capacity. Owner verification returns
an explanatory error so users can retry after confirmations.

Run `npm run check`, `npm run test:unit`, `npm run test:sql`, `npm run build`, and
`npm run test:e2e`. For the embedded checkout regression, use
`TEST_ONRAMP_API_KEY=test PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --grep 'embedded gateway'`.
Tests mock providers/RPC and use disposable PostgreSQL; they never move real funds.

## Polygon USDT withdrawals (0008, updated by 0010–0011)

Apply migrations 0008 through 0011 in order after 0007 before deploying the current withdrawal
functions. The new enum value is used by RPCs after migration commit. Run all SQL
Editor statements, including COMMIT, before testing a withdrawal. Apply only pending versions; replaying 0008 over 0010/0011 would undo their function hardening and micro limits. No deployment, signing with a production mnemonic, or live transfer
is part of repository tests.

The Wallet modal now offers Deposit / Withdraw. Withdraw defaults to Crypto
(USDT), supports a destination address or MetaMask account, cent amounts >= 0.05,
25% / 50% / MAX balance presets, server-calculated limits, status checking, and
Polygonscan links. POST `/.netlify/functions/process-withdrawal` with
`{"action":"limits"}` returns the current user's rolling 24-hour usage and limit.
Authenticated POST also accepts
`{destinationAddress, amount, requestId}`; requestId is optional for raw API callers
but strongly recommended. The UI always generates/persists one UUID before the
first attempt and reuses it after timeouts or pending responses. Reusing an ID
with another destination/amount is rejected. Never retry an uncertain payment
with a fresh ID. Use a stable client requestId if integrating another caller.

Limits are 100 USDT by default, 2,000 for a verified Supabase auth.mfa_factors
record, and 50,000 for a service-maintained Sumsub approved level >= 2 record in
public.kyc_status. Client-editable profile tier and the existing demonstration
2FA/KYC buttons cannot elevate withdrawal limits. Migration 0008 revokes client
writes to kyc_status. Existing trusted KYC integrations must write through the
service role. Daily usage excludes coin-flip losses and counts pending,
processing, and completed withdrawals with a destination over the last 24 hours.

Preparation locks the player's wallet, validates balance and limits, reserves the
playable amount, and records processing status atomically. Settled chain balance
is unchanged until confirmed active-wallet payout; unsettled_delta is maintained
by the existing trigger. Failures before durable signing refund playable balance
exactly once. A confirmed reverted transaction also refunds USDT; spent gas is not
refunded. Signing uses only server-side derived accounts with the shared mnemonic
normalizer, sanitized env values, and HTTP-only Supabase client factory.

The signer first checks the active HD wallet's chain USDT and POL balance. If it
cannot fund the whole transfer, it checks house path `m/44'/60'/2'/0/0`, with address
verification against house_treasury. Fund house with **real Polygon USDT and POL**
for gas; its demonstration book balance is not chain liquidity. Active wallets
also need POL for gas to send their own deposits. The loss vault is never a signer.
The current implementation selects one signer for the whole payout, not a split
transfer or automatic gas top-up. Insufficient liquidity/gas triggers a safe refund
before signing. House-funded payout does not decrement house book balance again:
game wins already transferred that liability to the player. Operator reconciliation
must distinguish chain holdings from book liabilities; no automatic loss-vault
sweeping or treasury/gas replenishment is implemented.

Signer leases serialize app-generated nonces per address across users. Raw signed
transactions and their precomputed hash are durably stored in service-only
withdrawal_jobs **before** broadcast. Private keys/mnemonics are never stored.
A broadcast timeout cannot prove failure: these requests remain processing with
reserved funds and can replay only the same signed transaction. Success is only
reported after 12 canonical Polygon confirmations and a matching USDT Transfer
log, not merely broadcast acceptance. Active-funded completion reduces the
player's settled amount (floored at zero); house-funded completion leaves their
active chain holdings unchanged. The existing book-delta trigger stays consistent.

`reconcile-withdrawals` is a Netlify scheduled function every five minutes. On the
production deployment it rebroadcasts/reconciles stored signed payments and
refunds abandoned unsigned reservations after three minutes when no signing lease
is active. Pending signed transactions hold the signer lane until confirmed;
monitor this queue. Permanently dropped/underpriced or anomalous receipts require
operator review; automated fee replacement and unsafe timeout refunds are not
implemented. Never manually refund a signed transaction that could still execute,
and do not concurrently sign from these accounts outside the shared lease system.

### Fiat / Card (Off-Ramp)

Set `PUBLIC_ONRAMP_OFFRAMP_ENABLED=true` in Functions scope only after the merchant
has sell/card payouts enabled. The other method embeds the Onramper sell flow
(mode=sell, usdt_polygon, USD, amount, dark/gold theme) with a secure-popup link.
Without this capability flag or the public widget key, it shows an unavailable
message and directs the user to crypto withdrawal. The available playable balance
and server daily-limit progress remain visible. Card payouts occur through the
provider's own eligibility, KYC and settlement flow. The widget does not silently
sign/send custody funds to a provider address; users can use the Crypto method
with a verified provider deposit destination following provider instructions.
Automatic order funding, fiat payout callbacks, and off-ramp reconciliation are
not implemented by this foundation and must not be advertised as automatic card
withdrawals. Provider enablement cannot be inferred from a public API key alone.

Current micro limits, ordered RPC fallbacks and isolated sandbox room funding are documented in [micro-limits-and-rpc.md](micro-limits-and-rpc.md).

Withdrawal diagnostics retain redacted DB/RPC reasons and distinguish signer POL/USDT shortages. Signed payments and uncertain refunds remain processing; see [diagnostic and manual-fixture operations](micro-limits-and-rpc.md). Migration 0011 contains no funding or sandbox helper logic.
