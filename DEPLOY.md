# DealerDAO — Deployment Guide

Deploy the **Astro static frontend and six Netlify Functions together**, backed by Supabase Auth/PostgreSQL/RLS/Realtime and Polygon Mainnet. The repository's current schema includes migrations **0001–0011**. The [README](README.md) is the architecture, environment-variable and local-development reference; this guide covers deployment and operations.

## 1. Prepare Supabase and apply the schema

Use a separate Supabase project for development/staging. Before upgrading a funded database, take a recoverable backup, record existing migration versions, and reconcile wallet/house/room/prize liabilities against actual custody assets.

1. Obtain the project URL (`https://<your-project-ref>.supabase.co`), public anon key and server-only service-role key from Supabase settings.
2. For a **fresh project**, execute every file in `supabase/migrations/` in numerical order, **0001 through 0011**. These are Supabase migrations: they require its `auth` schema and roles. The SQL test harness supplies only a disposable local test substitute.
3. For an **existing project**, apply only migrations missing from its recorded history. A deployment through 0009 needs 0010 and then `0011_micro_limits_and_rpc_resilience.sql`; a deployment already through 0010 needs only 0011. Neither needs 0001 replayed. The historical 0001/0003 corrections support fresh installations and legacy-ledger upgrades.
4. Preserve the SQL files' transaction boundaries. In particular, 0008 adds `processing` before its function transaction, and 0010 explicitly commits new enum values before using them in indexes and financial RPCs. Do not wrap the entire sequence in an additional transaction that prevents those commits.
5. Use Supabase SQL Editor for a manually tracked rollout, or `supabase db push` with a CLI-linked project and a migration history consistent with the database. Inspect pending files before pushing; do not mark unapplied SQL as applied or replay earlier function definitions over 0010.

The resulting schema includes profiles and legal acceptance, wallets and delta triggers, typed transactions, private game seeds, house/dealer reserves, withdrawal jobs, live rounds, tournaments and entries. The consolidated signup trigger creates **both profile and wallet rows**. Migration 0010 pins SECURITY DEFINER paths to `pg_catalog, public, extensions`, restricts profile/checkout writes, and reserves nickname-email lookup for the service role.

Run `npm run test:sql` against Docker to verify the full migration chain through 0011 and settlement/RLS/concurrency regressions before rollout. That command does not migrate the deployed Supabase project.

## 2. Configure Netlify build and Functions scopes

Connect the repository with the intended production branch, currently `main`. [netlify.toml](netlify.toml) specifies:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Functions directory | `netlify/functions` |
| Functions bundler | `esbuild` |
| Build Node version | `22` |

No Astro SSR adapter is needed for this static frontend. Netlify still deploys the serverless backend from the Functions directory.

Configure the variables from [README — Environment Variables](README.md#public--build-time-configuration) in the correct **deploy context and scope**:

| Netlify scope | Variables |
| --- | --- |
| Builds | `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `PUBLIC_ONRAMP_API_KEY`; optional `SITE_URL` fallback. |
| Functions | `SUPABASE_URL` or the public URL fallback in Functions scope; `SUPABASE_SERVICE_ROLE_KEY`, `WALLET_MASTER_MNEMONIC`, `POLYGON_RPC_URL`; the signing secret(s) for enabled webhook providers. |
| Functions, optional | `PUBLIC_SUPABASE_ANON_KEY` or `SUPABASE_ANON_KEY` for nickname password authentication; otherwise its separate request-scoped auth client uses the existing service credential. |
| Functions, capability flag | `PUBLIC_ONRAMP_OFFRAMP_ENABLED=false`, changed to literal `true` only after merchant off-ramp approval. This flag is non-secret. |

Never prefix service credentials or the mnemonic with `PUBLIC_`, put them in repository files, or paste them into logs. Restrict production custody secrets to deliberate deployment contexts; use separate Supabase projects, seeds and provider accounts for previews.

`NODE_VERSION="22"` is already set under `[build.environment]`. Inspect any Netlify site-level `AWS_LAMBDA_JS_RUNTIME` override: remove an obsolete value or set **`nodejs22.x` through Netlify's environment UI/API**, then redeploy. Do not add unsupported `[functions].node_version` or a reserved runtime override to TOML. All server Supabase clients additionally use the shared HTTP-only WebSocket compatibility factory.

Public build variables are compiled into assets and require a rebuild when changed. Redeploy after changing Functions runtime configuration or secrets. Apply pending migrations and deploy compatible frontend/functions as one coordinated release; 0010's nickname-login grant and new server endpoint must be available together.

## 3. Configure Auth and Realtime

- **Email:** enable the Supabase Email provider, require email confirmation for the production onboarding policy, and configure production SMTP. Verify confirmation, resend and magic-link delivery with the deployed redirect origin.
- **URLs:** set Supabase Site URL to `https://<your-site>.netlify.app` or the production custom domain. Add approved auth redirect patterns such as `https://<your-site>.netlify.app/**`. Development projects may additionally allow `http://localhost:4321/**` and `http://localhost:8888/**` for Astro/Netlify dev.
- **Nickname login:** deploy `sign-in-with-nickname`. The browser sends a POST containing nickname/password; the function privately resolves email and authenticates through Supabase Auth before returning a session. Do not re-grant anonymous/player execution of `resolve_nickname` to work around a missing function.
- **OAuth:** configure provider credentials in Supabase and intentionally enable the matching flags in `src/config/auth.ts`. Google/Apple flags are disabled by default. An externally connected wallet can supply a withdrawal destination; that does not constitute wallet-based login.
- **Abuse protection:** review Supabase password protection, rate limits and CAPTCHA policy. Wire a real CAPTCHA UI/token into the affected signup/sign-in paths before requiring CAPTCHA on them; deployment variables alone do not implement that frontend integration.
- **Verification:** withdrawal tiers use verified Auth factors and service-maintained approved KYC records. Actual MFA enrollment/challenge UI and KYC-provider onboarding are follow-up integrations. Client profile fields or demo controls cannot raise limits.
- **Realtime:** verify that `wallets`, `transactions`, `rooms`, and `tournament_entries` are in the `supabase_realtime` publication and that owner-read policies remain intact. Migrations configure publication membership where the publication exists. Confirm deployed subscriptions refresh balances and standings; explicit post-action refreshes also update the shared wallet store.

## 4. Configure custody and Polygon settlement

Use **Polygon Mainnet / chain ID 137**. Configure a dedicated `POLYGON_RPC_URL` first; deposit verification, withdrawal signing/broadcast and scheduled reconciliation then use the ordered PublicNode → 1RPC → dRPC → polygon-rpc.com fallback pool with 10-second per-provider timeouts. See [RPC resilience](docs/micro-limits-and-rpc.md#ordered-rpc-pool). Establish a dedicated, high-entropy BIP-39 mnemonic on a trusted machine and keep a tested offline recovery copy. The active, loss-pool and house BIP-44 paths are documented in the [README](README.md#custodial-ledger-and-wallet-branches).

The normalizer preserves valid mnemonics and supports deterministic fallback from configured custom secrets/service keys for compatibility. That conversion adds no entropy to a weak secret. Use a dedicated mnemonic for funded custody; changing the effective seed, including rotating a service key used as the seed fallback, changes derived addresses. Established HD addresses reject mismatched upgrades. Investigate mismatch errors using the original recovery material; never reset derivation indexes or overwrite funded addresses to clear an error.

Before accepting deposits, confirm provisioning returns `status: "ready"` and an owned `is_hd_derived=true` wallet. The server verifies the bearer token and derives addresses; request-body user IDs cannot select another user's wallet. Placeholder or unavailable-wallet UI is not permission to fund its address.

Accepted deposit contracts, both with six decimals:

| Asset | Polygon contract |
| --- | --- |
| USDT | `0xc2132D05D31c914a87C6611C10748AEb04B58e8F` |
| Native USDC | `0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359` |

Credits require successful receipts, the exact recipient, canonical blocks and **12 confirmations**. Use single-recipient transfers; mixed supported tokens to one recipient require review, and the globally unique transaction hash cannot credit multiple users. USDC is booked nominally at 1:1, with two-decimal ledger credits truncated downward. USDC.e, alternate networks and unsupported contracts are rejected.

Withdrawals send USDT from one eligible active or house signer. Fund eligible signers with actual **USDT and POL for gas**; there is no automatic gas top-up, loss-vault sweep or split-source payout. The legacy seeded house book balance and marketing bankroll figures are not on-chain backing. Reconcile liabilities before allocating live room/tournament reserves through service-only `fund_live_room` / `fund_tournament` RPCs.

## 5. Configure Onramper and activity webhooks

Set the public Onramper widget key for build-time buy/sell embeds. Confirm merchant payment methods, payout availability, origins and callback schema directly with the provider.

Deliver deposit callbacks to:

```text
https://<your-site>.netlify.app/.netlify/functions/onramp-webhook
```

The implemented adapters accept:

| Provider | Signature configuration |
| --- | --- |
| Onramper | HMAC-SHA256 of the exact raw request body using `ONRAMP_WEBHOOK_SECRET`; header `x-onramper-webhook-signature` or `x-webhook-signature`. |
| Alchemy | `x-alchemy-signature` with `ALCHEMY_WEBHOOK_SIGNING_KEY`; activity payloads under `event.activity`. |
| Moralis Streams | `x-signature` with `MORALIS_WEBHOOK_SECRET`; Keccak of `JSON.stringify(parsed body) + secret`, with `erc20Transfers`. |

A completed gateway delivery must identify the pending checkout UUID and chain transaction hash. Both callbacks and manual deposit verification independently check the chain; provider amounts and iframe messages cannot credit funds. Configure retries for confirmation delays and transient failures. Register/update HD-address activity subscriptions with the chosen provider; subscription provisioning is not automatic.

Enable `PUBLIC_ONRAMP_OFFRAMP_ENABLED=true` only after approved sell/card payouts. The sell widget uses `mode=sell`, `usdt_polygon`, USD and the selected amount. Card payouts follow provider KYC/eligibility; the widget does not automatically sign a custody transfer. Follow verified provider instructions and use the crypto withdrawal path for funding when needed. Automatic off-ramp order funding and fiat-payout callback reconciliation are not implemented.

Current headers allow Onramper payment/camera features. `X-Frame-Options: DENY` protects DealerDAO pages from third-party framing and does not block their child iframes. There is no CSP currently; a future policy must allow `https://buy.onramper.com` and `https://www.youtube.com` in `frame-src` for the checkout and broadcast embed. Provider-side restrictions can still require the available external link.

## 6. Operate withdrawals and scheduled reconciliation

Authenticated POST `/.netlify/functions/process-withdrawal` supports:

```json
{"action":"limits"}
```

and:

```json
{
  "destinationAddress": "<external-0x-address>",
  "amount": 10,
  "requestId": "<stable-request-uuid>"
}
```

The example address/UUID are placeholders. Persist and reuse one request ID for the same amount/destination across retries. Withdrawals to active/loss/house custody addresses are rejected; internal transfers require a separate ledger flow. The minimum crypto withdrawal is **0.05 USDT**, with cent precision. Wagers start at **0.01 USDT**. Daily limits remain **100 / 2,000 / 50,000 USDT per rolling 24 hours**, based on trusted verification records.

`reconcile-withdrawals` is scheduled every five minutes on the production deployment. Verify the schedule in Netlify after deploying; do not assume previews or `astro dev` run scheduled jobs. Monitor processing jobs, signer leases, RPC errors, gas balances and repeated reconciliation failures.

- Preparation reserves playable funds; a durable raw signed transaction/hash is saved **before** broadcast.
- Ambiguous broadcast or pending confirmations remain `processing`. Retry/reconcile the same signed payment; do not create a new request or manually refund a transaction that can still execute.
- Expired unsigned reservations can be refunded after three minutes when no signing lease is active. Confirmed chain reverts refund USDT, with gas already spent.
- Completion requires 12 canonical confirmations and a matching USDT transfer. Dropped/underpriced or anomalous signed payments need operator review; automated fee replacement is not implemented.

Keep signing isolated from external tools that could reuse the same account nonce outside the application lease system. Full financial operations details are in [real-payment-gateway.md](docs/real-payment-gateway.md).

### Separate manual test fixtures and legacy cleanup

Migration 0011 changes only limits and supporting checks/permissions; it never funds rooms or installs sandbox helpers, regardless of existing configuration flags. Optional virtual funding is a separate manual script, `supabase/manual/sandbox_seed.sql`, for explicitly enabled isolated, unfunded test databases. It is never executed by migration deployment. See [manual test fixture instructions](docs/micro-limits-and-rpc.md#production-only-migration-optional-manual-test-fixtures).

If a previous 0011 installed `seed_sandbox_room_bankrolls()`, the revised file does not remove that deployed function retroactively. Run `supabase/manual/remove_legacy_sandbox_helper.sql` separately to remove it. That script changes no funds. Review/reconcile any previously seeded balances before funded operation; do not assume deleting a helper reverses historical allocations.

Withdrawal error responses now include redacted DB/provider reasons, with distinct POL/USDT funding diagnostics and migration/cache guidance. The frontend displays these safe server messages. Signed payments and uncertain refunds retain `processing` status and their original request ID; an error diagnostic is not proof a payment can be refunded.

## 7. Validate the release

Run repository verification before deployment:

```bash
npm ci
npm run check
npm run test:unit
npm run test:sql
npm run build
npx playwright install chromium
npm run test:e2e
TEST_ONRAMP_API_KEY=merchant-test-key npm run test:e2e -- --grep 'embedded gateway|enabled merchant'
```

SQL tests need Docker/Bash; E2E tests need port 4321 free. Use `--with-deps` when installing Chromium on Linux if required. The tests use disposable databases, fake credentials and mocked provider/chain responses; passing them does not certify a live merchant integration.

After the coordinated migration/deploy, verify in staging:

1. Signup creates profile + wallet + expected legal records; confirmation, email login, nickname login and logout work.
2. Provisioning returns the expected HD address; header/modal balances remain synchronized after games, buy-ins, prizes and withdrawal responses, including reloads.
3. Deposit settlement accepts only an independently verified confirmed transfer and does not double-credit callback/manual retries.
4. Withdrawals enforce trusted limits, preserve request IDs through uncertain responses, and progress through scheduled reconciliation with adequate USDT/POL.
5. EN/UK switching, Onramper buy/sell fallback states and the supplied YouTube showcase embed behave as configured.
6. Live games reject insufficient dealer reserves. Funded tournaments use real reserved amounts; demo standings remain virtual. CV recognition and elimination-stage telemetry are simulations, with the limitations described in the [game module documentation](docs/live-rooms-and-tournaments.md).

Execute any live-asset smoke tests deliberately with approved small amounts and verified addresses; repository tests perform none automatically. Review [the 0010 audit](docs/codebase-audit.md), including its unresolved dependency advisories, provider integrations and custody/operational follow-ups, before authorizing unrestricted funded operation. This documentation update does not resolve those advisories or establish production readiness.
