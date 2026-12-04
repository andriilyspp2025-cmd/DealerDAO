import { expect, test } from '@playwright/test';

test('client navigation preserves the palette and remounts the journey controls', async ({ page }) => {
  await page.goto('/');
  const header = page.locator('.site-header');
  const toggle = header.getByRole('button', { name: 'Dark theme' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('astro-island[ssr]').filter({ has: header })).toHaveCount(0);
  await page.evaluate(() => { window.__navigationTest = true; });

  await page.evaluate(() => {
    document.querySelector('.site-header .hidden.lg\\:flex .theme-toggle').click();
    document.querySelector('.site-header a[href="/live-rooms"]').click();
  });

  await expect(page).toHaveURL(/\/live-rooms\/?$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verified rooms streaming live');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('html')).not.toHaveClass(/\b(dark|theme-rift)\b/);
  expect(await page.evaluate(() => window.__navigationTest)).toBe(true);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  const players = page.locator('#how-it-works').getByRole('tab', { name: /For Players/i });
  await players.click();
  await expect(players).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#how-it-works').getByRole('tabpanel')).toHaveCount(1);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');

  await page.getByRole('link', { name: 'Contact DealerDAO', exact: true }).click();
  await expect(page).toHaveURL(/\/contact\/?$/);
  await page.locator('#contact-submit').click();
  await expect(page.locator('#contact-email')).toHaveAttribute('aria-invalid', 'true');
  await page.goBack();
  await page.getByRole('link', { name: 'Contact DealerDAO', exact: true }).click();
  await page.locator('#contact-submit').click();
  await expect(page.locator('#contact-email')).toHaveAttribute('aria-invalid', 'true');
});

test('micro-interactions preserve text and respect reduced motion', async ({ page }) => {
  await page.goto('/');
  const progress = page.locator('[data-scroll-progress]');
  await expect(progress).toHaveCSS('height', '2px');
  await expect(progress).toHaveCSS('transform', 'matrix(0, 0, 0, 1, 0, 0)');
  const cta = page.getByRole('link', { name: 'Choose a live room' });
  await cta.hover({ position: { x: 8, y: 8 } });
  await expect.poll(() => cta.evaluate((node) => parseFloat(node.style.getPropertyValue('--magnet-x')))).toBeLessThan(0);

  const hash = page.getByText('0x9c4...e21', { exact: true });
  await hash.scrollIntoViewIfNeeded();
  await hash.evaluate((node) => {
    new MutationObserver(() => {
      if (node.hasAttribute('data-scramble-frame')) node.dataset.scrambleObserved = '';
    }).observe(node, { attributes: true, attributeFilter: ['data-scramble-frame'] });
  });
  await hash.hover();
  await expect(hash).toHaveAttribute('data-scramble-observed', '');
  await expect(hash).toHaveText('0x9c4...e21');

  const photo = page.locator('[data-gallery-preview]').first();
  await photo.hover({ position: { x: 50, y: 50 } });
  await expect(photo.locator('.studio-view')).toHaveCSS('opacity', '1');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(hash).not.toHaveAttribute('data-scramble-frame');
  await expect(cta).toHaveCSS('translate', 'none');

  await page.getByRole('button', { name: 'Dark theme' }).click();
  await expect(progress).toHaveCSS('background-color', 'rgb(0, 66, 37)');
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await expect(progress).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
});
