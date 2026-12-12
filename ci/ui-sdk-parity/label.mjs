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
      const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, reducedMotion });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const form = page.locator('[data-case=label] form');
      const account = form.getByRole('textbox', { name: 'Account name (optional)', exact: true });
      const team = form.getByRole('textbox', { name: 'Team name', exact: true });
      const labels = form.locator('label');
      await expect(labels).toHaveCount(2);
      await expect(labels.nth(0)).toHaveAttribute('for', 'parity-account');
      await expect(labels.nth(1)).toHaveAttribute('for', 'parity-team');
      await expect(labels.locator('label')).toHaveCount(0);
      const styles = await labels.evaluateAll(items => items.map(item => {
        const s = getComputedStyle(item);
        const bounds = item.getBoundingClientRect();
        return { width: bounds.width, height: bounds.height, display: s.display,
          font: [s.fontSize, s.fontWeight], gap: s.gap,
          motion: [s.transitionDuration, s.animationName] };
      }));
      if (implementation === 'upstream') reference.set(reducedMotion, styles);
      else for (const [i, actual] of styles.entries()) {
        const { width, ...expected } = reference.get(reducedMotion)[i];
        const { width: ownWidth, ...remainder } = actual;
        assert.ok(Math.abs(ownWidth - width) < 4);
        assert.deepEqual(remainder, expected);
      }
      await labels.nth(0).getByText('(optional)', { exact: true }).click();
      await expect(account).toBeFocused();
      await page.keyboard.type('Region');
      await page.keyboard.press('Tab');
      await expect(team).toBeFocused();
      await page.keyboard.type('Platform');
      assert.deepEqual(await form.evaluate(el => [...new FormData(el)]),
        [['account', 'Region'], ['team', 'Platform']]);
      await labels.nth(0).click();
      await expect(account).toBeFocused();
      await labels.nth(1).click();
      await expect(team).toBeFocused();
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
  console.log('Label: exact names and DOM associations, optional and content modes, native pointer focus, tab order, and form submission.');
} finally {
  await browser.close();
}
