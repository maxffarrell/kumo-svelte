// Paired baseline plus explicit assertions for the existing Svelte contracts.
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const implementations = [
  ['upstream', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
  ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
];
const browser = await chromium.launch();
try {
  for (const [implementation, url] of implementations) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ viewport: { width: 760, height: 780 }, reducedMotion });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      for (const id of ['vertical', 'segmented', 'rtl']) {
        const form = page.locator(`[data-radio="${id}"]`);
        const group = form.getByRole('radiogroup', { name: 'Page size', exact: true });
        const first = group.getByRole('radio', { name: 'Ten', exact: true });
        const disabled = group.getByRole('radio', { name: 'Twenty', exact: true });
        const later = {
          50: group.getByRole('radio', { name: 'Fifty', exact: true }),
          90: group.getByRole('radio', { name: 'Ninety', exact: true }),
        };
        await expect(group).toBeVisible();
        await expect(disabled).toBeDisabled();
        await expect(disabled).toHaveAttribute('aria-checked', 'false');
        const check = async (selected, value) => {
          await expect(selected).toHaveAttribute('aria-checked', 'true');
          await expect(selected).toHaveAttribute('tabindex', '0');
          await expect(group.getByRole('radio', { checked: true })).toHaveCount(1);
          await expect(form.locator('output')).toHaveText(`number:${value}`);
          const wireValue = implementation === 'upstream' ? String(value) : `kumo-radio:number:${value}`;
          assert.deepEqual(await form.evaluate(el => [...new FormData(el)]), [['size', wireValue]]);
        };
        await check(first, 10);
        if (process.env.KUMO_PARITY_SCREENSHOTS) await form.screenshot({
          path: `${process.env.KUMO_PARITY_SCREENSHOTS}/radio-${implementation}-${id}-${reducedMotion}.png`,
          animations: 'disabled',
        });
        await form.evaluate(el => {
          el.dataset.transitions = '0';
          el.addEventListener('transitionrun', () => {
            el.dataset.transitions = String(Number(el.dataset.transitions) + 1);
          });
        });
        // React Kumo's plain dir=rtl ancestor does not reverse horizontal
        // arrows; Svelte does. Preserve Svelte's intentional direction behavior.
        const reverse = implementation === 'svelte' && id === 'rtl';
        for (const [key, selection] of [
          ['ArrowRight', reverse ? 90 : 50],
          ['ArrowDown', 50],
          ['ArrowLeft', reverse ? 50 : 90],
          ['ArrowUp', 90],
        ]) {
          await form.getByText('Ten', { exact: true }).click();
          await check(first, 10);
          await first.press(key);
          await check(later[selection], selection);
          await expect(later[selection]).toBeFocused();
        }
        await first.press('Space');
        await check(first, 10);
        await expect(first).toBeFocused();
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await expect(form).toHaveAttribute('data-transitions', '0');
        await form.getByText('Fifty', { exact: true }).click();
        await check(later[50], 50);
        await form.evaluate(el => el.reset());
        await expect(later[50]).toHaveAttribute('aria-checked', 'true');
        await expect(form.locator('output')).toHaveText('number:50');
        // With controlled state, React keeps the selection but resets the
        // submitted native input; the existing Svelte wrapper preserves both.
        assert.deepEqual(await form.evaluate(el => [...new FormData(el)]),
          [['size', implementation === 'upstream' ? '10' : 'kumo-radio:number:50']]);
        assert.deepEqual(await group.getByRole('radio').evaluateAll(items =>
          items.map(el => getComputedStyle(el).animationName)), ['none', 'none', 'none', 'none']);
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
  console.log('Radio baseline: names, checked and disabled states, pointer/keyboard, directions, numeric bindings, FormData, reduced motion.');
} finally {
  await browser.close();
}
