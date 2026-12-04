import { expect, test } from '@playwright/test';

test('contact demo blocks incomplete data, validates, resets and restores focus', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  const polygonRpc = 'https://polygon-bor-rpc.publicnode.com/';
  await page.route(polygonRpc, (route) => route.fulfill({
    json: { jsonrpc: '2.0', id: 1, result: '0x89' },
    headers: { 'access-control-allow-origin': '*' },
  }));
  await page.goto('/contact');
  const submit = page.getByRole('button', { name: 'Validate form' });
  const name = page.getByLabel('Your name');
  const email = page.locator('#contact-email');
  const phone = page.getByLabel('Phone number');
  const reason = page.getByLabel('Reason for contact');
  const message = page.getByLabel('Message', { exact: true });
  const consent = page.getByRole('checkbox', { name: 'I agree to the privacy policy.' });
  const pageErrors = [];
  const formRequests = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('request', (request) => {
    const isStatusProbe = request.url() === polygonRpc && request.method() === 'POST'
      && request.postData() === '{"jsonrpc":"2.0","method":"eth_chainId","params":[],"id":1}';
    if (!isStatusProbe && !['GET', 'HEAD'].includes(request.method())) formRequests.push(request.url());
  });

  await submit.press('Enter');
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription('Enter at least 2 characters.');
  await expect(page.locator('#contact-name-error')).toBeVisible();
  await expect(phone).toHaveAttribute('aria-invalid', 'true');
  await expect(consent).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await name.fill('Ірина О’Браєн');
  await email.fill('broken@host');
  await phone.fill('0501234567');
  await reason.selectOption('support');
  await message.fill('Привіт, у мене є питання про цю платформу.');
  await consent.check();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(phone).toHaveAttribute('aria-invalid', 'true');
  await email.fill('student@example.com');
  await phone.fill('+380501234567');
  await expect(email).toHaveAttribute('aria-invalid', 'false');
  await expect(phone).toHaveAttribute('aria-invalid', 'false');

  await submit.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Form validation passed' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('No message was sent.');
  await expect(dialog.getByRole('button', { name: 'Close confirmation' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(submit).toBeFocused();
  for (const field of [name, email, phone, reason, message]) await expect(field).toHaveValue('');
  await expect(consent).not.toBeChecked();
  expect(formRequests).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test('contact errors and confirmation are available in Ukrainian', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('dealerdao_lang', 'uk'));
  await page.goto('/contact');
  const submit = page.getByRole('button', { name: 'Перевірити форму' });
  await submit.press('Enter');
  await expect(page.locator('#contact-phone-error')).toHaveText('Після +380 введіть 9 цифр.');
  await page.locator('#contact-name').fill('Ірина');
  await page.locator('#contact-email').fill('student@example.com');
  await page.locator('#contact-phone').fill('+380501234567');
  await page.locator('#contact-msg').fill('Тестове повідомлення.');
  await page.locator('#contact-consent').check();
  await submit.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Форма пройшла перевірку' })).toBeVisible();
});

test('calculator suppresses invalid estimates and recovers without browser errors', async ({ page }) => {
  const browserErrors = [];
  page.on('pageerror', (error) => browserErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });
  await page.goto('/');
  const min = page.locator('#calc-min-bet-input');
  const max = page.locator('#calc-max-bet-input');
  const result = page.locator('#calculator .calc-summary-panel');
  await max.scrollIntoViewIfNeeded();
  await expect(result).toContainText('$6,000');

  for (const [value, error] of [
    ['', 'Enter a bet amount.'],
    ['0', 'Enter a value from 10 to 2000 USDT.'],
    ['-10', 'Enter a value from 10 to 2000 USDT.'],
    ['2010', 'Enter a value from 10 to 2000 USDT.'],
    ['10.5', 'Use increments of 10 USDT.'],
  ]) {
    await max.fill(value);
    await expect(max).toHaveAttribute('aria-invalid', 'true');
    await expect(max).toHaveAccessibleDescription(new RegExp(error.replace('.', '\\.')));
    await expect(result).toContainText('Check the inputs to see an estimate.');
    await expect(result).not.toContainText(/NaN|Infinity|USDT/);
    await expect(result.getByRole('button')).toHaveCount(0);
  }

  await min.fill('90');
  await max.fill('10');
  await expect(max).toHaveAccessibleDescription(/maximum bet must be at least the minimum bet/i);
  await expect(result).toContainText('Check the inputs to see an estimate.');
  await max.fill('200');
  await expect(max).toHaveAttribute('aria-invalid', 'false');
  await expect(result).toContainText('$12,000');
  expect(browserErrors).toEqual([]);
});
