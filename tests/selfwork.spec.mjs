import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import axe from 'axe-core';

test('role tabs and step progress work on desktop and 375px Editorial Print', async ({ page }) => {
  await page.goto('/#how-it-works');
  const section = page.locator('#how-it-works');
  const dealers = section.getByRole('tab', { name: 'For Dealers', exact: false });
  const players = section.getByRole('tab', { name: 'For Players', exact: false });
  const dealerPanel = section.getByRole('tabpanel', { name: 'For Dealers', exact: false });
  await expect(dealers).toHaveAttribute('aria-selected', 'true');
  await expect(section.getByRole('tabpanel')).toHaveCount(1);
  await expect(dealerPanel.getByRole('button')).toHaveCount(4);

  const launch = dealerPanel.getByRole('button', { name: 'Launch the room' });
  await launch.hover();
  await expect(dealerPanel.locator('[data-past]')).toHaveCount(3);
  await section.getByRole('heading', { level: 2 }).hover();
  await expect(dealerPanel.locator('[data-past]')).toHaveCount(0);
  await launch.click();
  await expect(launch).toHaveAttribute('aria-pressed', 'true');
  await section.getByRole('heading', { level: 2 }).hover();
  await expect(dealerPanel.locator('[data-past]')).toHaveCount(3);

  await dealers.focus();
  await page.keyboard.press('ArrowRight');
  await expect(players).toBeFocused();
  await expect(players).toHaveAttribute('aria-selected', 'true');
  await expect(dealerPanel).toBeHidden();
  const playerPanel = section.getByRole('tabpanel', { name: 'For Players', exact: false });
  await expect(playerPanel.getByRole('button')).toHaveCount(3);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 375, height: 850 });
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
  const verify = playerPanel.getByRole('button', { name: 'Play & verify' });
  await verify.focus();
  await page.keyboard.press('Enter');
  await expect(verify).toHaveAttribute('aria-pressed', 'true');
  await expect(playerPanel.locator('[data-past]')).toHaveCount(2);
  await expect(playerPanel.locator('.journey-steps')).toHaveCSS('animation-name', 'none');
  const geometry = await playerPanel.locator('.journey-step').first().evaluate((step) => {
    const track = getComputedStyle(step, '::before');
    return { trackWidth: track.width, trackHeight: parseFloat(track.height), viewport: document.documentElement.scrollWidth };
  });
  expect(geometry.trackWidth).toBe('1px');
  expect(geometry.trackHeight).toBeGreaterThan(1);
  expect(geometry.viewport).toBe(375);
});

test('trust panels preserve their layout and respect reduced motion', async ({ page }) => {
  await page.goto('/#security');
  const trust = page.locator('#security');
  const heading = await trust.getByRole('heading', { level: 2 }).boundingBox();
  const label = await trust.getByText('How verification works', { exact: true }).boundingBox();
  expect(Math.abs(heading.x - label.x)).toBeLessThan(1);
  expect(heading.y).toBeGreaterThan(label.y);
  await expect(trust.locator('.vault-lane')).toHaveCount(3);
  await expect(trust.locator('.vault-room-code')).toHaveText(['Room 01', 'Room 02', 'Room 03']);
  await expect(trust.locator('.vault-room-game')).toHaveText(['Blackjack', 'Poker', 'Baccarat']);
  await expect(trust.getByText('A♠ · 98.7% conf', { exact: true })).toBeVisible();
  await expect(trust.locator('.aml-methods li')).toHaveCount(4);

  const vault = trust.getByRole('article', { name: 'Isolated MPC vaults' });
  await expect(vault).toHaveCSS('backdrop-filter', 'blur(12px)');
  await vault.hover();
  await expect(vault).toHaveAttribute('data-spotlit', '');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(vault).not.toHaveAttribute('data-spotlit');
  await expect(trust.locator('.vision-scan')).toHaveCSS('animation-name', 'none');

  await page.getByRole('button', { name: 'Dark theme' }).click();
  await expect(vault).toHaveCSS('backdrop-filter', 'none');
  await expect(vault).toHaveCSS('border-top-width', '1px');
  await page.setViewportSize({ width: 320, height: 800 });
  const cards = await trust.locator('.trust-cards').boundingBox();
  const panels = await Promise.all((await trust.getByRole('article').all()).map((card) => card.boundingBox()));
  expect(panels.every((card) => Math.abs(card.x - cards.x) < 1 && card.width <= cards.width)).toBe(true);
  expect(await trust.locator('.vault-diagram').evaluate((diagram) => diagram.scrollWidth <= diagram.clientWidth)).toBe(true);
  expect(await trust.locator('.vision-panel').evaluate((panel) => panel.scrollWidth <= panel.clientWidth)).toBe(true);
});

test('theme fallback persists across pages and supports reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { document.startViewTransition = undefined; });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Dark theme' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('html')).not.toHaveClass(/\b(dark|theme-changing)\b/);
  await page.addScriptTag({ content: axe.source });
  const contrastViolations = await page.evaluate(async () => {
    const result = await window.axe.run(document, { runOnly: ['color-contrast'] });
    return result.violations.flatMap((violation) => violation.nodes.map((node) => node.target));
  });
  expect(contrastViolations).toEqual([]);
  await page.goto('/live-rooms');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-room-tilt] img')).toHaveCount(6);
  await page.getByRole('textbox', { name: /search/i }).fill('roulette');
  await expect(page.locator('[data-room-tilt] img')).toHaveCount(2);
  await toggle.click();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
});

test('local JSON renders safely and photo links work without the CDN', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
  const text = '<b>Custom review</b>';
  await page.route('**/data/data.json', (route) => route.fulfill({
    json: { reviews: Array.from({ length: 6 }, (_, index) => ({
      quote: text, author: `Reviewer ${index + 1}`, role: 'Test scenario',
    })) },
  }));
  await page.goto('/');
  const gallery = page.locator('#design-gallery');
  await expect(gallery.locator('a[data-fancybox]')).toHaveCount(6);
  const imageLink = await gallery.locator('a[data-fancybox]').first().getAttribute('href');
  expect(imageLink).toMatch(/\.webp$/);
  const imageResponse = await page.request.get(imageLink);
  expect(imageResponse.ok()).toBe(true);

  const reviews = page.locator('#reviews');
  await reviews.scrollIntoViewIfNeeded();
  await expect(reviews.locator('blockquote')).toHaveText(Array(6).fill(text));
  await expect(reviews.locator('blockquote b')).toHaveCount(0);
  await expect(reviews.locator('[data-review-controls]')).toBeHidden();
});

test('review navigation stays in one row across viewport sizes', async ({ page }) => {
  const swiperBundle = import.meta.resolve('swiper/bundle');
  await page.route('https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.*', (route) => {
    const name = new URL(route.request().url()).pathname.split('/').at(-1);
    return route.fulfill({
      path: fileURLToPath(new URL(name, swiperBundle)),
      headers: { 'access-control-allow-origin': '*' },
    });
  });
  await page.goto('/');
  const reviews = page.locator('#reviews');
  await reviews.scrollIntoViewIfNeeded();
  const controls = reviews.locator('[data-review-controls]');
  await expect(controls).toBeVisible();

  for (const [width, pages] of [[320, 6], [1013, 5], [1440, 4]]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(controls.locator('.swiper-pagination-bullet')).toHaveCount(pages);
    const row = await controls.boundingBox();
    const items = await Promise.all((await controls.locator(':scope > *').all()).map((item) => item.boundingBox()));
    expect(items.every((item) => item && Math.abs(item.y - row.y) < 1)).toBe(true);
    expect(Math.max(...items.map((item) => item.x + item.width))).toBeLessThanOrEqual(row.x + row.width + 1);
  }

  await controls.getByRole('button', { name: 'Next review' }).click();
  await expect(controls.locator('.swiper-pagination-bullet-active')).toHaveAttribute('aria-current', 'true');
  const autoplay = controls.getByRole('button', { name: 'Start autoplay' });
  await autoplay.click();
  await expect(controls.getByRole('button', { name: 'Pause autoplay' })).toHaveAttribute('data-playing', '');
  await page.evaluate(() => { window.__previousSwiper = document.querySelector('[data-review-slider]').swiper; });
  await page.locator('.site-header a[href="/live-rooms"]').first().click();
  await expect(page).toHaveURL(/\/live-rooms\/?$/);
  expect(await page.evaluate(() => window.__previousSwiper.destroyed)).toBe(true);
  await page.goBack();
  await reviews.scrollIntoViewIfNeeded();
  await expect(controls.getByRole('button', { name: 'Next review' })).toBeVisible();
  await controls.getByRole('button', { name: 'Next review' }).click();
  await expect(controls.locator('.swiper-pagination-bullet-active')).toHaveAttribute('aria-current', 'true');
});
