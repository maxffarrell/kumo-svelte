// Run with the Svelte and pinned React fixtures up; see README.md beside this file.
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const ports = [
  ['upstream', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
  ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk']
];
const browser = await chromium.launch();
const config = { viewport: { width: 760, height: 450 }, deviceScaleFactor: 1 };
const snapshots = {};
const states = (locator) => locator.evaluate((el) => ({
  role: el.getAttribute('role'),
  checked: el.getAttribute('aria-checked'),
  pressed: el.getAttribute('aria-pressed'),
  busy: el.getAttribute('aria-busy'),
  disabled: el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true'
}));
const tabStates = (scope) => scope.getByRole('tab').evaluateAll((tabs) => tabs.map((x) => [
  x.textContent.trim(), x.getAttribute('aria-selected'), x.tabIndex,
  x.matches(':disabled') || x.getAttribute('aria-disabled') === 'true'
]));
const motion = (el) => {
  const style = getComputedStyle(el);
  return [style.transitionProperty, style.transitionDuration, style.transitionTimingFunction];
};

try {
  for (const [implementation, url] of ports) {
    const result = snapshots[implementation] = {};
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ ...config, reducedMotion });
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      await page.goto(url);
      if (implementation === "svelte") await expect(page.locator("main[data-ready=true]")).toBeVisible();
      const toggles = page.locator('[data-case="switch"]');
      const control = toggles.getByRole('switch', { name: 'Notifications' });
      await expect(control).toBeVisible();
      const thumb = control.locator(':scope > :first-child');
      const variant = toggles.getByRole('button', { name: 'Toggle flavor' });
      const manual = page.locator('[data-case="manual"]');
      const automatic = page.locator('[data-case="automatic"]');
      const indicator = manual.locator('.parity-indicator');
      const first = (scope) => scope.getByRole('tab', { name: 'Overview' });
      const last = (scope) => scope.getByRole('tab', { name: 'Longer settings' });

      if (reducedMotion === 'reduce') {
        result.reduced = [await control.evaluate(motion), await thumb.evaluate(motion), await indicator.evaluate(motion)];
        assert.deepEqual(pageErrors, []);
        await page.close();
        continue;
      }

      result.switchInitial = await Promise.all([
        control, toggles.getByRole('switch', { name: 'Unavailable' }),
        toggles.getByRole('switch', { name: 'Saving' }),
        variant, toggles.getByRole('group', { name: 'Channels' }).getByRole('switch', { name: 'Email' })
      ].map(states));
      result.switchMotion = await Promise.all([control.evaluate(motion), thumb.evaluate(motion)]);
      result.switchSize = await control.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return [rect.width, rect.height, getComputedStyle(el).backgroundColor];
      });

      await control.evaluate((el) => {
        el.addEventListener('transitionrun', (e) => {
          if (e.propertyName === 'left') el.dataset.thumbMoved = 'true';
        });
      });
      await control.press('Space');
      await expect(control).toHaveAttribute('aria-checked', 'true');
      await expect(control).toHaveAttribute('data-thumb-moved', 'true');
      await control.click();
      await expect(control).toHaveAttribute('aria-checked', 'false');
      await variant.press('Enter');
      await expect(variant).toHaveAttribute('aria-pressed', 'true');
      result.alternate = await states(variant);

      await expect(manual.getByRole('tablist')).toBeVisible();
      await expect(indicator).toBeVisible();
      result.tabsInitial = await tabStates(manual);
      result.tabsMotion = await indicator.evaluate(motion);
      const left = await indicator.evaluate((el) => el.getBoundingClientRect().left);
      await first(manual).press('ArrowRight');      await page.keyboard.press('ArrowRight');
      await expect(last(manual)).toBeFocused();
      result.tabsManualFocused = await tabStates(manual);
      await last(manual).press('Enter');
      await expect(last(manual)).toHaveAttribute('aria-selected', 'true');
      await expect.poll(() => indicator.evaluate((el) => el.getBoundingClientRect().left)).toBeGreaterThan(left + 10);
      result.tabsManualSelected = await tabStates(manual);
      await first(automatic).press("ArrowRight");
      await expect(automatic.getByRole("tab", { name: "Activity" })).toBeFocused();
      await expect(automatic.getByRole("tab", { name: "Activity" })).toHaveAttribute('aria-selected', 'true');
      result.tabsAutomaticSelected = await tabStates(automatic);

      if (process.env.KUMO_PARITY_SCREENSHOTS) {
        await page.mouse.move(750, 440);
        await page.locator('main').screenshot({ path: `${process.env.KUMO_PARITY_SCREENSHOTS}/${implementation}.png`, animations: 'disabled' });
      }
      if (implementation === "svelte") {
        const scope = page.locator('[data-case="svelte-extensions"]');
        await expect(scope.getByRole("tab", { name: "Unavailable" })).toBeDisabled();
        await first(scope).press("ArrowLeft");
        // UI SDK allows keyboard discovery of disabled tabs without selecting them.
        await expect(scope.getByRole("tab", { name: "Unavailable" })).toBeFocused();
        await expect(first(scope)).toHaveAttribute("aria-selected", "true");
        await page.keyboard.press("ArrowLeft");
        await expect(last(scope)).toBeFocused();
        await expect(last(scope)).toHaveAttribute("aria-selected", "true");
        const panel = scope.getByRole("tabpanel", { name: "Longer settings" });
        await expect(panel).toContainText("Settings panel");
        await expect(last(scope)).toHaveAttribute("aria-controls", await panel.getAttribute("id"));
        await expect(panel).toHaveAttribute("aria-labelledby", await last(scope).getAttribute("id"));
      }
      assert.deepEqual(pageErrors, []);
      await page.close();
    }
  }
} finally {
  await browser.close();
  console.log(JSON.stringify(snapshots, null, 2));
}

assert.deepEqual(snapshots.svelte, snapshots.upstream);
console.log('Switch and Tabs browser contracts match upstream Kumo.');
