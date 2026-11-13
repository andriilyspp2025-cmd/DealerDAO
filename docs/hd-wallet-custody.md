# HD wallet custody foundation

Apply `supabase/migrations/0005_hd_wallet_custody.sql` after 0004, then deploy the
static Astro site and Netlify Functions. The migration is idempotent. It adds
public derivation paths and `is_hd_derived`, preserves balances and indexes, and
leaves the existing wallet provisioning and book-delta triggers intact. PostgreSQL
cannot use another column in a DEFAULT expression: a BEFORE trigger supplies the
paths for existing and new wallets instead.

Configure these server-only environment variables in Netlify with **Functions**
scope (including any preview contexts you deliberately enable):

- `SUPABASE_URL`: project URL; the existing public URL is also accepted as fallback.
- `SUPABASE_SERVICE_ROLE_KEY`: trusted backend credential; never use a PUBLIC_ prefix.
- `WALLET_MASTER_MNEMONIC`: a fresh BIP-39 English mnemonic; never use a PUBLIC_ prefix.

Generate a fresh 12-word mnemonic **on a trusted local machine**, after npm install:

```sh
node -e "import('viem/accounts').then(({generateMnemonic,english})=>console.log(generateMnemonic(english,128)))"
```

Store it securely with a recoverable offline backup. Never paste it into chat,
commit it, put it in browser code, or store it in a Supabase table. The service-role
key and mnemonic are not required for the static build. Provisioning strips surrounding quotes/whitespace from the Supabase URL/key,
falls back from sanitized SUPABASE_URL to PUBLIC_SUPABASE_URL, and collapses
mnemonic newlines/extra spaces. A valid English BIP-39 phrase is preserved.
Otherwise the normalized master string, or the service-role key if absent, is
hashed with SHA-256; its first 16 bytes become BIP-39 entropy. The pure resolver's
last fallback is `dealerdao-default-hd-seed`, but the endpoint still requires a
Supabase URL and service-role key before it can provision anything.

This conversion does not add entropy to a weak passphrase. The public default
must never be used for funded custody. Prefer a dedicated strong master; when
using the service key as a fallback, preserve it as recovery material. Changing
the effective seed (including rotating a fallback service key) changes addresses.
Established HD wallets/house still reject re-keying and return that reason.
Missing Supabase credentials cannot be bypassed: failures return unavailable
with an explicit `reason`. Provider/RPC messages are preserved except full known
credentials, master/derived mnemonics, and bearer tokens are redacted. No signing
material is logged. The browser retains its existing DB row on provisioning failure.
Do not fund an address until `is_hd_derived` is true and custody configuration has
been verified. The widely known test mnemonic in unit tests is unsafe for funds.

## Provisioning

The browser first calls `ensure_user_wallet` as usual. For a placeholder row with
`is_hd_derived = false`, it POSTs to `/.netlify/functions/provision-wallet` with the
current Supabase access token. Static-host 404s, timeouts, and unavailable custody
configuration preserve the original row. `refreshWalletData` already uses this
loader on signup, login, session restore, and Realtime refreshes; no extra calls
are made inside the auth-lock callback.

The function verifies the token with Supabase `auth.getUser(token)`. It ignores
request-body IDs, reads the verified user's sequential derivation index through
a separate service-role client, derives the three addresses, and calls the
service-only upgrade RPCs. Responses contain public wallet data only, are never
cached, and do not reflect or log secret-bearing provider errors. Only the Node
function imports `src/lib/server/hdWallet.ts`; no frontend module imports it.
Netlify's esbuild bundler compiles the TypeScript dependency for its Node runtime.
`netlify.toml` selects Node 22. All serverless Supabase clients use the shared
`netlify/functions/lib/supabase-server.mjs` factory. It preserves a native WebSocket
implementation or installs an HTTP-only compatibility class before createClient,
and explicitly supplies that transport to Realtime's constructor. Auth and
PostgREST use fetch; attempting a Realtime connection through the fallback fails
explicitly. Browser clients and their Realtime subscriptions are unaffected.

If the Netlify site has an `AWS_LAMBDA_JS_RUNTIME` override, remove it to inherit
the build version or set it to `nodejs22.x` in Netlify's environment UI/API, then
redeploy. This reserved runtime override cannot be set through netlify.toml; there
is no supported `[functions].node_version` setting. The compatibility fallback
also covers older running function instances until the runtime change deploys.

Paths (all use secp256k1, Keccak-256, and EIP-55 addresses):

| Vault | BIP-44 path |
| --- | --- |
| Active | `m/44'/60'/0'/0/{derivation_index}` |
| Loss | `m/44'/60'/1'/0/{derivation_index}` |
| House | `m/44'/60'/2'/0/0` |

`deriveWalletAddresses` returns only public addresses and audit paths.
`deriveVaultAccount` returns a signing account with in-memory key access for
future server-side signing. Never serialize/log it or return it from an endpoint.

Upgrade RPCs lock rows and never move balances. Repeated matching upgrades are
idempotent. A different master cannot overwrite established HD addresses or an
HD wallet's index. House provisioning happens first, providing a persistent
master-consistency check. A configured master mismatch returns unavailable;
operators must investigate it rather than rotating keys blindly. Direct database
administration can bypass application guards and must be restricted separately.

Legacy placeholder addresses are replaced once; no automatic transfer/sweep of
old on-chain funds is performed. This change does not implement deposit watching,
USDT withdrawals, Polygon gas funding, transaction signing APIs, KMS/HSM storage,
or dealer settlement. The existing seeded house book balance is not an on-chain
balance. Protect server access accordingly before enabling funded custody.

## Verification

- `npm run test:unit`: known Hardhat BIP-39 addresses (also independently checked
  with ethers), invalid inputs, authenticated ownership, missing configuration,
  service-key use, and redaction of provider failures.
- `npm run test:sql`: migrations 0004/0005 run twice on disposable PostgreSQL,
  wallet backfill/new rows, balance preservation, immutable HD upgrades, and
  authenticated/anonymous denial with service-role success.
- `npm run check`, `npm run build`, `npm run test:e2e`: Svelte checks, static build,
  normal auth/deposit/game flows, successful HD provisioning, and fallback.

Tests run locally with fake credentials; applying 0005 and configuring production
Netlify secrets remain deployment steps for the owner.
