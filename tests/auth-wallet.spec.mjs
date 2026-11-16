import { createHash } from 'node:crypto';
import { test, expect } from '@playwright/test';

const user = { id: '11111111-1111-4111-8111-111111111111', email: 'player@example.com', aud: 'authenticated', role: 'authenticated', user_metadata: {}, app_metadata: {} };
const walletAddress = '0x123456789012345678901234567890123456abcd';
const lossWalletAddress = '0xabcdef7890123456789012345678901234561234';
const hash = text => createHash('sha256').update(text).digest('hex');
const seedFor = side => {
  for (let i = 0; ; i++) {
    const seed = 'coin-test-' + i;
    if ((parseInt(hash(seed + ':outcome').slice(0, 2), 16) % 2 === 0 ? 'heads' : 'tails') === side) return seed;
  }
};
const accessToken = ['eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',Buffer.from(JSON.stringify({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'test-signature'].join('.');
const session = { access_token: accessToken, refresh_token: 'test-refresh', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user };

async function mockSupabase(page, { restore = false, failDeposit = false, missingWallet = false, immediateSignup = false, coinOutcomes = ['tails', 'heads', 'heads'] } = {}) {
  const state = { balance: 25, lossPool: 0, settled: 25, house: 100000, transactions: [], calls: [], ensureCount: 0, rounds: [], seed: seedFor(coinOutcomes[0]) };
  if (restore) await page.addInitScript(value => {
    if (!sessionStorage.getItem('seeded-test-session')) {
      localStorage.setItem('sb-dealerdao-test-auth-token', JSON.stringify(value));
      sessionStorage.setItem('seeded-test-session', 'true');
    }
  }, session);
  await page.route('https://dealerdao-test.supabase.co/**', async route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const body = req.postDataJSON();
    state.calls.push({ path, body });
    let data;
    if (path.endsWith('/token')) data = session;
    else if (path.endsWith('/user')) data = user;
    else if (path.endsWith('/signup')) data = immediateSignup ? session : { user, session: null };
    else if (path.endsWith('/logout')) data = {};
    else if (path.endsWith('/resend') || path.endsWith('/otp')) data = {};
    else if (path.endsWith('/kyc_status')) data = null;
    else if (path.endsWith('/profiles')) data = { id: user.id, nickname: 'TestPlayer', country: 'CA', tier: 'tier_0' };
    else if (path.endsWith('/nickname_available')) data = body.p_nickname !== 'taken_name';
    else if (path.endsWith('/resolve_nickname')) data = user.email;
    else if (path.endsWith('/ensure_user_wallet')) { state.ensureCount++; data = 'wallet-id'; }
    else if (path.endsWith('/wallets')) data = missingWallet && state.ensureCount === 1 ? null : { id: 'wallet-id', user_id: user.id, wallet_address: walletAddress, balance_usdt: state.balance.toFixed(2), loss_wallet_address: lossWalletAddress, loss_pool_usdt: state.lossPool, derivation_index: 7, is_hd_derived: true, onchain_settled_usdt: state.settled, unsettled_delta_usdt: state.balance - state.settled, network: 'polygon' };
    else if (path.endsWith('/get_coin_flip_commitment')) data = hash(state.seed);
    else if (path.endsWith('/play_coin_flip')) {
      expect(body.p_user_id).toBe(user.id);
      expect(body.p_expected_seed_hash).toBe(hash(state.seed));
      if (state.balance < body.p_bet_amount || state.lossPool + state.house < body.p_bet_amount) {
        return route.fulfill({ status: 400, json: { message: 'Insufficient payout liquidity' } });
      }
      const seed = state.seed;
      const outcome = coinOutcomes[state.rounds.length] || 'heads';
      const won = outcome === body.p_choice;
      const amount = body.p_bet_amount;
      const fromLoss = won ? Math.min(state.lossPool, amount) : 0;
      const fromHouse = won ? amount - fromLoss : 0;
      state.balance = Number((state.balance + (won ? amount : -amount)).toFixed(2));
      state.lossPool = Number((state.lossPool + (won ? -fromLoss : amount)).toFixed(2));
      state.house = Number((state.house - fromHouse).toFixed(2));
      state.seed = seedFor(coinOutcomes[state.rounds.length + 1] || 'heads');
      data = { round_id: 'round-' + state.rounds.length, won, outcome, bet_amount: amount,
        payout_total: won ? amount * 2 : 0, new_balance: state.balance, new_loss_pool: state.lossPool,
        paid_from_loss_pool: fromLoss, paid_from_house: fromHouse, house_balance: state.house,
        server_seed: seed, server_seed_hash: hash(seed), next_server_seed_hash: hash(state.seed) };
      state.rounds.push(data);
    }
    else if (path.endsWith('/transactions')) data = state.transactions;
    else if (path.endsWith('/create_sandbox_deposit')) {
      if (failDeposit) return route.fulfill({ status: 400, json: { message: 'Sandbox rejected', code: 'P0001' } });
      expect(body).toMatchObject({ p_user_id: user.id, p_wallet_id: 'wallet-id' });
      state.balance += body.p_crypto_amount;
      state.transactions = [{ id: 'transaction-id', fiat_amount: body.p_fiat_amount, crypto_amount: body.p_crypto_amount, payment_method: 'card', status: 'completed', created_at: new Date().toISOString() }];
      data = '22222222-2222-4222-8222-222222222222';
    } else throw new Error(`Unexpected Supabase request: ${path}`);
    await route.fulfill({ json: data });
  });
  await page.route('**/.netlify/functions/sign-in-with-nickname',route=>route.fulfill({json:{session}}));
  // Keep tests isolated from the real Realtime service.
  await page.routeWebSocket('wss://dealerdao-test.supabase.co/**', ws => ws.onMessage(raw => {
    const frame = JSON.parse(raw.toString());
    const [joinRef, ref, topic, event, payload] = Array.isArray(frame)
      ? frame : [frame.join_ref, frame.ref, frame.topic, frame.event, frame.payload];
    const send = (event, payload) => ws.send(JSON.stringify(Array.isArray(frame)
      ? [joinRef, ref, topic, event, payload] : { topic, ref, event, payload }));
    if (event === 'phx_join') {
      const bindings = payload.config.postgres_changes.map((filter, i) => ({ ...filter, id: i + 1 }));
      send('phx_reply', { status: 'ok', response: { postgres_changes: bindings } });
      state.pushWalletUpdate = () => send('postgres_changes', {
        ids: [1], data: { schema: 'public', table: 'wallets', type: 'UPDATE',
          columns: [], record: { balance_usdt: state.balance }, old_record: {}, commit_timestamp: new Date().toISOString() },
      });
    } else if (event === 'phx_leave') {
      state.leftChannel = true;
      send('phx_reply', { status: 'ok', response: {} });
    }
  }));
  return state;
}

async function openGuestAuth(page) {
  await page.goto('/');
  await page.locator('header').getByRole('button', { name: 'EN', exact: true }).click();
  await page.locator('header').getByRole('button', { name: /Sign In/i }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

async function registerForm(page) {
  await openGuestAuth(page);
  await page.getByRole('dialog').getByRole('button', { name: /create one/i }).click();
  await page.locator('#su-nickname').fill('new_player');
  await expect(page.getByText('✓ Available', { exact: true })).toBeVisible();
  await page.locator('#su-email').fill(user.email);
  await page.locator('#su-password').fill('Password123!');
  await page.getByRole('button', { name: /Country of residence/i, exact: true }).click();
  await page.getByRole('option', { name: 'Canada', exact: true }).click();
  await page.getByRole('checkbox').check();
}

test('shared islands open auth, registration, confirmation and resend', async ({ page }) => {
  const state = await mockSupabase(page);
  await registerForm(page);
  await page.getByRole('dialog').getByRole('button', { name: /create account|register|sign up/i }).click();
  await expect(page.getByRole('dialog')).toContainText(user.email);
  expect(state.calls.find(call => call.path.endsWith('/signup')).body.data).toMatchObject({ nickname: 'new_player', display_name: 'new_player', full_name: 'new_player' });
  await page.getByRole('button', { name: /resend/i }).click();
  await expect.poll(() => state.calls.some(c => c.path.endsWith('/resend') && c.body.email === user.email)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.locator('header').getByRole('button', { name: /Deposit/i }).click();
  await expect(page.locator('#si-identifier')).toBeVisible();
});

test('nickname login, security center, sandbox credit, copy, restore and logout', async ({ page, context }) => {
  const state = await mockSupabase(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await openGuestAuth(page);
  await page.locator('#si-identifier').fill('TestPlayer');
  await page.locator('#si-password').fill('Password123!');
  await page.getByRole('dialog').getByRole('button', { name: /Sign In/i, exact: true }).click();
  await expect(page.getByText('Security & limits center')).toBeVisible();
  await page.getByRole('button', { name: 'Close window' }).click();
  await page.locator('header').getByRole('button', { name: '$25.00 USDT', exact: true }).click();
  const deposit = page.getByRole('dialog');
  await expect(deposit).not.toContainText(/loss vault|house treasury|on-chain settled|unsettled|wallet #2/i);
  await expect(deposit).not.toContainText(lossWalletAddress);
  await page.getByRole('button', { name: 'Card', exact: true }).click();
  await page.getByRole('button', { name: 'Deposit $50', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm Payment', exact: true }).click();
  await expect(page.getByText(/Sandbox deposit completed!/)).toBeVisible();
  await expect(page.locator('header').getByRole('button', { name: '$75.00 USDT', exact: true })).toBeVisible();
  await expect(page.getByText('Completed', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Crypto (USDT)' }).click();
  await expect(page.locator('input[readonly]')).toHaveValue(walletAddress);
  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(walletAddress);
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('header').getByRole('button', { name: '$75.00 USDT', exact: true })).toBeVisible();
  await page.locator('header').getByRole('button', { name: /TestPlayer/ }).click();
  await page.getByRole('menuitem', { name: /Security center/i }).click();
  await expect(page.getByText('Security & limits center')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('header').getByRole('button', { name: /TestPlayer/ }).click();
  await page.getByRole('menuitem', { name: /Log ?out/i }).click();
  await expect(page.locator('header').getByRole('button', { name: /Sign In/i })).toBeVisible();
  expect(state.calls.filter(c => c.path.endsWith('/create_sandbox_deposit'))).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('failed sandbox RPC preserves balance and reports failure', async ({ page }) => {
  await mockSupabase(page, { restore: true, failDeposit: true });
  await page.goto('/');
  await page.locator('header').getByRole('button', { name: '$25.00 USDT', exact: true }).click();
  await page.getByRole('button', { name: 'Deposit $50', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm Payment', exact: true }).click();
  await expect(page.getByText('Sandbox deposit failed. Please try again.')).toBeVisible();
  await expect(page.locator('header').getByRole('button', { name: '$25.00 USDT', exact: true })).toBeVisible();
  await expect(page.getByText(/Sandbox deposit completed/)).toHaveCount(0);
});

test('logged-in crypto tab automatically retries missing wallet', async ({ page }) => {
  const state = await mockSupabase(page, { restore: true, missingWallet: true });
  await page.goto('/');
  await page.locator('header').getByRole('button', { name: '$0.00 USDT', exact: true }).click();
  await page.getByRole('button', { name: 'Crypto (USDT)' }).click();
  await expect(page.locator('input[readonly]')).toHaveValue(walletAddress);
  expect(state.ensureCount).toBe(2);
});

test('immediate signup authenticates and loads wallet without confirmation', async ({ page }) => {
  await mockSupabase(page, { immediateSignup: true });
  await registerForm(page);
  await page.getByRole('dialog').getByRole('button', { name: /create account|register|sign up/i }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('header').getByRole('button', { name: '$25.00 USDT', exact: true })).toBeVisible();
});

test('signup rejects unavailable nicknames and missing or blocked US states', async ({ page }) => {
  const state = await mockSupabase(page);
  await registerForm(page);
  await page.locator('#su-nickname').fill('taken_name');
  await expect(page.getByText(/already taken/i)).toBeVisible();
  const submit = page.getByRole('dialog').getByRole('button', { name: 'Create account', exact: true });
  await submit.click();
  expect(state.calls.filter(c => c.path.endsWith('/signup'))).toHaveLength(0);
  await page.locator('#su-nickname').fill('new_player');
  await expect(page.getByText('✓ Available', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Country of residence', exact: true }).click();
  await page.getByRole('option', { name: 'United States', exact: true }).click();
  await submit.click();
  expect(state.calls.filter(c => c.path.endsWith('/signup'))).toHaveLength(0);
  await page.getByRole('button', { name: 'US state', exact: true }).click();
  await page.getByRole('option', { name: 'California', exact: true }).click();
  await expect(page.getByText('Not allowed', { exact: true })).toBeVisible();
  await submit.click();
  expect(state.calls.filter(c => c.path.endsWith('/signup'))).toHaveLength(0);
  await page.getByRole('button', { name: 'US state', exact: true }).click();
  await page.getByRole('option', { name: 'Connecticut', exact: true }).click();
  await submit.click();
  await expect(page.getByRole('dialog')).toContainText(user.email);
  expect(state.calls.find(c => c.path.endsWith('/signup')).body.data).toMatchObject({ country: 'US', us_state: 'CT' });
});

test('logout discards a wallet response that arrives late', async ({ page }) => {
  await mockSupabase(page, { restore: true });
  let releaseWallet;
  const pending = new Promise(resolve => { releaseWallet = resolve; });
  await page.route('**/rest/v1/wallets*', async route => {
    await pending;
    await route.fulfill({ json: { id: 'wallet-id', user_id: user.id, wallet_address: walletAddress, balance_usdt: 999, network: 'polygon' } });
  });
  await page.goto('/');
  await page.locator('header').getByRole('button', { name: 'EN', exact: true }).click();
  await page.locator('header').getByRole('button', { name: /TestPlayer/ }).click();
  await page.getByRole('menuitem', { name: /Log ?out/i }).click();
  releaseWallet();
  await expect(page.locator('header').getByRole('button', { name: /Sign In/i })).toBeVisible();
  await expect(page.locator('header')).not.toContainText('$999.00');
  await page.reload();
  await expect(page.locator('header').getByRole('button', { name: /Sign In/i })).toBeVisible();
});

test('mobile balance opens deposit and security center opens from drawer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockSupabase(page, { restore: true });
  await page.goto('/');
  await page.locator('header').getByRole('button', { name: '$25.00 USDT', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Make a Deposit');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: /TestPlayer/ }).click();
  await expect(page.getByText('Security & limits center')).toBeVisible();
});


test('Realtime wallet changes refresh the header balance', async ({ page }) => {
  const state = await mockSupabase(page, { restore: true });
  await page.goto('/');
  await expect(page.locator('header').getByRole('button', { name: '$25.00 USDT', exact: true })).toBeVisible();
  await expect.poll(() => Boolean(state.pushWalletUpdate)).toBe(true);
  state.balance = 90;
  state.pushWalletUpdate();
  await expect(page.locator('header').getByRole('button', { name: '$90.00 USDT', exact: true })).toBeVisible();
});

test('authenticated dealer application uses the existing step contracts', async ({ page }) => {
  await mockSupabase(page, { restore: true });
  await page.goto('/dealer-application');
  await page.locator('header').getByRole('button', { name: 'EN', exact: true }).click();
  await expect(page.locator('#app-dealer-name')).toBeVisible();
  await page.locator('#app-dealer-name').fill('Dealer');
  await page.locator('#app-dealer-email').fill('dealer@example.com');
  await page.getByRole('button', { name: /Next/i, exact: true }).click();
  await expect(page.locator('#app-stream-format')).toBeVisible();
  await page.getByRole('button', { name: /Next/i, exact: true }).click();
  await expect(page.getByText('3. Fairness, Provably Fair and arbitration', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Next/i, exact: true }).click();
  await expect(page.locator('main input[type="checkbox"]')).toHaveCount(5);
  await expect(page.locator('main input[type="checkbox"]:checked')).toHaveCount(0);
});


test('coin flip isolates losses, recovers own vault first, then uses house liquidity', async ({ page }) => {
  const state = await mockSupabase(page, { restore: true });
  await page.goto('/');
  const game = page.locator('#coin-flip');
  await expect(game.getByRole('button', { name: 'Flip Coin', exact: true })).toBeEnabled();
  for (let round = 0; round < 3; round++) {
    await game.getByRole('button', { name: 'Flip Coin', exact: true }).click();
    await expect(game.getByRole('button', { name: 'Flip Coin', exact: true })).toBeEnabled();
    await expect(game.getByText('Seed commitment and outcome verified in your browser.')).toBeVisible();
    if (round === 0) {
      await expect(game.getByRole('heading', { name: 'Outcome: Tails — -$10.00 USDT', exact: true })).toBeVisible();
      expect(state.lossPool).toBe(10);
      expect(state.house).toBe(100000);
    } else if (round === 1) {
      await expect(game.getByRole('heading', { name: 'You won +$10.00 USDT!', exact: true })).toBeVisible();
      expect(state.lossPool).toBe(0);
      expect(state.house).toBe(100000);
    } else {
      await expect(game.getByRole('heading', { name: 'You won +$10.00 USDT!', exact: true })).toBeVisible();
      expect(state.house).toBe(99990);
    }
    await expect(game.getByText('Updated balance: $' + state.balance.toFixed(2) + ' USDT', { exact: true })).toBeVisible();
    expect(state.balance + state.lossPool + state.house).toBe(100025);
    await expect(page.locator('header').getByRole('button', { name: '$' + state.balance.toFixed(2) + ' USDT', exact: true })).toBeVisible();
  }
  await expect(game.getByText('Updated balance: $35.00 USDT', { exact: true })).toBeVisible();
  await expect(game).not.toContainText(/loss vault|house treasury|house:|on-chain settled|unsettled|wallet #2/i);
  await expect(game).not.toContainText(lossWalletAddress);
  await game.getByText('Verify fairness', { exact: true }).click();
  await expect(game.getByText('Round ID:', { exact: false })).toBeVisible();
  await expect(game.getByText('Revealed seed:', { exact: false })).toBeVisible();
  await expect(game.getByText('Played commitment:', { exact: false })).toBeVisible();
  await expect(game.getByTestId('coin-commitment')).toBeVisible();
});

test('partial loss vault pays first and duplicate submissions do not place a second bet', async ({ page }) => {
  const state = await mockSupabase(page, { restore: true, coinOutcomes: ['heads'] });
  state.lossPool = 3;
  await page.goto('/');
  const game = page.locator('#coin-flip');
  await expect(game.getByRole('button', { name: 'Flip Coin', exact: true })).toBeEnabled();
  await game.locator('form').evaluate(form => { form.requestSubmit(); form.requestSubmit(); });
  await expect(game.getByRole('heading', { name: 'You won +$10.00 USDT!', exact: true })).toBeVisible();
  await expect(game.getByRole('button', { name: 'Flip Coin', exact: true })).toBeEnabled();
  expect(state.rounds).toHaveLength(1);
  expect(state.house).toBe(99993);
  expect(state.lossPool).toBe(0);
  await expect(page.locator('header').getByRole('button', { name: '$35.00 USDT', exact: true })).toBeVisible();
});

test('coin flip liquidity rejection leaves balances untouched', async ({ page }) => {
  const state = await mockSupabase(page, { restore: true });
  state.house = 0;
  await page.goto('/');
  const game = page.locator('#coin-flip');
  await game.getByRole('button', { name: 'Flip Coin', exact: true }).click();
  await expect(game.getByRole('alert')).toContainText('Insufficient payout liquidity');
  expect(state.rounds).toHaveLength(0);
  expect(state.balance).toBe(25);
  expect(state.lossPool).toBe(0);
});

test('coin flip requires authentication', async ({ page }) => {
  await mockSupabase(page);
  await page.goto('/');
  await page.locator('#coin-flip').getByRole('button', { name: 'Sign in to play' }).click();
  await expect(page.getByRole('dialog', { name: 'Account' })).toBeVisible();
});


test('invalid coin bets never reach the RPC', async ({ page }) => {
  const state = await mockSupabase(page, { restore: true });
  await page.goto('/');
  const game = page.locator('#coin-flip');
  const flip = game.getByRole('button', { name: 'Flip Coin', exact: true });
  await expect(flip).toBeEnabled();
  for (const value of ['0', '-1', '0.001', '0.009', '1.001', '100']) {
    await game.locator('#coin-bet').fill(value);
    await expect(flip).toBeDisabled();
  }
  expect(state.calls.filter(call => call.path.endsWith('/play_coin_flip'))).toHaveLength(0);
});


test('placeholder wallet upgrades through authenticated server provisioning', async ({ page }) => {
  const state = await mockSupabase(page, { restore: true });
  const hdAddress = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8';
  const base = { id: 'wallet-id', user_id: user.id, derivation_index: 7, wallet_address: walletAddress, loss_wallet_address: lossWalletAddress, balance_usdt: 25 };
  await page.route('**/rest/v1/wallets*', route => route.fulfill({ json: { ...base, is_hd_derived: false } }));
  let provisions = 0;
  await page.route('**/.netlify/functions/provision-wallet', route => {
    expect(route.request().headers().authorization).toBe(`Bearer ${accessToken}`);
    provisions++;
    return route.fulfill({ json: { status: 'ready', wallet: { ...base, wallet_address: hdAddress, is_hd_derived: true } } });
  });
  await page.goto('/');
  await page.locator('header').getByRole('button', { name: '$25.00 USDT', exact: true }).click();
  await page.getByRole('button', { name: 'Crypto (USDT)' }).click();
  await expect(page.locator('#crypto-deposit-address')).toHaveValue(hdAddress);
  expect(provisions).toBe(1);
  expect(state.balance).toBe(25);
});

test('missing custody configuration preserves the existing wallet and balance', async ({ page }) => {
  await mockSupabase(page, { restore: true });
  await page.route('**/rest/v1/wallets*', route => route.fulfill({ json: { id: 'wallet-id', user_id: user.id, derivation_index: 7, wallet_address: walletAddress, is_hd_derived: false, balance_usdt: 25 } }));
  await page.route('**/.netlify/functions/provision-wallet', route => route.fulfill({ json: { status: 'unavailable', wallet: null } }));
  await page.goto('/');
  await page.locator('header').getByRole('button', { name: '$25.00 USDT', exact: true }).click();
  await page.getByRole('button', { name: 'Crypto (USDT)' }).click();
  await expect(page.locator('#crypto-deposit-address')).toHaveValue(walletAddress);
});


for (const metadata of [{ nickname: 'TEast', display_name: 'Other' }, { display_name: 'TEast' }]) {
  test('missing profile uses auth metadata ' + Object.keys(metadata).join('/'), async ({ page }) => {
    await mockSupabase(page);
    await page.addInitScript(value => localStorage.setItem('sb-dealerdao-test-auth-token', JSON.stringify(value)), {
      ...session, user: { ...user, user_metadata: metadata },
    });
    await page.route('**/rest/v1/profiles*', route => route.fulfill({ json: null }));
    await page.goto('/');
    await page.locator('header').getByRole('button', { name: 'EN', exact: true }).click();
    await page.locator('header').getByRole('button', { name: /TEast/ }).click();
    await page.getByRole('menuitem', { name: /Security center/ }).click();
    await expect(page.getByRole('dialog')).toContainText('TEast');
    await expect(page.getByRole('dialog').locator('.panel-gold code')).toHaveText('0x1234...abcd');
    await expect(page.locator('header').getByRole('button', { name: /TEast/ })).toBeVisible();
  });
}


test('embedded gateway reconciles pending UUID from server status only', async ({ page }) => {
  test.skip(!process.env.TEST_ONRAMP_API_KEY, 'Runs with TEST_ONRAMP_API_KEY');
  const state = await mockSupabase(page, { restore: true });
  const id='44444444-4444-4444-8444-444444444444';
  await page.route('https://buy.onramper.com/**', route => route.fulfill({body:'<html>Secure checkout</html>',contentType:'text/html'}));
  await page.route('**/rest/v1/transactions*', route => route.request().method()==='POST' ? route.fulfill({json:{id,status:'pending'}}) : route.fallback());
  await page.goto('/');
  await page.locator('header').getByRole('button',{name:'$25.00 USDT',exact:true}).click();
  await page.getByRole('button',{name:'Deposit $50',exact:true}).click();
  const iframe=page.getByTitle('Secure Onramper checkout');
  await expect(iframe).toBeVisible();
  const url=new URL(await iframe.getAttribute('src'));
  expect(url.searchParams.get('partnerContext')).toBe(id);
  expect(url.searchParams.get('wallets')).toContain(walletAddress);
  await page.evaluate(()=>window.postMessage({status:'completed',amount:1000000},'*'));
  expect(state.balance).toBe(25);
  state.balance=75;state.transactions=[{id,status:'completed',fiat_amount:50,created_at:new Date().toISOString()}];
  await expect(page.getByText('Deposit completed! Your balance has been updated.')).toBeVisible({timeout:12000});
  await expect(page.locator('header').getByRole('button',{name:'$75.00 USDT',exact:true})).toBeVisible();
});

test('direct crypto renders a real QR and verifies using the session bearer token',async({page})=>{
 const state=await mockSupabase(page,{restore:true});
 const hash='0x'+'a'.repeat(64);
 await page.route('**/.netlify/functions/verify-onchain-deposit',route=>{
  expect(route.request().headers().authorization).toBe(`Bearer ${accessToken}`);
  expect(route.request().postDataJSON()).toEqual({txHash:hash});
  state.balance=35;
  return route.fulfill({json:{credited:true,amount:10,status:'completed'}});
 });
 await page.goto('/');
 await page.locator('header').getByRole('button',{name:'$25.00 USDT',exact:true}).click();
 await page.getByRole('button',{name:'Crypto (USDT)'}).click();
 await expect(page.locator('[aria-label="Deposit address QR code"] svg')).toBeVisible();
 await page.locator('#polygon-tx').fill(hash);
 await page.getByRole('button',{name:'Verify On-Chain Deposit',exact:true}).click();
 await expect(page.getByText('Deposit verified! $10.00 credited.')).toBeVisible();
 await expect(page.locator('header').getByRole('button',{name:'$35.00 USDT',exact:true})).toBeVisible();
});

test('withdrawal methods show limits, crypto submission and off-ramp fallback',async({page})=>{
 const state=await mockSupabase(page,{restore:true});
 await page.route('**/.netlify/functions/process-withdrawal',route=>{
  expect(route.request().headers().authorization).toBe(`Bearer ${accessToken}`);
  if(route.request().postDataJSON()?.action==='limits')return route.fulfill({json:{daily_limit:100,used_today:0,offrampEnabled:false}});
  const body=route.request().postDataJSON();expect(body.amount).toBe(5);expect(body.requestId).toMatch(/^[0-9a-f-]{36}$/);
  state.balance=20;return route.fulfill({json:{status:'completed',txHash:'0x'+'b'.repeat(64),transactionId:'withdrawal'}});
 });
 await page.goto('/');
 await page.locator('header').getByRole('button',{name:'$25.00 USDT',exact:true}).click();
 await page.getByRole('button',{name:'Withdraw',exact:true}).click();
 const panel=page.getByRole('region',{name:'Withdraw funds'});
 await expect(panel).toContainText('Used today: $0.00 / $100.00 USDT');
 await panel.locator('#withdraw-address').fill('0x'+'2'.repeat(40));
 await panel.locator('#withdraw-amount').fill('5');
 await panel.getByRole('button',{name:'Withdraw USDT (Polygon)',exact:true}).click();
 await expect(panel.getByText('Withdrawal completed.')).toBeVisible();
 await expect(panel.getByRole('link',{name:'View transaction on Polygonscan'})).toHaveAttribute('href','https://polygonscan.com/tx/0x'+'b'.repeat(64));
 await expect(page.locator('header').getByRole('button',{name:'$20.00 USDT',exact:true})).toBeVisible();
 await panel.getByRole('button',{name:'Fiat / Card (Off-Ramp)',exact:true}).click();
 await expect(panel).toContainText('Off-ramp is not yet enabled');
});

test('enabled merchant embeds sell checkout without automatically sending custody funds',async({page})=>{
 test.skip(!process.env.TEST_ONRAMP_API_KEY,'Requires configured widget key');
 await mockSupabase(page,{restore:true});
 await page.route('**/.netlify/functions/process-withdrawal',route=>{expect(route.request().method()).toBe('POST');expect(route.request().postDataJSON()).toEqual({action:'limits'});return route.fulfill({json:{daily_limit:100,used_today:0,offrampEnabled:true}});});
 await page.route('https://buy.onramper.com/**',route=>route.fulfill({body:'<html>Provider sell flow</html>',contentType:'text/html'}));
 await page.goto('/');
 await page.locator('header').getByRole('button',{name:'$25.00 USDT',exact:true}).click();
 await page.getByRole('button',{name:'Withdraw',exact:true}).click();
 const panel=page.getByRole('region',{name:'Withdraw funds'});
 await panel.getByRole('button',{name:'Fiat / Card (Off-Ramp)',exact:true}).click();
 await panel.locator('#withdraw-amount').fill('10');
 await panel.getByRole('button',{name:'Open card payout checkout'}).click();
 const frame=panel.getByTitle('Onramper card payout checkout');await expect(frame).toBeVisible();
 const url=new URL(await frame.getAttribute('src'));expect(url.searchParams.get('mode')).toBe('sell');expect(url.searchParams.get('defaultAmount')).toBe('10');
});

for(const slug of ['blackjack-vip','roulette-european']){
 test('live terminal settles and verifies '+slug,async({page})=>{
  const state=await mockSupabase(page,{restore:true});
  const {evaluateRound,sha}=await import('../src/lib/games/liveGames.ts');
  const seed='browser-room-seed',commitment=await sha(seed);
  const game=slug.includes('roulette')?'roulette':'blackjack';
  await page.route('**/rest/v1/game_rounds*',route=>route.fulfill({json:[]}));
  await page.route('**/rest/v1/rooms*',route=>route.fulfill({json:[{id:slug,min_bet_usdt:1,max_bet_usdt:100,dealer_bankroll_usdt:10000}]}));
  await page.route('**/rest/v1/rpc/live_room_commitment',route=>route.fulfill({json:{server_seed_hash:commitment,nonce:0}}));
  await page.route('**/rest/v1/rpc/play_live_room_round',async route=>{
   const body=route.request().postDataJSON();expect(body.p_expected_seed_hash).toBe(commitment);
   const result=await evaluateRound(game,body.p_bet_choice,seed,body.p_client_seed,0);
   const payout=Math.floor(body.p_wager_usdt*result.payout_multiplier*100)/100;
   state.balance=state.balance-body.p_wager_usdt+payout;
   await route.fulfill({json:{...result,round_id:'round-live',server_seed:seed,server_seed_hash:commitment,client_seed:body.p_client_seed,nonce:0,wager_usdt:body.p_wager_usdt,payout_usdt:payout,balance_usdt:state.balance}});
  });
  await page.goto('/room/'+slug);
  const terminal=page.getByRole('region',{name:'Live table terminal'});
  for(const chip of ['$1','$5','$25','$100'])await expect(terminal.getByRole('button',{name:chip,exact:true})).toBeVisible();
  await expect(terminal.getByLabel('CV Vision HUD')).toContainText('Simulated recognition telemetry');
  if(game==='roulette')await terminal.getByRole('button',{name:'Green Zero (36x)',exact:true}).click();
  await terminal.getByRole('button',{name:'$5',exact:true}).click();
  await expect(page.locator('header').getByRole('button',{name:'$25.00 USDT',exact:true})).toBeVisible();
  await terminal.getByRole('button',{name:'Place Bet & Deal'}).click();
  await expect(terminal.getByText('SHA-256 proof verified',{exact:true})).toBeVisible();
  await expect(terminal.getByText('Round History Feed')).toBeVisible();
  await expect(page.locator('header').getByRole('button',{name:'$'+state.balance.toFixed(2)+' USDT',exact:true})).toBeVisible();
 });
}

test('tournaments broadcast, payout positions and deterministic demo leaderboard',async({page})=>{
 const state=await mockSupabase(page);
 await page.route('**/rest/v1/tournaments*',route=>route.fulfill({json:[]}));
 await page.route('https://www.youtube.com/embed/**',route=>route.fulfill({body:'<html>Broadcast fixture</html>',contentType:'text/html'}));
 await page.goto('/tournaments');
 await expect(page.getByTitle('YouTube video player')).toHaveAttribute('src','https://www.youtube.com/embed/jvHrUnuLFuk?si=Kciso9CBRpCybBM9&start=840');
 const arena=page.getByRole('region',{name:'Tournament arena'});
 await expect(arena).toContainText('1st: 45%');await expect(arena).toContainText('4th–5th: 5%');
 await expect(arena.getByRole('table')).toContainText('RiverFox');
 await arena.getByRole('button',{name:'Register / Buy-In'}).click();
 await arena.getByRole('button',{name:'Play Tournament Hand'}).click();
 await expect(arena.getByRole('status')).toContainText('Demo knockout won');
 await expect(arena.getByRole('table')).toContainText('ELIMINATED');
 await arena.getByRole('button',{name:'Live Rooms Leaderboard Race',exact:true}).click();
 await arena.getByRole('button',{name:'Register / Buy-In'}).click();
 await arena.getByRole('button',{name:'Play Tournament Hand'}).click();
 await expect(arena.getByRole('status')).toContainText('Demo race points added');
 expect(state.calls.some(call=>call.path.endsWith('/join_tournament'))).toBe(false);
 expect(state.balance).toBe(25);
});

test('funded tournament controls call authenticated registration and prize RPCs',async({page})=>{
 const state=await mockSupabase(page,{restore:true});
 const {sha}=await import('../src/lib/games/liveGames.ts');const seed='funded-tournament-vector',commitment=await sha(seed);
 const event={id:'event',slug:'funded-event',title:'Funded Knockout',format:'elimination',is_demo:false,buy_in_usdt:0,prize_pool_usdt:1000,tournament_entries:[]};
 await page.route('**/rest/v1/tournaments*',route=>route.fulfill({json:[event]}));
 await page.route('https://www.youtube.com/embed/**',route=>route.fulfill({body:'<html>Broadcast fixture</html>',contentType:'text/html'}));
 await page.route('**/rest/v1/rpc/join_tournament',route=>{expect(route.request().postDataJSON().p_tournament_slug).toBe('funded-event');event.tournament_entries=[{id:'entry',nickname:'TestPlayer',chip_stack:250000,points:0,position:1,bounties_won:0,status:'active'}];return route.fulfill({json:event.tournament_entries[0]});});
 await page.route('**/rest/v1/rpc/tournament_commitment',route=>route.fulfill({json:{server_seed_hash:commitment,nonce:0}}));
 await page.route('**/rest/v1/rpc/play_tournament_hand',route=>{expect(route.request().postDataJSON().p_expected_seed_hash).toBe(commitment);state.balance=475;event.tournament_entries[0].status='cashed';return route.fulfill({json:{entry:event.tournament_entries[0],summary:'Champion',prize:450,server_seed:seed,server_seed_hash:commitment,nonce:0,client_seed:'standard'}});});
 await page.goto('/tournaments');
 await expect(page.locator('header').getByRole('button',{name:'$25.00 USDT',exact:true})).toBeVisible();
 const arena=page.getByRole('region',{name:'Tournament arena'});await expect(arena).toContainText('Funded tournament');
 await arena.getByRole('button',{name:'Register / Buy-In'}).click();await expect(arena.getByRole('status')).toContainText('Registration confirmed');
 await arena.getByRole('button',{name:'Play Tournament Hand'}).click();await expect(arena.getByRole('status')).toContainText('Prize $450.00 USDT');
 await expect(page.locator('header').getByRole('button',{name:'$475.00 USDT',exact:true})).toBeVisible();
});

test('balance still refreshes when transaction history is unavailable',async({page})=>{
 const state=await mockSupabase(page,{restore:true});
 await page.route('**/rest/v1/transactions*',route=>route.fulfill({status:503,json:{message:'History unavailable'}}));
 await page.goto('/');
 await expect(page.locator('header').getByRole('button',{name:'$25.00 USDT',exact:true})).toBeVisible();
 state.balance=31;
 await expect.poll(()=>typeof state.pushWalletUpdate).toBe('function');
 state.pushWalletUpdate();
 await expect(page.locator('header').getByRole('button',{name:'$31.00 USDT',exact:true})).toBeVisible();
});

test('wallet modal translates dynamic controls and switches back to English cleanly',async({page})=>{
 await mockSupabase(page,{restore:true});
 await page.route('**/.netlify/functions/process-withdrawal',route=>route.fulfill({json:{daily_limit:100,used_today:0,offrampEnabled:false}}));
 await page.goto('/');
 await page.locator('header').getByRole('button',{name:'$25.00 USDT',exact:true}).click();
 await expect(page.getByRole('dialog')).toContainText('Current Balance');
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('dealerdao:langchange',{detail:'uk'})));
 const modal=page.getByRole('dialog');
 await expect(modal).toContainText('Поточний баланс');
 await expect(modal.getByRole('button',{name:'Депозит $50',exact:true})).toBeVisible();
 await modal.getByRole('button',{name:'Виведення',exact:true}).click();
 await expect(modal).toContainText('Доступний баланс для виведення:');
 await expect(modal.getByRole('button',{name:'Фіат / Картка (виведення)',exact:true})).toBeVisible();
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('dealerdao:langchange',{detail:'en'})));
 await expect(modal).toContainText('Available withdrawal balance:');
 await expect(modal.getByRole('button',{name:'Withdraw USDT (Polygon)',exact:true})).toBeVisible();
});

test('live and tournament controls have reactive Ukrainian translations',async({page})=>{
 await mockSupabase(page,{restore:true});
 await page.route('**/rest/v1/game_rounds*',route=>route.fulfill({json:[]}));
 await page.route('**/rest/v1/rooms*',route=>route.fulfill({json:[{id:'blackjack-vip',min_bet_usdt:1,max_bet_usdt:100,dealer_bankroll_usdt:1000}]}));
 await page.route('**/rest/v1/tournaments*',route=>route.fulfill({json:[]}));
 await page.route('https://www.youtube.com/embed/**',route=>route.fulfill({body:'<html>Broadcast fixture</html>',contentType:'text/html'}));
 await page.goto('/room/blackjack-vip');
 await page.locator('header').getByRole('button',{name:'UA',exact:true}).click();
 await expect(page.getByRole('region',{name:'Ігровий термінал'}).getByRole('button',{name:'Поставити та роздати'})).toBeVisible();
 await page.goto('/tournaments');
 const arena=page.getByRole('region',{name:'Турнірна арена'});
 await expect(arena.getByRole('button',{name:'Реєстрація / Бай-ін'})).toBeVisible();
 await arena.getByRole('button',{name:'Реєстрація / Бай-ін'}).click();
 await expect(arena.getByRole('status')).toContainText('Зареєстровано в локальному демо');
 await page.locator('header').getByRole('button',{name:'EN',exact:true}).click();
 await expect(page.getByRole('region',{name:'Tournament arena'}).getByRole('status')).toContainText('Registered in local demo');
});

test('a 0.38-USDT player can run multiple cent coin flips with exact waterfall and live balances',async({page})=>{
 const state=await mockSupabase(page,{restore:true});state.balance=0.38;state.settled=0.38;
 await page.goto('/');const game=page.locator('#coin-flip');
 await expect(game.locator('#coin-bet')).toHaveAttribute('min','0.01');
 for(const amount of ['$0.01','$0.05','$0.10','$1','$5','$25'])await expect(game.getByRole('button',{name:amount,exact:true})).toBeVisible();
 await game.getByRole('button',{name:'$0.01',exact:true}).click();
 for(const balance of [0.37,0.38,0.39]){
  await game.getByRole('button',{name:'Flip Coin',exact:true}).click();
  await expect(game.getByText('Updated balance: $'+balance.toFixed(2)+' USDT',{exact:true})).toBeVisible();
  await expect(game.getByRole('button',{name:'Flip Coin',exact:true})).toBeEnabled();
  await expect(page.locator('header').getByRole('button',{name:'$'+balance.toFixed(2)+' USDT',exact:true})).toBeVisible();
 }
 expect(state.lossPool).toBe(0);expect(state.house).toBe(99999.99);expect(state.rounds).toHaveLength(3);
 expect(state.calls.filter(c=>c.path.endsWith('/play_coin_flip')).every(c=>c.body.p_bet_amount===0.01)).toBe(true);
});

for(const slug of ['blackjack-vip','blackjack-classic','roulette-european','roulette-speed','baccarat-squeeze','holdem-nolimit']){
 test('micro wager settles and verifies '+slug+' from a 0.38-USDT balance',async({page})=>{
  const state=await mockSupabase(page,{restore:true});state.balance=0.38;state.settled=0.38;
  const {evaluateRound,sha,gameForRoom}=await import('../src/lib/games/liveGames.ts');
  const seed='micro-room-vector',commitment=await sha(seed);let amount;
  await page.route('**/rest/v1/game_rounds*',route=>route.fulfill({json:[]}));
  await page.route('**/rest/v1/rooms*',route=>route.fulfill({json:[{id:slug,min_bet_usdt:0.01,max_bet_usdt:500,dealer_bankroll_usdt:50000}]}));
  await page.route('**/rest/v1/rpc/live_room_commitment',route=>route.fulfill({json:{server_seed_hash:commitment,nonce:0}}));
  await page.route('**/rest/v1/rpc/play_live_room_round',async route=>{
   const body=route.request().postDataJSON();amount=body.p_wager_usdt;expect(amount).toBe(0.01);
   const result=await evaluateRound(gameForRoom(slug),body.p_bet_choice,seed,body.p_client_seed,0);
   const payout=Math.floor(Math.round(amount*100)*Math.round(result.payout_multiplier*100)/100)/100;
   state.balance=Number((state.balance-amount+payout).toFixed(2));
   await route.fulfill({json:{...result,round_id:'micro-live',server_seed:seed,server_seed_hash:commitment,client_seed:body.p_client_seed,nonce:0,wager_usdt:amount,payout_usdt:payout,balance_usdt:state.balance}});
  });
  await page.goto('/room/'+slug);const terminal=page.getByRole('region',{name:'Live table terminal'});
  for(const chip of ['$0.01','$0.10','$1','$5','$25','$100'])await expect(terminal.getByRole('button',{name:chip,exact:true})).toBeVisible();
  await expect(terminal.locator('input[type=number]')).toHaveAttribute('min','0.01');
  await terminal.getByRole('button',{name:'$0.01',exact:true}).click();
  await terminal.getByRole('button',{name:'Place Bet & Deal',exact:true}).click();
  await expect(terminal.getByText('SHA-256 proof verified',{exact:true})).toBeVisible();
  await expect(page.locator('header').getByRole('button',{name:'$'+state.balance.toFixed(2)+' USDT',exact:true})).toBeVisible();
  expect(amount).toBe(0.01);
 });
}

test('five-cent withdrawal validates cents and translates its minimum from a 0.38-USDT wallet',async({page})=>{
 const state=await mockSupabase(page,{restore:true});state.balance=0.38;state.settled=0.38;let submitted=0;
 await page.route('**/.netlify/functions/process-withdrawal',route=>{
  const body=route.request().postDataJSON();
  if(body.action==='limits')return route.fulfill({json:{daily_limit:100,used_today:submitted?0.05:0,offrampEnabled:false}});
  expect(body.amount).toBe(0.05);submitted++;state.balance=0.33;
  return route.fulfill({json:{status:'completed',transactionId:'micro-withdrawal',txHash:'0x'+'e'.repeat(64)}});
 });
 await page.goto('/');await page.locator('header').getByRole('button',{name:'$0.38 USDT',exact:true}).click();
 await page.getByRole('button',{name:'Withdraw',exact:true}).click();
 const panel=page.getByRole('region',{name:/^(Withdraw funds|Вивести кошти)$/}),button=panel.getByRole('button',{name:'Withdraw USDT (Polygon)',exact:true});
 await expect(panel.locator('#withdraw-amount')).toHaveAttribute('min','0.05');
 await panel.locator('#withdraw-address').fill('0x'+'2'.repeat(40));
 for(const bad of ['0.04','0.051']){await panel.locator('#withdraw-amount').fill(bad);await expect(button).toBeDisabled();}
 await panel.locator('#withdraw-amount').fill('0.05');await expect(button).toBeEnabled();
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('dealerdao:langchange',{detail:'uk'})));
 await expect(panel).toContainText('Мінімальне криптовиведення: $0.05 USDT.');
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('dealerdao:langchange',{detail:'en'})));
 await button.click();await expect(panel.getByText('Withdrawal completed.')).toBeVisible();
 await expect(page.locator('header').getByRole('button',{name:'$0.33 USDT',exact:true})).toBeVisible();expect(submitted).toBe(1);
});

test('wallet displays safe server withdrawal diagnostics for limits and submission failures',async({page})=>{
 await mockSupabase(page,{restore:true});let limitsFail=true;
 const schema='Withdrawal database schema/signature unavailable. Apply pending migrations through 0011 and reload the PostgREST schema cache.';
 const gas='Active signer: insufficient on-chain POL gas; fund the signer with POL.';
 await page.route('**/.netlify/functions/process-withdrawal',route=>{
  const body=route.request().postDataJSON();
  if(body.action==='limits')return limitsFail?route.fulfill({status:409,json:{status:'failed',error:schema}}):route.fulfill({json:{daily_limit:100,used_today:0,offrampEnabled:false}});
  return route.fulfill({status:409,json:{status:'failed',error:gas}});
 });
 await page.goto('/');await page.locator('header').getByRole('button',{name:'$25.00 USDT',exact:true}).click();
 await page.getByRole('button',{name:'Withdraw',exact:true}).click();
 const panel=page.getByRole('region',{name:'Withdraw funds'});await expect(panel.getByRole('alert')).toContainText(schema);
 limitsFail=false;await page.getByRole('button',{name:'Deposit',exact:true}).click();await page.getByRole('button',{name:'Withdraw',exact:true}).click();
 await panel.locator('#withdraw-address').fill('0x'+'2'.repeat(40));
 await panel.getByRole('button',{name:'Withdraw USDT (Polygon)',exact:true}).click();
 await expect(panel.getByRole('alert')).toContainText(gas);
});
