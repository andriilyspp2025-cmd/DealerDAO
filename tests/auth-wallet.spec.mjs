import { test, expect } from '@playwright/test';

const user = { id: '11111111-1111-4111-8111-111111111111', email: 'player@example.com', aud: 'authenticated', role: 'authenticated', user_metadata: {}, app_metadata: {} };
const walletAddress = '0x123456789012345678901234567890123456abcd';
const session = { access_token: 'test-token', refresh_token: 'test-refresh', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user };

async function mockSupabase(page, { restore = false, failDeposit = false, missingWallet = false, immediateSignup = false } = {}) {
  const state = { balance: 25, transactions: [], calls: [], ensureCount: 0 };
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
    else if (path.endsWith('/profiles')) data = { id: user.id, nickname: 'TestPlayer', country: 'CA', tier: 'tier_0' };
    else if (path.endsWith('/nickname_available')) data = body.p_nickname !== 'taken_name';
    else if (path.endsWith('/resolve_nickname')) data = user.email;
    else if (path.endsWith('/ensure_user_wallet')) { state.ensureCount++; data = 'wallet-id'; }
    else if (path.endsWith('/wallets')) data = missingWallet && state.ensureCount === 1 ? null : { id: 'wallet-id', user_id: user.id, wallet_address: walletAddress, balance_usdt: state.balance.toFixed(2), network: 'polygon' };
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
