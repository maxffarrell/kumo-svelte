import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch();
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
      const fixture = page.locator('[data-case=toast]');
      const add = fixture.getByRole('button', { name: 'Notify', exact: true });
      const output = fixture.getByRole('status');
      const surface = page.locator('[data-kumo-part=surface]').filter({ hasText: 'Deployment saved' });
      const root = surface.locator('..');
      const region = root.locator('..');
      const motion = await page.evaluate(async () => {
        const fixture = document.querySelector('[data-case=toast]');
        fixture.querySelector('button').click();
        const animations = new Set();
        const start = performance.now();
        while (performance.now() - start < 100) {
          await new Promise(requestAnimationFrame);
          const root = [...document.querySelectorAll('[data-kumo-part=surface]')]
            .find(element => element.textContent.includes('Deployment saved'))?.parentElement;
          for (const animation of root?.getAnimations() ?? []) animations.add(animation.transitionProperty);
        }
        return [...animations].sort();
      });
      await expect(surface).toBeVisible();
      await expect(surface.getByText('Changes were published', { exact: true })).toBeVisible();
      assert.deepEqual(motion.filter(property => property !== 'height'),
        reducedMotion === 'reduce' ? [] : ['transform']);
      if (svelte) {
        await expect(page.getByRole('status', { name: 'Notifications', exact: true })).toBeVisible();
        await expect(region).toHaveAttribute('aria-live', 'polite');
        await expect(region).toHaveAttribute('aria-atomic', 'false');
        assert.equal(await root.ariaSnapshot(), ['- img', '- text: Deployment saved Changes were published',
          '- button "Undo"', '- button "Close":', '  - img'].join('\n'));
      } else {
        await expect(page.getByRole('region', { name: 'Notifications', exact: true }).and(region)).toHaveCount(1);
        const dialog = region.getByRole('dialog', { name: 'Deployment saved', exact: true });
        await expect(dialog).toHaveAccessibleDescription('Changes were published');
        await expect(dialog.getByRole('heading', { name: 'Deployment saved', level: 2 })).toBeVisible();
      }
      const action = surface.getByRole('button', { name: 'Undo', exact: true });
      const close = surface.locator('[data-kumo-part=close]');
      await expect(close).toHaveAttribute('aria-label', 'Close');
      await action.click({ timeout: 5000 });
      await expect(output).toHaveText('1');
      await expect(action).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(close).toBeFocused();
      const layout = await surface.evaluate(element => {
        const { width, height } = element.getBoundingClientRect();
        return { width, height, radius: getComputedStyle(element).borderRadius };
      });
      await page.keyboard.press('Enter');
      const ending = await root.evaluate(element => ({
        ending: element.hasAttribute('data-ending-style'),
        property: getComputedStyle(element).transitionProperty,
        running: element.getAnimations().map(animation => animation.transitionProperty).sort(),
      }));
      assert.equal(ending.ending, true);
      assert.ok(ending.running.includes('opacity'));
      if (reducedMotion === 'reduce') assert.deepEqual(ending.running, ['opacity']);
      assert.deepEqual(layout, { width: 340, height: svelte ? 116 : 126, radius: '12px' });
      await expect(surface).toHaveCount(0);
      await add.click();
      await add.click();
      await expect(surface).toHaveCount(1);
      await expect(add).toBeFocused();
      await close.click();
      await expect(surface).toHaveCount(0);
      if (svelte) {
        const launch = page.getByRole('button', { name: 'Notify with SDK', exact: true });
        await launch.click();
        const stock = page.getByRole('region', { name: 'SDK notifications', exact: true });
        await expect(stock).toHaveAttribute('aria-keyshortcuts', 'F6');
        await page.keyboard.press('F6');
        await expect.poll(() => stock.evaluate(node => node.contains(document.activeElement))).toBe(true);
        await page.keyboard.press('F6');
        await expect(launch).toBeFocused();
      }
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ implementation, reducedMotion, layout, ending }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
