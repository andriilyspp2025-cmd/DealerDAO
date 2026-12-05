import { expect, test } from '@playwright/test';
import axe from 'axe-core';

test('the hand ticker pauses, copies full hashes and initializes after Astro navigation', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const ticker = page.getByRole('region', { name: 'Provably Fair', exact: true });
  const track = ticker.locator('.ticker-track');
  const hashes = ticker.getByRole('button', { name: /Copy hash/ });
  const toast = page.locator('[data-toast]');
  await expect(hashes).toHaveCount(7);
  await ticker.scrollIntoViewIfNeeded();
  await expect(track).toHaveCSS('animation-play-state', 'running');
  await expect(ticker.locator('.ticker-strip')).toHaveCSS('mask-image', /linear-gradient/);
  await ticker.hover();
  await expect(track).toHaveCSS('animation-play-state', 'paused');

  const hash = await hashes.last().getAttribute('data-copy-hash');
  expect(hash).toMatch(/^0x[0-9a-f]{64}$/);
  await page.keyboard.press('Tab');
  await hashes.last().press('Enter');
  await expect(toast).toHaveText('Hash copied to clipboard');
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(hash);
  await expect(track).toHaveCSS('animation-name', 'none');

  await page.evaluate(() => { window.__tickerNavigation = true; });
  await page.locator('.site-header a[href="/live-rooms"]').first().click();
  await expect(page).toHaveURL(/\/live-rooms\/?$/);
  await expect(toast).toHaveText('Hash copied to clipboard');
  await page.goBack();
  expect(await page.evaluate(() => window.__tickerNavigation)).toBe(true);
  await expect(track).toHaveCSS('animation-name', 'fair-ticker-loop');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(track).toHaveCSS('animation-name', 'none');
  await hashes.first().click();
  await expect(toast).toHaveText('Hash copied to clipboard');
});

test('home anchors focus their destinations and the footer and HUD stay readable at 375px', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('.editorial-hero');
  const deposit = hero.getByRole('link', { name: 'Calculate deposit' });
  await deposit.hover();
  await expect(deposit.locator('svg')).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 4)');
  await deposit.click();
  await expect(page).toHaveURL(/#calculator$/);
  const calc = page.locator('#calculator');
  await expect(calc).toBeFocused();
  await expect.poll(() => calc.locator(':scope > div').first().evaluate((panel) => (
    panel.getAnimations().find(({ id }) => id === 'anchor-focus-pulse')?.effect.getTiming().duration
  ))).toBe(1400);

  await page.setViewportSize({ width: 375, height: 820 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
  await hero.getByRole('link', { name: 'Choose a live room' }).click();
  await expect(page).toHaveURL(/#live-rooms$/);
  const rooms = page.locator('#live-rooms');
  await expect(rooms).toBeFocused();
  const hud = rooms.locator('[data-cv-hud]').first();
  await expect(hud).toHaveText('CV 99.8%');
  await expect(hud).toHaveCSS('backdrop-filter', 'blur(8px)');
  await expect(hud).toHaveCSS('color', 'rgb(0, 66, 37)');
  await expect(rooms.locator('.badge-live')).toHaveCount(0);
  await expect(rooms.getByText('TBL-01', { exact: true })).toBeVisible();

  const footer = page.getByRole('contentinfo');
  const back = footer.getByRole('link', { name: 'Back to top' });
  await back.scrollIntoViewIfNeeded();
  await expect(footer.getByText('Polygon RPC', { exact: true })).toHaveCount(0);
  await expect(footer.getByText('Demo telemetry', { exact: true })).toHaveCount(0);
  await expect(footer.locator('.footer-base').getByRole('link', { name: 'Back to top' })).toBeVisible();
  await expect(footer.getByRole('link', { name: 'Launch a room' })).toHaveAttribute('href', '/dealer-application');
  for (const name of ['Privacy Policy', 'Terms of Service', 'AML / KYC Policy']) {
    await expect(footer.getByRole('link', { name, exact: true })).toHaveCount(1);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await back.click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test('Ukrainian Hero and footer fit at desktop and mobile widths in both themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [1440, 375]) {
    await page.setViewportSize({ width, height: 820 });
    await page.goto(width === 1440 ? '/?lang=uk' : '/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
    const hero = page.locator('.editorial-hero');
    const title = hero.getByRole('heading', { level: 1 });
    const footer = page.getByRole('contentinfo');
    for (const theme of ['dark', 'light']) {
      await expect(title).toHaveAccessibleName('Живий стіл, кожна карта на виду.');
      expect(await page.locator('html').getAttribute('class')).toMatch(theme === 'dark' ? /\bdark\b/ : /^(?!.*\bdark\b)/);
      const layout = await hero.evaluate(async (section) => {
        const title = section.querySelector('h1');
        const headline = title.querySelector('.hero-headline[lang="uk"]');
        const italic = headline.querySelector('em .sr-only');
        const fonts = await Promise.all([
          document.fonts.load('600 48px "Cormorant Garamond"', headline.querySelector('.hero-line').textContent),
          document.fonts.load('italic 600 48px "Cormorant Garamond"', italic.textContent),
          document.fonts.load('400 16px Inter', 'Кімната Ґ Ї Є І'),
        ]);
        const rows = [...headline.querySelectorAll('.hero-line > *, .hero-accent > [aria-hidden]')];
        const bounds = headline.getBoundingClientRect();
        const rowsFit = rows.every(element => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const text = range.getBoundingClientRect();
          return text.width > 0 && text.right <= bounds.right;
        });
        const actions = section.querySelector('.hero-actions').getBoundingClientRect();
        return {
          font: getComputedStyle(title).fontFamily,
          loaded: fonts.every((faces) => faces.length && faces.every((face) => face.status === 'loaded')),
          rows: rows.length,
          rowsFit,
          actionsFit: actions.top >= 73 && actions.bottom <= innerHeight,
          pageWidth: document.documentElement.scrollWidth,
        };
      });
      expect(layout).toMatchObject({ font: '"Cormorant Garamond", serif', loaded: true, rows: 3, rowsFit: true, actionsFit: true, pageWidth: width });
      await expect(hero.getByRole('link', { name: 'Обрати кімнату' })).toBeVisible();
      await expect(hero.getByRole('link', { name: 'Розрахувати депозит' })).toBeVisible();
      await expect(footer.getByRole('link', { name: 'DealerDAO', exact: true })).toBeVisible();
      await expect(footer.getByRole('link', { name: 'Запустити кімнату' })).toBeVisible();
      for (const name of ['X', 'Telegram', 'GitHub']) {
        await expect(footer.getByRole('link', { name, exact: true })).toBeVisible();
      }
      await expect(footer.locator('.footer-base')).toContainText('© 2026 DealerDAO.');
      await expect(footer.locator('.footer-base').getByRole('link', { name: 'На початок' })).toBeVisible();
      await page.getByRole('button', { name: 'Темна тема' }).click();
    }
  }
});

test('Hero type-in restarts with the language, keeps its layout and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const heading = page.locator('#hero-title');
  const english = heading.locator('[lang="en"] .hero-letter');
  const ukrainian = heading.locator('[lang="uk"] .hero-letter');
  await expect(heading).toHaveAccessibleName('The live table, in full view.');
  await page.evaluate(() => document.fonts.ready);
  const englishHeight = (await heading.boundingBox()).height;
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  const result = await heading.evaluate((title) => {
    const first = title.querySelector('[lang="en"] .hero-letter');
    const last = title.querySelector('[lang="en"] .hero-letter:last-child');
    const animations = title.getAnimations({ subtree: true });
    const elements = [title, ...document.querySelectorAll('.hero-description, .hero-actions')];
    function sample(time) {
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = time;
      }
      return {
        first: Number(getComputedStyle(first).opacity),
        last: Number(getComputedStyle(last).opacity),
        caret: Number(getComputedStyle(last, '::after').opacity),
        layout: elements.map(element => element.getBoundingClientRect().toJSON()),
      };
    }
    const end = parseFloat(getComputedStyle(last).getPropertyValue('--letter-start'));
    return [sample(0), sample(510), sample(end + 300), sample(end + 800), sample(end + 910)];
  });
  const [start, typing, typed, fading, finished] = result;
  await expect(english.first()).toHaveCSS('animation-delay', '0.4s');
  expect(start).toMatchObject({ first: 0, last: 0, caret: 0 });
  expect(typing).toMatchObject({ first: 1, last: 0 });
  expect(typed).toMatchObject({ first: 1, last: 1, caret: 1 });
  expect(fading.caret).toBeGreaterThan(0);
  expect(fading.caret).toBeLessThan(1);
  expect(finished.caret).toBe(0);
  for (const frame of result) expect(frame.layout).toEqual(start.layout);

  const nav = page.locator('.site-header');
  await nav.getByRole('button', { name: 'UA', exact: true }).click();
  await expect(heading).toHaveAccessibleName('Живий стіл, кожна карта на виду.');
  await expect(ukrainian.first()).toHaveCSS('animation-name', 'hero-letter-in');
  await expect(ukrainian.first()).toHaveCSS('animation-play-state', 'running');
  const accentRows = heading.locator('[lang="uk"] .hero-accent-row');
  await expect(accentRows).toHaveText(['кожна карта', 'на виду.']);
  const [rowEnd, nextRow, phraseEnd] = await accentRows.evaluateAll(([first, second]) => [
    first.lastElementChild,
    second.firstElementChild,
    second.lastElementChild,
  ].map(letter => {
    const style = getComputedStyle(letter);
    return {
      start: parseFloat(style.getPropertyValue('--letter-start')),
      interval: parseFloat(style.getPropertyValue('--letter-interval')),
      caret: getComputedStyle(letter, '::after').animationName,
    };
  }));
  expect(nextRow.start).toBe(rowEnd.start + rowEnd.interval);
  expect(rowEnd.caret).toBe('hero-caret-step');
  expect(phraseEnd.caret).toBe('hero-caret-fade');
  expect(phraseEnd.start - 400).toBeGreaterThan(2100);
  expect((await heading.boundingBox()).height).toBe(englishHeight);
  await nav.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(heading).toHaveAccessibleName('The live table, in full view.');
  await expect(english.first()).toHaveCSS('animation-play-state', 'running');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(english.first()).toHaveCSS('animation-name', 'none');
  await expect(english.last()).toHaveCSS('opacity', '1');
  await expect(heading.locator('[lang="en"]')).toBeVisible();
});

test('Lenis eases desktop wheel scrolling and releases native anchors, Astro swaps and reduced motion', async ({ page }) => {
  await page.goto('/');
  const root = page.locator('html');
  await expect(root).toHaveClass(/\blenis\b/);
  await page.mouse.move(380, 415);
  await page.mouse.wheel(0, 800);
  await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(600);

  await page.mouse.wheel(0, 600);
  await page.locator('.editorial-hero').getByRole('link', { name: 'Calculate deposit' }).press('Enter');
  await expect(page).toHaveURL(/#calculator$/);
  await expect(page.locator('#calculator')).toBeFocused();
  await page.locator('.site-header a[href="/live-rooms"]').first().click();
  await expect(page).toHaveURL(/\/live-rooms\/?$/);
  await expect(root).toHaveClass(/\blenis\b/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(root).not.toHaveClass(/\blenis\b/);
  await page.setViewportSize({ width: 375, height: 820 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(root).not.toHaveClass(/\blenis\b/);
});

test('bankroll interpolates and the gallery stays within its frames with motion on or off', async ({ page }) => {
  await page.goto('/live-rooms/');
  await page.locator('.site-header .brand-mark').click();
  await expect(page).toHaveURL('/');
  const heroLine = page.locator('#hero-title .hero-line:visible').first().locator('span');
  await expect(heroLine).toHaveCSS('animation-name', 'hero-line-reveal');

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
