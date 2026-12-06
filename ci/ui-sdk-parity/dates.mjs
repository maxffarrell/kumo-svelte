import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch();
try {
  for (const [implementation, url] of [
    ['upstream', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
    ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
  ]) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ reducedMotion, timezoneId: 'UTC' });
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.clock.setFixedTime(new Date('2025-08-10T12:00:00Z'));
      await page.goto(url, { timeout: 30000 });
      const svelte = implementation === 'svelte';
      if (svelte) await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const scope = page.locator('[data-case=date-picker]');
      const calendar = svelte ? scope.getByRole('table') : scope.getByRole('grid', { name: 'August 2025' });
      const selected = calendar.getByRole('button', { name: /August 12\b|August 12th/ });
      const disabled = calendar.getByRole('button', { name: /August 13\b|August 13th/ });
      const day = calendar.getByRole('button', { name: /August 14\b|August 14th/ });
      const value = scope.locator('output');
      await expect(value).toHaveText('12');
      await expect(disabled).toBeDisabled();
      if (svelte) await expect(selected).toHaveAttribute('aria-pressed', 'true');
      else await expect(calendar.locator('[aria-selected=true]')).toHaveCount(1);
      await selected.focus();
      await page.keyboard.press('ArrowRight');
      if (svelte) {
        await expect(selected).toBeFocused();
        await day.click();
      } else {
        await expect(day).toBeFocused();
        await day.press('Space');
      }
      await expect(value).toHaveText('14');
      await expect(day).toBeFocused();
      const size = await day.boundingBox();
      assert.deepEqual([size.width, size.height], [32, 32]);
      const observeMotion = await scope.evaluateHandle(element => {
        const animations = new Map();
        const sample = () => {
          for (const animation of element.getAnimations({ subtree: true })) {
            if (animation.animationName) {
              animations.set(animation.animationName, animation.effect.getTiming().duration);
            }
          }
          frame = requestAnimationFrame(sample);
        };
        let frame = requestAnimationFrame(sample);
        return {
          stop() {
            cancelAnimationFrame(frame);
            return [...animations].sort();
          },
        };
      });
      await scope.getByRole('button', { name: /next month/i }).click();
      await expect(scope.getByText('September 2025', { exact: true })).toBeVisible();
      await expect.poll(() => scope.evaluate(element => element.getAnimations({ subtree: true })
        .filter(animation => animation.animationName).length)).toBe(0);
      const motion = await observeMotion.evaluate(handle => handle.stop());
      const duration = reducedMotion === 'reduce' ? 0.01 : 200;
      const expectedNames = svelte
        ? ['rdp-fade_in', 'rdp-slide_in_right']
        : ['rdp-fade_in', 'rdp-fade_out', 'rdp-slide_in_right', 'rdp-slide_out_left'];
      if (reducedMotion === 'no-preference') assert.deepEqual(motion.map(([name]) => name), expectedNames);
      assert.ok(motion.every(([name, measured]) => expectedNames.includes(name) && measured === duration));

      const range = page.locator('[data-case=date-range]');
      const rangeValue = range.locator('output');
      let rangeCell;
      let rangeMotion;
      if (svelte) {
        const trigger = range.getByRole('button', { name: 'month, day, year, - month, day, year,', exact: true });
        await expect(trigger.getByRole('spinbutton')).toHaveCount(6);
        await trigger.click();
        const grid = range.getByRole('grid').first();
        const start = grid.getByRole('button', { name: 'Tuesday, August 12, 2025', exact: true });
        const end = grid.getByRole('button', { name: 'Thursday, August 14, 2025', exact: true });
        await expect(range.getByRole('grid')).toHaveCount(2);
        await expect(grid.getByRole('button', { name: 'Friday, August 1, 2025', exact: true })).toBeVisible();
        const rect = await start.boundingBox();
        rangeCell = [rect.width, rect.height];
        await start.click();
        await end.hover();
        rangeMotion = await end.evaluate(node => ({
          duration: getComputedStyle(node).transitionDuration,
          running: node.getAnimations().map(animation => animation.transitionProperty).sort(),
        }));
        await end.click();
        await expect(rangeValue).toHaveText('12:14');
        const values = [['from', '2025-08-12'], ['to', '2025-08-14']];
        assert.deepEqual(await range.evaluate(form => Array.from(new FormData(form).entries())), values);
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await expect(trigger).toBeFocused();
        const selectedNames = await trigger.ariaSnapshot();
        assert.deepEqual(await trigger.getByRole('spinbutton').allTextContents(), ['08', '12', '2025', '08', '14', '2025']);

        for (const cancel of [true, false]) {
          const observation = await range.evaluateHandle((form, cancelReset) => {
            const read = () => ({
              values: Array.from(new FormData(form).entries()),
              focus: document.activeElement?.textContent.trim(),
              selection: form.querySelector('output').textContent,
            });
            return {
              done: new Promise(resolve => form.addEventListener('reset', event => {
                if (cancelReset) event.preventDefault();
                const immediate = read();
                requestAnimationFrame(() => resolve({
                  canceled: event.defaultPrevented,
                  trusted: event.isTrusted,
                  immediate,
                  next: read(),
                }));
              }, { once: true })),
            };
          }, cancel);
          await range.getByRole('button', { name: 'Reset date fields' }).click();
          const observed = await observation.evaluate(result => Promise.race([
            result.done,
            new Promise((_, reject) => setTimeout(() => reject(new Error('No reset event observed')), 3000)),
          ]));
          assert.equal(observed.trusted, true);
          assert.equal(observed.canceled, cancel);
          assert.deepEqual(observed.immediate, { values, focus: 'Reset date fields', selection: '12:14' });
          assert.deepEqual(observed.next, observed.immediate);
          assert.equal(await trigger.ariaSnapshot(), selectedNames);
        }

        const scripted = await range.evaluate(async form => {
          form.reset();
          const immediate = Array.from(new FormData(form).entries());
          await new Promise(requestAnimationFrame);
          return [immediate, Array.from(new FormData(form).entries())];
        });
        assert.deepEqual(scripted, [values, values]);
        const stock = page.locator('[data-case=stock-calendar]');
        const sdkSelected = stock.getByRole('gridcell', { name: /August 12/ });
        const sdkNext = stock.getByRole('gridcell', { name: /August 13/ });
        await sdkSelected.focus();
        await page.keyboard.press('ArrowRight');
        await expect(sdkNext).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(stock.getByRole('button', { name: 'After SDK calendar' })).toBeFocused();
      } else {
        const start = range.getByRole('button', { name: 'Tuesday, August 12, 2025', exact: true });
        const end = range.getByRole('button', { name: /^Thursday, August 14, 2025/ });
        const rect = await start.boundingBox();
        rangeCell = [rect.width, rect.height];
        await start.click();
        await end.hover();
        rangeMotion = await end.evaluate(node => ({
          duration: getComputedStyle(node).transitionDuration,
          running: node.getAnimations().map(animation => animation.transitionProperty).sort(),
        }));
        await end.click();
        await expect(rangeValue).toHaveText('12:14');
        await expect(range.getByRole('button', { name: /Tuesday, August 12, 2025.*start date/ })).toBeVisible();
        await expect(range.getByRole('button', { name: /Thursday, August 14, 2025.*end date/ })).toBeVisible();
        await range.getByRole('button', { name: 'Reset Dates', exact: true }).press('Enter');
        await expect(rangeValue).toHaveText(':');
      }
      assert.deepEqual(errors, []);
      assert.deepEqual(rangeCell, svelte ? [32, 32] : [28, 26]);
      assert.deepEqual(rangeMotion, svelte
        ? { duration: '0.15s', running: ['background-color'] }
        : { duration: '0s', running: [] });
      console.log(JSON.stringify({ implementation, reducedMotion, motion, rangeCell, rangeMotion }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
