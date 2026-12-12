import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { clickReset } from './reset-button.mjs';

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
      const form = page.locator('[data-case=text-controls]');
      const title = form.getByRole('textbox', { name: 'Title', exact: true });
      const details = form.getByRole('textbox', { name: 'Details', exact: true });
      const referenceInput = form.getByRole('textbox', { name: 'Reference (optional)', exact: true });
      const unavailable = form.getByRole('textbox', { name: 'Unavailable input', exact: true });
      await expect(title).toHaveAccessibleDescription('Public label');
      await expect(details).toHaveAccessibleDescription('Visible description');
      await expect(referenceInput).toHaveAccessibleDescription(svelte ? '' : 'External reference');
      await expect(form.getByText('External reference', { exact: true })).toBeVisible();
      await expect(unavailable).toBeDisabled();
      await expect(title).toHaveValue('Initial title');
      await expect(details).toHaveValue('Initial details');
      await expect(referenceInput).toHaveValue('REG-1');
      await form.locator('label[for=text-title]').click();
      await expect(title).toBeFocused();
      await title.fill('New title');
      await page.keyboard.press('Tab');
      await expect(details).toBeFocused();
      await details.fill('New details');
      await page.keyboard.press('Tab');
      await expect(referenceInput).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(form.getByRole('button', { name: 'Reset controls', exact: true })).toBeFocused();
      if (svelte) await expect(page.locator('[data-text-events]')).toHaveText('2:2');

      const layout = await form.locator('input,textarea').evaluateAll(elements => elements.map(element => {
        const { width, height } = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return { width, height, borderRadius: style.borderRadius, fontSize: style.fontSize, background: style.backgroundColor };
      }));
      if (!svelte) reference.set(reducedMotion, layout);
      else {
        const expected = reference.get(reducedMotion).map((styles, index) =>
          ({ ...styles, width: index === 3 ? 320 : styles.width, height: index === 1 ? 96 : styles.height }));
        assert.deepEqual(layout, expected);
      }
      const moving = await form.locator('input,textarea').evaluateAll(elements =>
        elements.flatMap(element => element.getAnimations()).filter(animation => animation.playState === 'running').length);
      assert.equal(moving, 0);

      const controls = [[title, null], [details, null], [referenceInput, null]];
      const changedData = [['title', 'New title'], ['details', 'New details'], ['reference', 'REG-1']];
      const resetData = svelte ? [['title', ''], ['details', 'Saved details'], ['reference', 'REG-1']] : changedData;
      const resetValue = svelte ? '|Saved details' : 'New title|New details';
      await clickReset(form, { cancel: true, controls, value: 'New title|New details', data: changedData, attribute: 'aria-invalid' });
      await expect(title).toHaveValue('New title');
      await expect(details).toHaveValue('New details');
      await clickReset(form, { cancel: false, controls, value: resetValue, data: resetData, attribute: 'aria-invalid' });
      await expect(title).toHaveValue(resetData[0][1]);
      await expect(details).toHaveValue(resetData[1][1]);
      if (svelte) await expect(page.locator('[data-text-events]')).toHaveText('2:2');

      await title.fill('Script title');
      await details.fill('Script details');
      const script = await form.evaluate(async element => {
        element.reset();
        const data = () => [...new FormData(element)];
        const immediate = data();
        await new Promise(resolve => setTimeout(resolve, 0));
        await new Promise(requestAnimationFrame);
        return { immediate, afterward: data(), output: element.querySelector('output').textContent };
      });
      const expectedData = svelte ? resetData : [['title', 'Script title'], ['details', 'Script details'], ['reference', 'REG-1']];
      assert.deepEqual(script, { immediate: expectedData, afterward: expectedData, output: svelte ? resetValue : 'Script title|Script details' });

      if (svelte) {
        const count = page.getByRole('spinbutton', { name: 'Report count', exact: true });
        await count.press('ArrowUp');
        await expect(page.locator('[data-count]')).toHaveText('string:4');
      }
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ implementation, reducedMotion, layout, script }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
