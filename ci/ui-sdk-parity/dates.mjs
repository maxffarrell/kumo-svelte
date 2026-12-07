import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { clickReset } from './reset-button.mjs';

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
      if (svelte) {
        await expect(scope.locator('[data-slot=calendar]')).toBeVisible();
        await expect(calendar.locator('tbody tr')).toHaveCount(6);
        await expect(calendar.getByRole('button', {
          name: 'Tuesday, August 12, 2025', exact: true, pressed: true,
        })).toHaveCount(1);
        await expect(disabled).toHaveAccessibleName('Wednesday, August 13, 2025');
      } else {
        await expect(calendar.locator('[aria-selected=true]')).toHaveCount(1);
      }
      await selected.focus();
      await page.keyboard.press('ArrowRight');
      if (svelte) {
        await expect(selected).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(day).toBeFocused();
        await day.press('Space');
      } else {
        await expect(day).toBeFocused();
        await day.press('Space');
      }
      await expect(value).toHaveText('14');
      await expect(day).toBeFocused();
      if (svelte) {
        await expect(day).toHaveAttribute('aria-pressed', 'true');
        await expect(selected).toHaveAttribute('aria-pressed', 'false');
        await expect(value).toHaveAttribute('data-changes', '1');
        await day.click();
        await expect(value).toHaveAttribute('data-changes', '2');
        await expect(value).toHaveText('14');
      }
      const size = await day.boundingBox();
      assert.deepEqual([size.width, size.height], [32, 32]);
      const observeMotion = await scope.evaluateHandle(element => {
        const animations = new Map();
        const onStart = event => {
          const styles = getComputedStyle(event.target);
          const names = styles.animationName.split(', ');
          const duration = styles.animationDuration.split(', ')[names.indexOf(event.animationName)];
          if (duration) animations.set(event.animationName, Number.parseFloat(duration) * 1000);
        };
        element.addEventListener('animationstart', onStart);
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
            element.removeEventListener('animationstart', onStart);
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
      assert.deepEqual(motion.map(([name]) => name), expectedNames);
      assert.ok(motion.every(([, measured]) => Math.abs(measured - duration) < 0.000001));
      if (svelte) {
        await expect(value).toHaveAttribute('data-month', '8');
        await expect(scope.getByRole('button', { name: 'Next month', exact: true })).toBeDisabled();
        await scope.getByRole('button', { name: 'Restore August selection' }).click();
        await expect(scope.getByText('August 2025', { exact: true })).toBeVisible();
        await expect(value).toHaveAttribute('data-month', '7');
        await expect(value).toHaveText('12');
        await expect(selected).toHaveAttribute('aria-pressed', 'true');
      }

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
        await expect(range.locator('[data-slot=calendar]')).toBeVisible();
        await expect(range.getByRole('grid')).toHaveCount(2);
        await expect(grid.locator('tbody tr')).toHaveCount(6);
        const nextMonth = range.getByRole('button', { name: 'Next', exact: true });
        await nextMonth.click();
        await expect(range.getByRole('grid').first().getByRole('button', {
          name: 'Monday, September 1, 2025', exact: true,
        })).toBeVisible();
        await range.getByRole('button', { name: 'Previous', exact: true }).click();
        await start.focus();
        await start.press('ArrowRight');
        await expect(grid.getByRole('button', { name: 'Wednesday, August 13, 2025', exact: true })).toBeFocused();
        await page.keyboard.press('ArrowLeft');
        await expect(start).toBeFocused();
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

        const segments = trigger.getByRole('spinbutton');
        const startDay = trigger.getByRole('spinbutton', { name: 'day,', exact: true }).first();
        const startYear = trigger.getByRole('spinbutton', { name: 'year,', exact: true }).first();
        await startDay.focus();
        await startDay.press('ArrowDown');
        await expect(startDay).toHaveAttribute('aria-valuenow', '11');
        await expect(rangeValue).toHaveText('11:14');
        assert.deepEqual(await range.evaluate(form => [...new FormData(form)]),
          [['from', '2025-08-11'], ['to', '2025-08-14']]);
        await startDay.press('ArrowRight');
        await expect(startYear).toBeFocused();
        await startYear.press('ArrowLeft');
        await expect(startDay).toBeFocused();
        await startDay.press('ArrowUp');
        await expect(rangeValue).toHaveText('12:14');
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
        assert.equal(await trigger.ariaSnapshot(), selectedNames);

        for (const cancel of [false, true]) {
          await clickReset(range, {
            cancel,
            buttonName: 'Reset date fields',
            attribute: 'aria-valuenow',
            controls: ['8', '12', '2025', '8', '14', '2025'].map((value, index) => [segments.nth(index), value]),
            value: '12:14',
            data: values,
          });
          assert.equal(await trigger.ariaSnapshot(), selectedNames);
        }

        const scripted = await range.evaluate(async form => {
          form.reset();
          const immediate = Array.from(new FormData(form).entries());
          await new Promise(requestAnimationFrame);
          return [immediate, Array.from(new FormData(form).entries())];
        });
        assert.deepEqual(scripted, [values, values]);

        const customWeek = page.locator('[data-case=date-range-custom-week]');
        const customTrigger = customWeek.locator('[data-segment=trigger]');
        await customTrigger.press('Enter');
        await expect(customWeek.locator('[data-slot=calendar]')).toBeVisible();
        const customGrid = customWeek.getByRole('grid');
        await expect(customGrid.locator('tbody tr')).toHaveCount(5);
        await expect(customGrid.getByRole('columnheader').first()).toHaveText('Mon');
        await expect(customGrid.getByRole('button', { name: 'Thursday, 1 January 2026', exact: true })).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(customTrigger).toHaveAttribute('aria-expanded', 'false');

        const timeRange = page.locator('[data-case=date-range-with-time]');
        const timeTrigger = timeRange.locator('[data-segment=trigger]');
        await expect(timeTrigger.getByRole('spinbutton', { name: /^hour,/ })).toHaveCount(2);
        await timeTrigger.press('Enter');
        await expect(timeRange.locator('[data-slot=calendar]')).toBeVisible();
        const timeGrid = timeRange.getByRole('grid');
        await timeGrid.getByRole('button', { name: 'Tuesday, August 12, 2025', exact: true }).click();
        await timeGrid.getByRole('button', { name: 'Thursday, August 14, 2025', exact: true }).click();
        await expect(timeTrigger).toHaveAttribute('aria-expanded', 'false');
        await expect(timeTrigger).toBeFocused();
        const hours = timeTrigger.getByRole('spinbutton', { name: 'hour,', exact: true });
        const minutes = timeTrigger.getByRole('spinbutton', { name: 'minute,', exact: true });
        assert.deepEqual(await hours.allTextContents(), ['09', '09']);
        assert.deepEqual(await minutes.allTextContents(), ['30', '30']);
        assert.deepEqual(await timeRange.evaluate(form => [...new FormData(form)]), [
          ['from', '2025-08-12T09:30:00'], ['to', '2025-08-14T09:30:00'],
        ]);

        const zoned = page.locator('[data-case=date-range-zoned]');
        const zonedTrigger = zoned.locator('[data-segment=trigger]');
        await zonedTrigger.press('Enter');
        await expect(zoned.locator('[data-slot=calendar]')).toBeVisible();
        const zonedGrid = zoned.getByRole('grid');
        await expect(zonedGrid).toBeVisible();
        await zonedGrid.getByRole('button', { name: 'Saturday, November 1, 2025', exact: true }).click();
        await zonedGrid.getByRole('button', { name: 'Monday, November 3, 2025', exact: true }).click();
        await expect(zonedTrigger).toHaveAttribute('aria-expanded', 'false');
        assert.deepEqual(await zoned.evaluate(form => [...new FormData(form)]), [
          ['from', '2025-11-01T09:30:00-04:00[America/New_York]'],
          ['to', '2025-11-03T09:30:00-05:00[America/New_York]'],
        ]);

        const multi = page.locator('[data-case=date-picker-multiple]');
        await expect(multi.locator('[data-slot=calendar]')).toBeVisible();
        const tables = multi.getByRole('table');
        await expect(tables).toHaveCount(2);
        await expect(tables.nth(0).locator('tbody tr')).toHaveCount(5);
        await expect(tables.nth(1).locator('tbody tr')).toHaveCount(5);
        await expect(multi.getByRole('button', { name: 'Saturday, February 28, 2026', exact: true })).toHaveCount(0);
        const march = tables.nth(1).getByRole('button', { name: 'Sunday, March 1, 2026', exact: true });
        const february = tables.nth(0).getByRole('button', { name: 'Thursday, February 12, 2026', exact: true });
        await march.click();
        await march.click();
        await expect(march).toHaveAttribute('aria-pressed', 'true');
        await february.click();
        const multiBox = await march.boundingBox();
        assert.deepEqual([multiBox.width, multiBox.height], [32, 32]);
        await expect(march).toHaveCSS('border-radius', '6px');
        await expect(multi.locator('output')).toHaveText('1:12');
        await multi.getByRole('button', { name: 'Friday, February 13, 2026', exact: true }).click();
        await expect(multi.locator('output')).toHaveText('1:12');
        await march.click();
        await expect(multi.locator('output')).toHaveText('12');
        await expect(february).toHaveAttribute('aria-pressed', 'true');
        await march.press('Space');
        await expect(multi.locator('output')).toHaveText('12:1');
        await expect(march).toHaveAttribute('aria-pressed', 'true');
        await expect(march).toBeFocused();

        const limited = page.locator('[data-case=date-picker-limited-range]');
        await expect(limited.locator('[data-slot=calendar]')).toBeVisible();
        const choose = day => limited.getByRole('button', { name: new RegExp('August ' + day + ',') });
        const limitedValue = limited.locator('output');
        await choose(12).click();
        await choose(14).click();
        await expect(limitedValue).toHaveText('12:');
        await choose(9).click();
        await choose(10).click();
        await expect(limitedValue).toHaveText('9:');
        await choose(18).click();
        await expect(limitedValue).toHaveText('9:');
        await choose(11).click();
        await expect(limitedValue).toHaveText('9:11');
        await expect(choose(9)).toHaveAttribute('aria-pressed', 'true');
        await expect(choose(10)).toHaveAttribute('aria-pressed', 'false');
        await expect(choose(11)).toHaveAttribute('aria-pressed', 'true');
        await expect(limited.locator('td[data-range-middle]')).toHaveCount(1);
        await choose(11).press('Space');
        await expect(limitedValue).toHaveText('11:');
        await expect(choose(9)).toHaveAttribute('aria-pressed', 'false');
        await expect(choose(11)).toBeFocused();

        const stockRange = page.locator('[data-case=stock-range-picker]');
        await expect(stockRange.getByRole('textbox', { name: 'Stock start date', exact: true })).toBeVisible();
        await expect(stockRange.getByRole('textbox', { name: 'Stock end date', exact: true })).toBeVisible();
        await expect(stockRange.getByRole('spinbutton')).toHaveCount(0);
        const stockSegments = page.locator('[data-case=stock-range-segments]');
        await expect(stockSegments.getByRole('spinbutton')).toHaveCount(6);
        const sdkDay = stockSegments.getByRole('spinbutton', { name: 'day', exact: true }).first();
        await expect(sdkDay).toHaveJSProperty('tagName', 'INPUT');
        await sdkDay.focus();
        await sdkDay.press('ArrowDown');
        await expect(stockSegments.locator('output')).toHaveText('2025-08-11:2025-08-14');
        const sdkSegments = stockSegments.getByRole('spinbutton');
        for (const cancel of [false, true]) {
          await clickReset(stockSegments, {
            cancel,
            buttonName: 'Reset stock dates',
            attribute: 'aria-valuenow',
            controls: ['8', '11', '2025', '8', '14', '2025'].map((value, index) => [sdkSegments.nth(index), value]),
            value: '2025-08-11:2025-08-14',
            data: [['from', '2025-08-11'], ['to', '2025-08-14']],
          });
        }

        const stock = page.locator('[data-case=stock-calendar]');
        const sdkSelected = stock.getByRole('gridcell', { name: /August 12/ });
        const sdkNext = stock.getByRole('gridcell', { name: /August 13/ });
        await sdkSelected.focus();
        await page.keyboard.press('ArrowRight');
        await expect(sdkNext).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(stock.getByRole('button', { name: 'After SDK calendar' })).toBeFocused();
      } else {
        const multi = page.locator('[data-case=date-picker-multiple]');
        const february = multi.getByRole('grid', { name: 'February 2026', exact: true });
        const march = multi.getByRole('grid', { name: 'March 2026', exact: true });
        await expect(february.locator('tbody tr')).toHaveCount(4);
        await expect(march.locator('tbody tr')).toHaveCount(5);
        await expect(february.getByRole('button', { name: /February 28th/ })).toHaveCount(0);
        const marchFirst = march.getByRole('button', { name: /March 1st/ });
        const multiBox = await marchFirst.boundingBox();
        assert.deepEqual([multiBox.width, multiBox.height], [32, 32]);
        await expect(marchFirst).toHaveCSS('border-radius', '6px');
        await marchFirst.click();
        await marchFirst.click();
        await expect(multi.locator('output')).toHaveText('1');
        await february.getByRole('button', { name: /February 12th/ }).click();
        await expect(multi.locator('output')).toHaveText('1:12');
        await february.getByRole('button', { name: /February 13th/ }).click();
        await expect(multi.locator('output')).toHaveText('13');

        const limited = page.locator('[data-case=date-picker-limited-range]');
        await limited.getByRole('button', { name: /August 12th/ }).click();
        await limited.getByRole('button', { name: /August 14th/ }).click();
        await expect(limited.locator('output')).toHaveText('14:');
        await limited.getByRole('button', { name: /August 16th/ }).click();
        await expect(limited.locator('output')).toHaveText('14:16');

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
  // Local midnight is the previous UTC day in this timezone.
  const local = await browser.newPage({ timezoneId: 'Pacific/Auckland' });
  const localErrors = [];
  local.on('pageerror', error => localErrors.push(error.message));
  await local.clock.setFixedTime(new Date('2025-08-10T12:00:00Z'));
  await local.goto(process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk');
  await expect(local.locator('main[data-ready=true]')).toBeVisible({ timeout: 15000 });
  const localScope = local.locator('[data-case=date-picker]');
  await expect(localScope.getByRole('button', {
    name: 'Tuesday, August 12, 2025', exact: true, pressed: true,
  })).toBeVisible();
  await localScope.getByRole('button', { name: 'Thursday, August 14, 2025', exact: true }).click();
  await expect(localScope.locator('output')).toHaveText('14');
  await expect(localScope.locator('output')).toHaveAttribute('data-hours', '0');
  await localScope.getByRole('button', { name: 'Next month', exact: true }).click();
  await expect(localScope.getByText('September 2025', { exact: true })).toBeVisible();
  await expect(localScope.locator('output')).toHaveAttribute('data-month', '8');
  assert.deepEqual(localErrors, []);
  await local.close();
} finally {
  await browser.close();
}
