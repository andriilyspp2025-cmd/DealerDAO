import { expect, test } from '@playwright/test';

test('the curtain covers the scroll reset while the common layers stay live', async ({ page }) => {
  await page.goto('/');
  const header = page.locator('.site-header');
  const rooms = header.getByRole('link', { name: 'Live rooms' });
  const root = page.locator('html');
  await expect(page.locator('astro-island[ssr]').filter({ has: header })).toHaveCount(0);
  await page.evaluate(() => {
    window.scrollTo({ top: 900, behavior: 'instant' });
    const layerSelectors = ['.site-header', '.ambient', '.ambient-grid', '[data-toast]', 'footer'];
    const curtain = document.querySelector('[data-route-curtain]');
    const layers = layerSelectors.map((selector) => document.querySelector(selector));
    const main = document.querySelector('main');
    const drift = document.getAnimations().find(({ id }) => id === 'ambient-drift');
    const state = window.__routeResult = {};

    document.addEventListener('astro:before-preparation', () => { state.start = performance.now(); }, { once: true });
    document.addEventListener('astro:before-swap', () => {
      state.oldScroll = scrollY;
      state.covered = !curtain.hidden && new DOMMatrix(getComputedStyle(curtain.firstElementChild).transform).m42 === 0;
      state.palette = getComputedStyle(curtain.firstElementChild).backgroundColor;
      state.outgoing = main.getAnimations().find(({ id }) => id === 'route-outgoing')?.effect.getTiming().duration;
    }, { once: true });
    document.addEventListener('astro:after-swap', () => {
      state.layersStayed = layerSelectors.every((selector, index) => document.querySelector(selector) === layers[index]);
      state.mainChanged = document.querySelector('main') !== main;
      state.newScroll = scrollY;
      state.driftStayed = !!drift && document.getAnimations().includes(drift);
      const arrival = document.querySelector('main').getAnimations().find(({ id }) => id === 'route-incoming');
      state.incoming = arrival?.effect.getTiming().duration;
      void arrival?.finished.then(() => { state.elapsed = performance.now() - state.start; });
    }, { once: true });
  });

  await rooms.click();
  await expect(page).toHaveURL(/\/live-rooms\/?$/);
  await expect(rooms).toHaveAttribute('aria-current', 'page');
  await expect(root).not.toHaveAttribute('data-route-phase');
  const result = await page.evaluate(() => window.__routeResult);
  expect(result).toMatchObject({
    covered: true,
    palette: 'rgb(1, 50, 32)',
    outgoing: 320,
    layersStayed: true,
    mainChanged: true,
    newScroll: 0,
    driftStayed: true,
    incoming: 450,
  });
  expect(result.oldScroll).toBeGreaterThan(0);
  expect(result.elapsed).toBeGreaterThanOrEqual(690);
  await expect(header.locator('[data-scroll-progress]')).toHaveCSS('transform', 'matrix(0, 0, 0, 1, 0, 0)');

  await page.evaluate(() => {
    document.addEventListener('astro:after-swap', () => {
      const heroLine = document.querySelector('.hero-headline[lang="en"] .hero-letter');
      window.__heroPausedOnSwap = !!heroLine && getComputedStyle(heroLine).animationPlayState === 'paused';
    }, { once: true });
  });
  await header.locator('.brand-mark').click();
  await expect(page).toHaveURL('/');
  expect(await page.evaluate(() => window.__heroPausedOnSwap)).toBe(true);
  await expect(page.locator('.hero-letter:visible').first()).toHaveCSS('animation-play-state', 'running');
  await expect(root).not.toHaveAttribute('data-route-phase');
  const security = header.getByRole('link', { name: 'Security' });
  await security.click();
  await expect(page).toHaveURL(/#security$/);
  await expect(security).toHaveAttribute('aria-current', 'location');
  await expect(root).not.toHaveAttribute('data-route-phase');
});

test('the light curtain has a fallback and a motion preference change releases a pending navigation', async ({ page }) => {
  await page.addInitScript(() => {
    document.startViewTransition = undefined;
    localStorage.setItem('dealerdao-theme', 'light');
  });
  await page.goto('/');
  await page.locator('.site-header a[href="/live-rooms"]').first().click();
  const panel = page.locator('[data-route-curtain] > div');
  await expect(panel).toBeVisible();
  await expect(panel).toHaveCSS('background-color', 'rgb(230, 226, 218)');
  await expect(panel).toHaveCSS('border-top-color', 'rgb(0, 66, 37)');
  await expect(page).toHaveURL(/\/live-rooms\/?$/);
  await expect(panel).toBeHidden();

  let releaseResponse;
  const gate = new Promise((resolve) => { releaseResponse = resolve; });
  await page.route('**/tournaments', async (route) => {
    await gate;
    await route.continue();
  });
  await page.locator('.site-header a[href="/tournaments"]').first().click();
  await expect(panel).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(panel).toBeHidden();
  releaseResponse();
  await expect(page).toHaveURL(/\/tournaments\/?$/);
  await expect(page.locator('html')).not.toHaveAttribute('data-route-phase');

  await page.evaluate(() => {
    document.addEventListener('astro:after-swap', () => {
      window.__reducedArrival = document.querySelector('main').getAnimations().map(({ id }) => id);
    }, { once: true });
  });
  await page.locator('.site-header .brand-mark').click();
  await expect(page).toHaveURL('/');
  await expect.poll(() => page.evaluate(() => window.__reducedArrival)).toEqual(['route-fade']);
  await expect(panel).toBeHidden();
  await expect(page.locator('.hero-letter:visible').first()).toHaveCSS('animation-name', 'none');
});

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
