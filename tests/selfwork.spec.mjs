import { expect, test } from '@playwright/test';
import axe from 'axe-core';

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
