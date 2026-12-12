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
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const scope = page.locator('[data-case=pagination]');
      const known = scope.getByRole('navigation', { name: 'Pagination', exact: true });
      const unknown = scope.getByRole('navigation', { name: 'More results', exact: true });
      const info = scope.locator('[aria-live=polite]').first();
      const output = scope.locator('output');
      const first = known.getByRole('button', { name: 'First page', exact: true });
      const prev = known.getByRole('button', { name: 'Previous page', exact: true });
      const next = known.getByRole('button', { name: 'Next page', exact: true });
      const last = known.getByRole('button', { name: 'Last page', exact: true });
      const edit = known.getByRole('textbox', { name: 'Page number', exact: true });
      await expect(first).toBeDisabled();
      await expect(prev).toBeDisabled();
      await expect(edit).toHaveValue('1');
      await expect(info).toHaveAttribute('aria-atomic', 'true');
      await expect(info).toHaveText('Showing 1-10 of 25');
      await expect(unknown.getByRole('button')).toHaveCount(2);
      await expect(unknown.getByRole('textbox')).toHaveCount(0);
      await next.click();
      await expect(next).toBeFocused();
      await expect(output).toHaveText('2:1');
      await expect(info).toHaveText('Showing 11-20 of 25');
      await page.keyboard.press('Tab');
      await expect(last).toBeFocused();
      await page.keyboard.press('Space');
      await expect(output).toHaveText('3:1');
      await expect(next).toBeDisabled();
      await expect(last).toBeDisabled();
      await expect(info).toHaveText('Showing 21-25 of 25');

      await edit.fill('garbage');
      await edit.press('Enter');
      await expect(edit).toHaveValue('3');
      await expect(output).toHaveText('3:1');
      await edit.fill('0');
      await edit.press('Enter');
      await expect(edit).toBeFocused();
      await expect(edit).toHaveValue('1');
      await expect(output).toHaveText('1:1');
      await edit.fill('2');
      await page.keyboard.press('Tab');
      await expect(next).toBeFocused();
      await expect(output).toHaveText('2:1');

      const unknownNext = unknown.getByRole('button', { name: 'Next page', exact: true });
      const unknownPrev = unknown.getByRole('button', { name: 'Previous page', exact: true });
      await expect(unknownPrev).toBeDisabled();
      await unknownNext.focus();
      await page.keyboard.press('Enter');
      await expect(output).toHaveText('2:2');
      await expect(unknownNext).toBeDisabled();
      await unknownPrev.click();
      await expect(output).toHaveText('2:1');

      const geometry = await known.locator('button,input').evaluateAll(items => items.map(element => {
        const { width, height } = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return { width, height, radius: style.borderRadius, font: style.fontSize };
      }));
      if (implementation === 'upstream') reference.set(reducedMotion, geometry);
      else assert.deepEqual(geometry, reference.get(reducedMotion).map((item, index) =>
        ({ ...item, width: index === 2 ? item.width : item.width + 2 })));
      await prev.hover();
      const motion = await prev.evaluate(element => ({
        duration: getComputedStyle(element).transitionDuration,
        running: element.getAnimations().map(animation => animation.transitionProperty).sort(),
      }));
      assert.deepEqual(motion, { duration: '0s', running: [] });
      if (implementation === 'svelte') {
        const stock = page.locator('[data-case=stock-pagination]');
        await stock.getByRole('button', { name: 'Before stock pages', exact: true }).focus();
        await page.keyboard.press('Tab');
        const stockPrev = stock.getByRole('button', { name: 'Previous stock page', exact: true });
        await expect(stockPrev).toBeFocused();
        await expect(stockPrev).toHaveAttribute('aria-disabled', 'true');
        await page.keyboard.press('Enter');
        await expect(stock.locator('output')).toHaveText('1');
        await first.click();
        await expect(output).toHaveText('1:1');
        await expect(first).toBeDisabled();
        await next.focus();
        await first.focus();
        await expect(first).not.toBeFocused();
      }
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ implementation, reducedMotion, geometry, motion }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
