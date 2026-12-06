import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const implementations = [
  ['upstream', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
  ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
];
const browser = await chromium.launch();
const reference = new Map();
try {
  for (const [implementation, url] of implementations) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ viewport: { width: 760, height: 780 }, reducedMotion });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const scope = page.locator('[data-case=native]');
      const heading = scope.getByRole('heading', { level: 2, name: 'Service status', exact: true });
      const paragraph = scope.getByRole('paragraph');
      const badges = scope.locator('[data-native=badges]');
      const dot = badges.getByText('Healthy', { exact: true }).locator('[aria-hidden=true]');
      const inline = scope.getByRole('link', { name: 'Status details', exact: true });
      const plain = scope.getByRole('link', { name: 'Plain details', exact: true });
      const powered = scope.getByRole('link', { name: 'Cloudflare logo Powered by Cloudflare', exact: true });
      const logos = scope.locator('[data-native=logos]').getByRole('img', { name: 'Cloudflare logo', exact: true });
      await expect(heading).toBeVisible();
      await expect(paragraph).toHaveText('Current region');
      assert.equal(await badges.ariaSnapshot(), '- text: Active Healthy External');
      await expect(badges.getByRole('status')).toHaveCount(0);
      await expect(dot).toHaveCSS('width', '7px');
      await expect(dot).toHaveCSS('height', '7px');
      await expect(logos).toHaveCount(3);
      await expect(powered).toHaveAttribute('target', '_blank');
      await expect(powered).toHaveAttribute('rel', /\bnoopener\b/);
      await expect(powered).toHaveAttribute('rel', /\bnoreferrer\b/);

      const visual = await scope.locator('h2,p,[data-native=badges]>span,[data-native=links]>a,[data-native=logos]>svg,[data-native=logos]>a').evaluateAll(items => items.map(el => {
        const style = getComputedStyle(el);
        const { width, height } = el.getBoundingClientRect();
        return {
          width, height, color: style.color, duration: style.transitionDuration,
          font: [style.fontSize, style.fontWeight, style.lineHeight], display: style.display,
          chrome: [style.backgroundColor, style.borderWidth, style.borderRadius, style.textDecorationLine],
          motion: [style.transitionProperty, style.animationName],
        };
      }));
      if (implementation === 'upstream') reference.set(reducedMotion, visual);
      else {
        for (const [index, actual] of visual.entries()) {
          const expected = reference.get(reducedMotion)[index];
          assert.ok(Math.abs(actual.width - expected.width) <= 3.5, `width of native case ${index}`);
          for (const key of ['height', 'font', 'display', 'chrome', 'motion']) {
            assert.deepEqual(actual[key], expected[key], `${key} of native case ${index}`);
          }
          assert.equal(actual.color, index === 1 ? 'oklch(0.556 0 none)' : expected.color);
          assert.equal(actual.duration, [5, 6, 9].includes(index) ? '0.15s' : expected.duration);
        }
        const local = scope.locator('[data-native=kumo-logos]');
        const wordmark = local.getByRole('img', { name: 'Kumo Svelte', exact: true });
        const mark = local.getByRole('img', { name: 'Kumo mark', exact: true });
        await expect(wordmark).toHaveCSS('width', '132px');
        await expect(mark).toHaveCSS('width', '36px');
        await expect(wordmark).toHaveCSS('height', '24px');
        await expect(mark).toHaveCSS('height', '24px');
        await expect(mark.locator('text')).toHaveCount(0);
        await expect(wordmark.locator('g')).toHaveAttribute('aria-hidden', 'true');
        assert.deepEqual(await local.locator('svg').evaluateAll(items => items.map(el => el.tabIndex)), [-1, -1]);
      }
      assert.deepEqual(await scope.locator('h2,p,[data-native=badges]>span,[data-native=logos]>svg').evaluateAll(
        items => items.map(el => el.tabIndex)), [-1, -1, -1, -1, -1, -1, -1]);

      await plain.evaluate(el => {
        for (const type of ['transitionrun', 'transitionend']) {
          el.addEventListener(type, event => {
            if (event.propertyName === 'color') el.dataset[event.type] = getComputedStyle(el).color;
          });
        }
      });
      await expect(plain).not.toHaveAttribute('data-transitionrun', /./);
      await plain.hover();
      await expect(plain).toHaveAttribute('data-transitionrun', /.+/);
      await expect(plain).toHaveAttribute('data-transitionend', /0\.7\)$/);
      await page.mouse.move(0, 0);
      await expect(plain).toHaveCSS('color', 'oklch(0.424 0.199 265.638)');

      await inline.focus();
      await page.keyboard.press('Space');
      await expect(inline).toBeFocused();
      assert.equal(new URL(page.url()).hash, '');
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#native-destination$/);
      await plain.click();
      await expect(page).toHaveURL(/#native-plain-destination$/);
      await plain.focus();
      await page.keyboard.press('Tab');
      await expect(powered).toBeFocused();
      const popupPromise = page.waitForEvent('popup');
      await page.keyboard.press('Enter');
      const popup = await popupPromise;
      await expect(popup).toHaveURL(/#powered-destination$/);
      await expect(popup.locator('#powered-destination')).toHaveText('Powered link destination');
      await popup.close();
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
  console.log('Badge, Text, Link, Cloudflare Logo, and Svelte Kumo Logo: computed geometry, accessibility, native navigation, and motion.');
} finally {
  await browser.close();
}
