import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { clickReset } from './reset-button.mjs';

const browser = await chromium.launch();
const references = new Map();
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
      const form = page.locator('[data-case=input-group]');
      const host = form.getByRole('textbox', { name: 'Hostname', exact: true });
      const actions = form.getByRole('group', { name: 'Actions', exact: true });
      await expect(actions).toHaveCount(svelte ? 1 : 0);
      const query = form.getByRole('textbox', { name: 'Query', exact: true });
      const refresh = form.getByRole('button', { name: 'Refresh query', exact: true });
      await expect(host).toHaveAccessibleDescription('Choose a subdomain');
      await expect(query).toBeDisabled();
      await expect(refresh).toBeEnabled();
      await expect(host).toHaveValue('www');
      await form.getByText('Hostname', { exact: true }).click();
      await expect(host).toBeFocused();
      await host.fill('portal');
      await page.keyboard.press('Tab');
      await expect(refresh).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(refresh).toBeFocused();
      await expect(form.locator('output')).toHaveText('portal:1');
      await refresh.click();
      await expect(form.locator('output')).toHaveText('portal:2');

      const suffix = form.getByText('.example.test', { exact: true });
      const suffixBox = await suffix.boundingBox();
      assert.ok(suffixBox);
      await page.mouse.click(suffixBox.x + suffixBox.width / 2, suffixBox.y + suffixBox.height / 2);
      await expect(host).toBeFocused();

      const layout = await form.locator('[data-slot=input-group], input, [data-slot=input-group-suffix]').evaluateAll(elements =>
        elements.map(element => {
          const { width, height } = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return { width, height, radius: style.borderRadius, size: style.fontSize };
        }));
      const motion = await form.locator('[data-slot=input-group]').evaluateAll(elements =>
        elements.flatMap(element => element.getAnimations()).length);
      assert.equal(motion, 0);
      console.log(JSON.stringify({ implementation, reducedMotion, layout }));
      if (!svelte) references.set(reducedMotion, layout);
      else {
        for (const [index, { width, ...style }] of layout.entries()) {
          const { width: referenceWidth, ...referenceStyle } = references.get(reducedMotion)[index];
          assert.ok(Math.abs(width - referenceWidth + (index === 4 ? 15 : 0)) <= 0.5);
          assert.deepEqual(style, index === 4 ? { ...referenceStyle, radius: '8px 0px 0px 8px' } : referenceStyle);
        }
      }

      const controls = [[host, null], [query, null]];
      const change = [['path', 'portal']];
      let value = 'portal:2';
      let data = change;
      if (svelte && process.env.KUMO_INPUT_GROUP_BASELINE === '1') {
        value = ':2';
        data = [['path', '']];
      }
      await clickReset(form, { cancel: true, controls, value, data, attribute: 'aria-invalid' });
      if (svelte) {
        value = ':2';
        data = [['path', '']];
      }
      await clickReset(form, { cancel: false, controls, value, data, attribute: 'aria-invalid' });
      await host.fill('scripted');
      const scripted = await form.evaluate(async element => {
        element.reset();
        const data = () => [...new FormData(element)];
        const immediate = data();
        await new Promise(resolve => setTimeout(resolve, 0));
        await new Promise(requestAnimationFrame);
        return [immediate, data(), element.querySelector('output').textContent];
      });
      const scriptedData = [['path', svelte ? '' : 'scripted']];
      assert.deepEqual(scripted, [scriptedData, scriptedData, svelte ? ':2' : 'scripted:2']);
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
