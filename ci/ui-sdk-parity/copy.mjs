import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch();
const reference = new Map();
try {
  for (const [implementation, url] of [
    ['upstream', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
    ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
  ]) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'], reducedMotion });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const form = page.locator('[data-case=copy]');
      const masked = form.locator('[data-copy=masked]');
      const inline = form.locator('[data-copy=inline]');
      const reveal = masked.getByRole('button', { name: 'Reveal value', exact: true });
      const hide = masked.getByRole('button', { name: 'Hide value', exact: true });
      const copy = masked.getByRole('button', { name: 'Copy to clipboard', exact: true });
      const inlineCopy = inline.getByRole('button', { name: 'Copy to clipboard', exact: true });
      const copiedInline = inline.getByRole('button', { name: 'Copied', exact: true });
      const readClipboard = () => page.evaluate(() => navigator.clipboard.readText());
      await page.evaluate(() => navigator.clipboard.writeText('initial fixture'));
      await form.evaluate(element => {
        element.dataset.submissions = '0';
        element.addEventListener('submit', event => {
          event.preventDefault();
          element.dataset.submissions = String(Number(element.dataset.submissions) + 1);
        });
      });
      await expect(masked.getByText('••••••••', { exact: true })).toBeVisible();
      await expect(masked.getByText('Visible fixture', { exact: true })).toHaveCount(0);
      await expect(reveal).toHaveAttribute('aria-pressed', 'false');
      await expect(masked.locator('span[aria-live=polite]')).toBeEmpty();
      await expect(inline.locator('span[aria-live=polite]')).toBeEmpty();
      await expect(inlineCopy.locator('svg')).toHaveCSS('opacity', '0');
      await expect(inlineCopy.locator('svg')).toHaveAttribute('aria-hidden', 'true');

      await page.evaluate(() => document.fonts.ready);
      const layout = await form.locator('[data-copy=masked]>div,button').evaluateAll(elements => elements.map(element => {
        const style = getComputedStyle(element);
        const { width, height } = element.getBoundingClientRect();
        return { width, height, radius: style.borderRadius, font: style.fontSize };
      }));
      if (implementation === 'upstream') reference.set(reducedMotion, layout);
      else {
        const expected = reference.get(reducedMotion);
        assert.equal(layout.length, expected.length);
        for (const [index, { width, ...styles }] of layout.entries()) {
          const { width: expectedWidth, ...expectedStyles } = expected[index];
          assert.ok(Math.abs(width - expectedWidth) <= 4, JSON.stringify({ index, width, expectedWidth }));
          assert.deepEqual(styles, index === 2 ? { ...expectedStyles, radius: '0px' } : expectedStyles);
        }
      }

      await reveal.click();
      await expect(hide).toHaveAttribute('aria-pressed', 'true');
      await expect(hide).toBeFocused();
      await expect(masked.getByText('Visible fixture', { exact: true })).toBeVisible();
      await hide.press('Space');
      await expect(reveal).toHaveAttribute('aria-pressed', 'false');
      await expect(reveal).toBeFocused();
      assert.equal(await readClipboard(), 'initial fixture');
      await page.keyboard.press('Tab');
      await expect(copy).toBeFocused();
      await copy.press('Enter');
      await expect(masked.locator('span[aria-live=polite]')).toHaveText('Fixture written');
      assert.equal(await readClipboard(), 'Copied fixture');
      await expect(copy).toBeFocused();
      await expect(masked.getByText('Visible fixture', { exact: true })).toHaveCount(0);
      const movingIcons = await copy.evaluate(element => element.getAnimations({ subtree: true })
        .filter(animation => ['opacity', 'translate'].includes(animation.transitionProperty)).length);
      assert.ok(movingIcons > 0, 'clipboard icons animate while switching');

      await page.keyboard.press('Tab');
      await expect(inlineCopy).toBeFocused();
      const opacityTransition = await inlineCopy.locator('svg').evaluate(element =>
        element.getAnimations().some(animation => animation.transitionProperty === 'opacity'));
      assert.equal(opacityTransition, reducedMotion === 'no-preference');
      await expect(inlineCopy.locator('svg')).toHaveCSS('opacity', '1');
      await inlineCopy.click();
      await expect(copiedInline).toBeFocused();
      await expect(inline.locator('span[aria-live=polite]')).toHaveText('Copied');
      assert.equal(await readClipboard(), 'Inline fixture value');
      await expect(form).toHaveAttribute('data-submissions', '0');
      await expect(inlineCopy).toBeFocused();
      await expect(inline.locator('span[aria-live=polite]')).toBeEmpty();
      await expect(masked.locator('span[aria-live=polite]')).toBeEmpty();
      await page.evaluate(() => navigator.clipboard.writeText('cancellation fixture'));
      await form.evaluate(element => {
        element.addEventListener('click', event => event.preventDefault(), { capture: true, once: true });
      });
      await inlineCopy.press('Enter');
      await expect(inlineCopy).toBeFocused();
      await expect(inline.locator('span[aria-live=polite]')).toBeEmpty();
      assert.equal(await readClipboard(), 'cancellation fixture');
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ implementation, reducedMotion, layout, movingIcons, opacityTransition }));
      await context.close();
    }
  }
} finally {
  await browser.close();
}
