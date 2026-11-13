# Real Polygon deposits and gateway checkout

## Deployment

1. Apply `0007_real_gateway_and_onchain_deposits.sql` after migrations 0001–0006.
   The requested 0006 filename was already occupied by the signup repair. The new
   migration is transactional/idempotent. Audit historical duplicate tx hashes
   before applying: the unique index intentionally fails on duplicate history.
2. Configure Netlify build variable `PUBLIC_ONRAMP_API_KEY` using your Onramper
   merchant key. Configure Functions-only `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY`, `WALLET_MASTER_MNEMONIC`, `ONRAMP_WEBHOOK_SECRET`,
   and `POLYGON_RPC_URL` (default https://polygon-rpc.com). Apply HD migration 0005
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
