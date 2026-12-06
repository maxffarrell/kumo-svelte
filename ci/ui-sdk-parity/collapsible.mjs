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
      const scope = page.locator('[data-case=collapsible]');
      const trigger = scope.getByRole('button', { name: 'Details', exact: true });
      const panel = scope.locator('[id][hidden="until-found"]').filter({ hasText: 'More information' });
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      const id = await panel.getAttribute('id');
      if (implementation === 'svelte') await expect(trigger).toHaveAttribute('aria-controls', id);
      else assert.equal(await trigger.getAttribute('aria-controls'), null);
      const content = page.locator(`[id="${id}"]`);
      await content.evaluate(el => {
        for (const type of ['transitionrun', 'transitionend']) {
          el.addEventListener(type, event => {
            if (event.target !== el || event.propertyName !== 'height') return;
            el.dataset[type] = getComputedStyle(el).height;
          });
        }
      });

      const disabled = scope.getByRole('button', { name: 'Unavailable details', exact: true });
      await expect(disabled).toBeDisabled();
      await disabled.press('Enter');
      await expect(disabled).toHaveAttribute('aria-expanded', 'false');
      await expect(content).not.toHaveAttribute('data-transitionrun', /./);

      await trigger.press('Enter');
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(trigger).toHaveAttribute('aria-controls', id);
      await expect(trigger).toBeFocused();
      await expect(content).toHaveAttribute('data-transitionrun', '0px');
      await expect(content).toHaveAttribute('data-transitionend', '48px');
      await expect(content.getByRole('link', { name: 'More information', exact: true })).toBeVisible();
      const visual = await content.evaluate(el => {
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        const caret = el.previousElementSibling.querySelector('svg');
        const body = el.firstElementChild;
        return [box.width, box.height, style.transitionProperty, style.transitionDuration,
          style.transitionTimingFunction, style.opacity, caret.getBoundingClientRect().width,
          getComputedStyle(body).borderLeftWidth];
      });
      if (implementation === 'upstream') reference.set(reducedMotion, visual);
      else assert.deepEqual(visual, reference.get(reducedMotion));

      await trigger.press('Space');
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect(content).toHaveAttribute('data-transitionrun', '48px');
      await expect(content).toHaveAttribute('data-transitionend', '0px');
      await expect(content).toHaveAttribute('hidden', 'until-found');
      await expect(trigger).toBeFocused();

      // Invoke the event used by Chromium's find-in-page reveal path. The DOM
      // event is tested here without driving Chromium's Find UI.
      await content.evaluate(el => { delete el.dataset.transitionend; });
      await content.dispatchEvent('beforematch');
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(content).not.toHaveAttribute('hidden', 'until-found');
      await expect(content).toHaveCSS('height', '48px');
      if (implementation === 'svelte') await expect(content).not.toHaveAttribute('data-transitionend', /./);
      await trigger.click();
      await expect(content).toHaveAttribute('hidden', 'until-found');
      if (implementation === 'svelte') {
        const output = scope.locator('output');
        await expect(output).toHaveText('false:4:false');
        const external = scope.getByRole('button', { name: 'Set disclosure', exact: true });
        await external.click();
        await expect(output).toHaveText('true:4:true');
        await expect(content).toHaveAttribute('data-transitionend', '48px');
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await content.getByRole('link', { name: 'More information', exact: true }).focus();
        await external.dispatchEvent('click');
        await expect(output).toHaveText('false:4:false');
        await expect(trigger).toBeFocused();
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
  console.log('Collapsible: geometry, names, live controls, focus, pointer/keyboard, find reveal, bound state, and running transitions under both motion preferences.');
} finally {
  await browser.close();
}
