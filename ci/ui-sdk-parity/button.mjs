import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const implementations = [
  ['upstream', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
  ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
];
const browser = await chromium.launch();
const geometry = new Map();
try {
  for (const [name, url] of implementations) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, reducedMotion });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      if (name === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const form = page.locator('[data-case=button] form');
      const group = form.getByRole('group', { name: 'Record actions', exact: true });
      const run = group.getByRole('button', { name: 'Run action', exact: true });
      const stop = group.getByRole('button', { name: 'Unavailable action', exact: true });
      const submit = group.getByRole('button', { name: 'Submit record', exact: true });
      const busy = form.getByRole('button', { name: 'Saving record', exact: true });
      const link = form.getByRole('link', { name: 'Record details', exact: true });
      const disabledLink = form.getByRole('button', { name: 'Unavailable details', exact: true });
      const activity = form.locator('output');
      await expect(group).toBeVisible();
      await expect(stop).toBeDisabled();
      await expect(busy).toBeDisabled();
      await expect(disabledLink).toBeDisabled();
      assert.equal(await disabledLink.getAttribute('href'), null);
      await expect(busy.getByRole('status')).toBeVisible();
      assert.equal(await busy.getAttribute('aria-busy'), name === 'svelte' ? 'true' : null);
      const visual = await group.evaluate(el => {
        const children = [...el.querySelectorAll('button')].map(button => {
          const s = getComputedStyle(button);
          const { width, height, x } = button.getBoundingClientRect();
          return { width, height, x: x - el.getBoundingClientRect().x,
            outer: [s.borderStartStartRadius, s.borderStartEndRadius], color: s.color,
            padding: s.padding, background: s.backgroundColor, duration: s.transitionDuration };
        });
        return { display: getComputedStyle(el).display, children };
      });
      if (name === 'upstream') geometry.set(reducedMotion, visual);
      else {
        const expected = geometry.get(reducedMotion);
        assert.equal(visual.display, expected.display);
        for (const [i, style] of visual.children.entries()) {
          const reference = expected.children[i];
          assert.ok(Math.abs(style.width - reference.width) < 5, JSON.stringify({ style, reference }));
          assert.deepEqual([style.height, style.outer, style.padding], [reference.height, reference.outer, reference.padding]);
        }
        assert.equal(visual.children[1].outer[0], '0px');
      }

      const outline = form.getByRole('button', { name: 'Outline action', exact: true });
      const help = form.getByRole('button', { name: 'Help action', exact: true });
      await outline.evaluate(el => {
        el.addEventListener('transitionrun', event => {
          if (event.propertyName === 'color') el.dataset.colorTransition = 'running';
        });
      });
      await outline.hover();
      await expect(outline).toHaveAttribute('data-color-transition', 'running');
      const duration = await outline.evaluate(el => getComputedStyle(el).transitionDuration);
      assert.equal(duration, name === 'svelte' ? '0.15s' : '0.1s');
      await help.hover();
      const hint = page.locator('.kumo-tooltip-popup').filter({ hasText: 'Details help' });
      await expect(hint).toBeVisible();
      if (name === 'svelte') await expect(help).toHaveAccessibleDescription('Details help');
      await page.mouse.move(0, 0);
      await expect(hint).toBeHidden();

      await run.click();
      await expect(activity).toHaveText('1;0;');
      await expect(run).toBeFocused();
      await page.keyboard.press('Space');
      await expect(activity).toHaveText('2;0;');
      await page.keyboard.press('Enter');
      await expect(activity).toHaveText('3;0;');
      await page.keyboard.press('Tab');
      await expect(submit).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(activity).toHaveText('3;1;intent:save');
      await expect(submit).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(link).toBeFocused();
      await page.keyboard.press('Space');
      assert.equal(new URL(page.url()).hash, '');
      await expect(link).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#record-destination$/);
      await expect(activity).toHaveText('3;1;intent:save');
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
  console.log('Button and ButtonGroup: exact names, disabled and loading states, focus order, button and link activation, native submission and joined geometry.');
} finally {
  await browser.close();
}
