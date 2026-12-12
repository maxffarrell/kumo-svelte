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
      const page = await browser.newPage({ reducedMotion });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      const svelte = implementation === 'svelte';
      if (svelte) await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const scope = page.locator('[data-case=toolbar]');
      const toolbar = scope.getByRole('toolbar', { name: 'Result tools', exact: true });
      const run = toolbar.getByRole('button', { name: 'Run search', exact: true });
      const disabled = toolbar.getByRole('button', { name: 'Unavailable action', exact: true });
      const terms = toolbar.getByRole('textbox', { name: 'Search terms', exact: true });
      const help = toolbar.getByRole('link', { name: 'Result help', exact: true });
      await expect(toolbar).toBeVisible();
      await expect(disabled).toBeDisabled();
      await expect(terms).toHaveValue('abc');
      await run.click();
      await expect(run).toBeFocused();
      await page.keyboard.press('Space');
      await expect(scope.locator('output')).toHaveText('2');
      await page.keyboard.press('Tab');
      if (svelte) {
        await expect(terms).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(help).toBeFocused();
        await page.keyboard.press('Shift+Tab');
        await expect(terms).toBeFocused();
      } else {
        await expect(scope.getByRole('button', { name: 'After result toolbar', exact: true })).toBeFocused();
        await run.focus();
        await page.keyboard.press('ArrowRight');
        await expect(disabled).toBeFocused();
        await expect(disabled).toHaveAttribute('aria-disabled', 'true');
        await page.keyboard.press('Enter');
        await expect(scope.locator('output')).toHaveText('2');
        await page.keyboard.press('ArrowRight');
        await expect(terms).toBeFocused();
      }

      await terms.evaluate(element => element.setSelectionRange(1, 1));
      await page.keyboard.press('ArrowRight');
      await expect(terms).toBeFocused();
      assert.equal(await terms.evaluate(element => element.selectionStart), 2);
      await page.keyboard.press('ArrowRight');
      await expect(terms).toBeFocused();
      assert.equal(await terms.evaluate(element => element.selectionStart), 3);
      await page.keyboard.press('ArrowRight');
      await expect(help).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(run).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(svelte ? terms : disabled).toBeFocused();
      await help.press('Enter');
      await expect(page).toHaveURL(/#toolbar-target$/);

      const geometry = await toolbar.locator('button,input,a').evaluateAll(elements => elements.map(element => {
        const { width, height } = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return { width, height, radius: style.borderRadius, font: style.fontSize };
      }));
      await scope.getByRole('button', { name: 'After result toolbar', exact: true }).hover();
      await run.hover();
      const motion = await run.evaluate(element => ({
        duration: getComputedStyle(element).transitionDuration,
        active: element.getAnimations().map(animation => animation.transitionProperty).sort(),
      }));
      assert.deepEqual(motion, { duration: '0s', active: [] });
      console.log(JSON.stringify({ implementation, reducedMotion, geometry, motion }));
      if (!svelte) reference.set(reducedMotion, geometry);
      else {
        for (const [index, { width, ...style }] of geometry.entries()) {
          const { width: expectedWidth, ...expectedStyle } = reference.get(reducedMotion)[index];
          assert.ok(Math.abs(width - expectedWidth + (index === 2 ? 55 : 0)) <= 3);
          assert.deepEqual(style, expectedStyle);
        }
        const stock = page.getByRole('toolbar', { name: 'Stock toolbar', exact: true });
        const first = stock.getByRole('button', { name: 'First stock tool', exact: true });
        const second = stock.getByRole('button', { name: 'Second stock tool', exact: true });
        await first.focus();
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button', { name: 'After stock toolbar', exact: true })).toBeFocused();
        await first.focus();
        await page.keyboard.press('ArrowRight');
        await expect(second).toBeFocused();
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
