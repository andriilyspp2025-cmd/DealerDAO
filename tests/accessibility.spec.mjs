import { test, expect } from '@playwright/test';
import axe from 'axe-core';

for (const language of ['en', 'uk']) {
  for (const width of [390, 1440]) {
    test(`accessible landing and room cards (${language}, ${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.addInitScript(lang => localStorage.setItem('dealerdao_lang', lang), language);

      for (const path of ['/', '/live-rooms']) {
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        await expect(page.getByRole('progressbar').first()).toBeVisible();
        await page.addScriptTag({ content: axe.source });
        const violations = await page.evaluate(async () => {
          const results = await window.axe.run(document, {
            runOnly: { type: 'rule', values: [
              'aria-progressbar-name', 'color-contrast', 'heading-order', 'target-size',
            ] },
          });
          return results.violations.map(({ id, nodes }) => ({
            id, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
          }));
        });
        expect(violations, `Accessibility violations on ${path}`).toEqual([]);

        for (const bar of await page.getByRole('progressbar').all()) {
          await expect(bar).toHaveAccessibleName(/bankroll health|стан банкролу/i);
        }
        for (const link of await page.locator('footer a.underline').all()) {
          const bounds = await link.boundingBox();
          expect(bounds.height).toBeGreaterThanOrEqual(44);
          expect(bounds.width).toBeGreaterThanOrEqual(24);
        }
      }
    });
  }
}
