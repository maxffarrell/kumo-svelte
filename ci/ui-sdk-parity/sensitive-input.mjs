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
      const form = page.locator('[data-case=sensitive]');
      const masked = form.getByRole('button', { name: 'Fixture token, masked.', exact: true });
      const disabled = form.getByRole('button', { name: 'Unavailable fixture, masked.', exact: true });
      const input = form.locator('#sensitive-fixture');
      const revealed = form.getByRole('textbox', { name: 'Fixture token', exact: true });
      const copy = form.getByRole('button', { name: 'Copy to clipboard', exact: true });
      const after = form.getByRole('button', { name: 'After token', exact: true });
      await expect(masked).toHaveAccessibleDescription('Click or press Enter to reveal. Value hidden');
      await expect(disabled).toBeDisabled();
      await expect(disabled.getByRole('button', { name: 'Copy to clipboard', exact: true })).toHaveCount(0);
      await expect(revealed).toHaveCount(0);
      await expect(input).toHaveAttribute('type', 'password');
      await expect(input).toHaveAttribute('tabindex', '-1');
      await expect(input).toHaveAttribute('readonly', '');
      await expect(copy).toHaveCSS('opacity', '0');

      await masked.hover();
      const running = await copy.evaluate(element =>
        element.getAnimations().some(animation => animation.transitionProperty === 'opacity'));
      assert.equal(running, true);
      await expect(copy).toHaveCSS('opacity', '1');
      await masked.focus();
      await page.keyboard.press('Enter');
      await expect(revealed).toBeFocused();
      await expect(masked).toHaveCount(0);
      await expect(revealed).toHaveValue('initial fixture');
      await expect(revealed).toBeEditable();
      await revealed.fill('edited fixture');
      await revealed.press('Escape');
      await expect(masked).toBeFocused();
      await expect(revealed).toHaveCount(0);
      await page.keyboard.press('Tab');
      await expect(copy).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(form.getByRole('button', { name: 'Copied', exact: true })).toBeFocused();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'edited fixture');
      assert.deepEqual(await form.evaluate(element => [...new FormData(element)]), [['token', 'edited fixture']]);

      await masked.click();
      await expect(revealed).toBeFocused();
      await after.click();
      await expect(masked).toBeVisible();
      await expect(revealed).toHaveCount(0);
      const resetButton = form.getByRole('button', { name: 'Reset token', exact: true });
      const preserved = [['token', 'edited fixture']];
      for (const cancel of [true, false]) {
        const observation = await form.evaluateHandle((container, cancelReset) => {
          const read = () => ({
            values: [...new FormData(container)],
            output: container.querySelector('output').textContent,
            focused: document.activeElement === container.querySelector('button[type=reset]'),
            masked: container.querySelector('#sensitive-fixture').getAttribute('aria-hidden'),
          });
          return { done: new Promise(resolve => container.addEventListener('reset', event => {
            if (cancelReset) event.preventDefault();
            setTimeout(() => {
              const afterDispatch = read();
              requestAnimationFrame(() => resolve({
                trusted: event.isTrusted, canceled: event.defaultPrevented,
                afterDispatch, next: read(),
              }));
            }, 0);
          }, { once: true })) };
        }, cancel);
        await resetButton.click();
        const record = await observation.evaluate(result => Promise.race([
          result.done,
          new Promise((_, reject) => setTimeout(() => reject(new Error('No reset event recorded')), 3000)),
        ]));
        assert.equal(record.trusted, true);
        assert.equal(record.canceled, cancel);
        assert.deepEqual(record.afterDispatch, {
          values: preserved, output: 'edited fixture', focused: true, masked: 'true',
        });
        assert.deepEqual(record.next, record.afterDispatch);
        await expect(masked).toHaveAccessibleDescription('Click or press Enter to reveal. Value hidden');
      }
      const scriptedReset = await form.evaluate(async container => {
        container.reset();
        const immediate = Array.from(new FormData(container).entries());
        await new Promise(requestAnimationFrame);
        return [immediate, Array.from(new FormData(container).entries())];
      });
      assert.deepEqual(scriptedReset, [preserved, preserved]);

      const geometry = await masked.evaluate(element => {
        const { width, height } = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return { width, height, radius: style.borderRadius, color: style.backgroundColor };
      });
      console.log(JSON.stringify({ implementation, reducedMotion, geometry, running }));
      if (implementation === 'upstream') reference.set(reducedMotion, geometry);
      else assert.deepEqual(geometry, reference.get(reducedMotion));
      if (implementation === 'svelte') {
        const stock = page.locator('[data-case=stock-password]');
        const stockControl = stock.locator('input');
        await expect(stockControl).toHaveAttribute('type', 'password');
        await expect(stockControl).toHaveAccessibleName('Stock password');
        await expect(stockControl).toBeEditable();
        await expect(stockControl).not.toHaveAttribute('aria-hidden', 'true');
        await stockControl.focus();
        await expect(stockControl).toBeFocused();
        await expect(stock.getByRole('button', { name: 'Stock password, masked.', exact: true })).toHaveCount(0);
      }
      assert.deepEqual(errors, []);
      await context.close();
    }
  }
} finally {
  await browser.close();
}
