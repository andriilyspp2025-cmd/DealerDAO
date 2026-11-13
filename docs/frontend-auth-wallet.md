# Frontend auth and wallet repair

The regression in `514cabb` through `43ad851` had several independent causes:

- `const value = $store` captured the initial value in rune components. Modal,
  session, wallet, and balance aliases now use `$derived`. The modal store itself
  already exposes the correct scalar contract, shared by all `client:load` islands.
- AuthModal passed removed callback names to SignInView and SignUpView, and passed
  `currentSession` instead of DashboardView's `session` prop. Registration and
  confirmation now use the existing child-view interfaces and the modal-box style.
- The deposit modal referenced an unimported wallet helper. Wallet initialization,
  history refreshes, and Realtime events now use a shared, deduplicated loader.
- The sandbox RPC returns a UUID. Its result is now checked as a string
  transaction identifier rather than cast to a transaction row; RPC errors reject
  the operation. Success is displayed only after a successful RPC. A subsequent
  refresh failure explains that the deposit completed but the balance is delayed.
- A global wallet-loading flag discarded requests for other sessions and allowed
  old responses to populate stores after logout. Refreshes now check the auth
  revision and user ID. Account changes clear wallet/history data and replace
  Realtime subscriptions. Supabase remains the source of persisted authentication.
- Auth restoration was duplicated between `getSession` and the initial auth event.
  A single guarded listener now restores the session using `INITIAL_SESSION` and
  schedules all profile/wallet queries outside the auth callback and its lock.
- The dealer application parent also passed nonexistent props to its existing
  step components. Its earlier bindings and validation were restored. Two unused
  auth forms calling removed mock/legacy APIs were removed.

## Validation

```sh
npm ci
npm run check
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser suite builds all 21 static pages with a fake Supabase URL/key, then
intercepts auth, RPC, and database requests. It never contacts a live database or
credits a real wallet. To use an existing Chromium executable, set
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.

Production requires `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY` at build
time. Leaving `PUBLIC_ONRAMP_API_KEY` empty enables the existing sandbox RPC.
The live SQL schema and RPC definitions are unchanged. Production auth, RLS,
Realtime publication, and payment-provider behavior require deployment validation
with the project's configured credentials.
