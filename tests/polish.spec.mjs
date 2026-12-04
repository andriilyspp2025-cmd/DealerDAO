import { expect, test } from '@playwright/test';
import axe from 'axe-core';

test('the hand ticker pauses, copies full hashes and initializes after Astro navigation', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const ticker = page.getByRole('region', { name: 'Provably Fair', exact: true });
  const track = ticker.locator('.ticker-track');
  const pause = ticker.getByRole('button', { name: 'Pause ticker' });
  const hashes = ticker.getByRole('button', { name: /Copy hash/ });
  const toast = ticker.getByRole('status');
  await expect(hashes).toHaveCount(7);
  await ticker.scrollIntoViewIfNeeded();
  await expect(track).toHaveCSS('animation-play-state', 'running');
  await ticker.hover();
  await expect(track).toHaveCSS('animation-play-state', 'paused');

  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  await expect(track).toHaveCSS('animation-name', 'none');
  const hash = await hashes.last().getAttribute('data-copy-hash');
  expect(hash).toMatch(/^0x[0-9a-f]{64}$/);
  await hashes.last().focus();
  await page.keyboard.press('Enter');
  await expect(toast).toHaveText('Hash copied to clipboard');
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(hash);
  await pause.click();
  await expect(track).toHaveCSS('animation-name', 'fair-ticker-loop');

  await page.evaluate(() => { window.__tickerNavigation = true; });
  await page.locator('.site-header a[href="/live-rooms"]').first().click();
  await expect(page).toHaveURL(/\/live-rooms\/?$/);
  await page.goBack();
  expect(await page.evaluate(() => window.__tickerNavigation)).toBe(true);
  await expect(pause).toHaveAttribute('aria-pressed', 'false');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(pause).toBeHidden();
  await expect(track).toHaveCSS('animation-name', 'none');
  await hashes.first().click();
  await expect(toast).toHaveText('Hash copied to clipboard');
});

test('bankroll interpolates and the gallery stays within its frames with motion on or off', async ({ page }) => {
  await page.goto('/live-rooms/');
  await page.locator('.site-header .brand-mark').click();
  await expect(page).toHaveURL('/');
  const heroLine = page.locator('#hero-title .hero-line > em');
  await expect(heroLine).toHaveCSS('animation-name', 'hero-line-reveal');
  await expect(heroLine).toHaveCSS('animation-delay', '0.052s');

  const calculator = page.locator('#calculator');
  const recommended = calculator.locator('.calc-number').first();
  const meter = calculator.getByRole('meter', { name: 'Bankroll risk profile' });
  const fill = meter.locator('.risk-fill');
  await calculator.locator('#calc-max-bet-input').scrollIntoViewIfNeeded();
  await expect(recommended).toHaveText('6,000');
  await recommended.evaluate((number) => {
    const observer = new MutationObserver(() => {
      const value = Number(number.textContent.replaceAll(',', ''));
      if (value > 6000 && value < 9000) number.dataset.interpolated = '';
    });
    observer.observe(number, { subtree: true, childList: true, characterData: true });
  });
  await calculator.getByRole('button', { name: 'Conservative' }).click();
  await expect(recommended).toHaveAttribute('data-interpolated', '');
  await expect(recommended).toHaveText('9,000');
  await expect(meter).toHaveAttribute('aria-valuenow', '1');
  await expect(fill).toHaveCSS('background-color', 'rgb(0, 66, 37)');

  const gallery = page.locator('[data-gallery-parallax]');
  const firstImage = gallery.locator('img').first();
  await gallery.evaluate((element) => window.scrollTo({
    top: element.getBoundingClientRect().top + scrollY - innerHeight * .8,
    behavior: 'instant',
  }));
  await expect.poll(() => gallery.evaluate((collage) => {
    const [left, right] = collage.querySelectorAll('img');
    const offset = (image) => new DOMMatrix(getComputedStyle(image).transform).m42;
    return offset(left) >= 5 && offset(left) <= 22 && Math.abs(offset(left) + offset(right)) < .01;
  })).toBe(true);

  await page.setViewportSize({ width: 375, height: 850 });
  await expect(firstImage).toHaveCSS('transform', 'none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(heroLine).toHaveCSS('animation-name', 'none');
  await calculator.getByRole('button', { name: 'Aggressive' }).click();
  await expect(recommended).toHaveText('4,200');
  await expect(meter).toHaveAttribute('aria-valuenow', '3');
  await expect(fill).toHaveCSS('transition-property', 'all');
  await expect(fill).toHaveCSS('background-color', 'rgb(74, 0, 0)');

  await page.addScriptTag({ content: axe.source });
  const checkContrast = () => page.evaluate(async () => {
    const report = await window.axe.run(['.editorial-hero', '.fair-ticker', '.calc-summary-panel', '#design-gallery'], {
      runOnly: ['color-contrast'],
    });
    return report.violations.flatMap(({ nodes }) => nodes.map(({ target }) => target));
  });
  expect(await checkContrast()).toEqual([]);
  const theme = page.getByRole('button', { name: 'Dark theme' });
  await theme.click();
  await expect(theme).toHaveAttribute('aria-pressed', 'false');
  expect(await checkContrast()).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});
