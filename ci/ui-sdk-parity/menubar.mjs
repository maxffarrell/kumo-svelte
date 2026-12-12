import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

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
      const fixture = page.locator('[data-case=menubar]');
      const nav = fixture.getByRole('navigation');
      const list = nav.getByRole('button', { name: 'List view', exact: true });
      const grid = nav.getByRole('button', { name: 'Grid view', exact: true });
      const after = fixture.getByRole('button', { name: 'After views', exact: true });
      const value = fixture.getByRole('status');
      const selector = '[data-kumo-part=option]';

      const aria = await nav.ariaSnapshot();
      const expectedAria = ['- navigation:', '  - button "List view":', '    - img',
        '  - button "Grid view":', '    - img'].join('\n');
      assert.equal(aria, expectedAria);
      await expect(list).toBeVisible();
      await expect(grid).toBeVisible();
      await expect(fixture.getByRole('menubar')).toHaveCount(0);
      await expect(value).toHaveText('list');
      await list.focus();
      await page.keyboard.press('Tab');
      await expect(grid).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(after).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(grid).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(list).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      await expect(grid).toBeFocused();
      await page.keyboard.press('Space');
      await expect(value).toHaveText('grid');
      await expect(grid).toBeFocused();

      const geometry = await nav.locator(selector).evaluateAll(buttons => buttons.map(button => {
        const { width, height } = button.getBoundingClientRect();
        const style = getComputedStyle(button);
        return { width, height, radius: style.borderRadius, depth: style.zIndex };
      }));
      assert.deepEqual(geometry.map(option => [option.width, option.height]), [[44, 36], [44, 36]]);
      const activeBackground = await grid.evaluate(button => getComputedStyle(button).backgroundColor);
      const inactiveBackground = await list.evaluate(button => getComputedStyle(button).backgroundColor);
      assert.notEqual(activeBackground, inactiveBackground);

      await expect.poll(() => nav.evaluate(element => element.getAnimations({ subtree: true }).length)).toBe(0);
      const transitions = await nav.evaluateHandle(element => {
        const started = new Set();
        const collect = event => {
          if (event.propertyName === 'background-color') started.add(event.target);
        };
        element.addEventListener('transitionrun', collect);
        return {
          get count() { return started.size; },
          stop() { element.removeEventListener('transitionrun', collect); },
        };
      });
      await list.click();
      await expect(value).toHaveText('list');
      await expect(list).toBeFocused();
      await expect.poll(() => transitions.evaluate(handle => handle.count)).toBe(2);
      await transitions.evaluate(handle => handle.stop());
      const motion = await nav.locator(selector).evaluateAll(buttons =>
        buttons.map(button => getComputedStyle(button).transitionDuration));
      assert.deepEqual(motion, svelte ? ['0.15s', '0.15s'] : ['0.1s', '0.1s']);
      if (!svelte) reference.set(reducedMotion, geometry);
      else assert.deepEqual(geometry, reference.get(reducedMotion));
      await expect(fixture.getByRole('button', { pressed: true })).toHaveCount(0);

      if (svelte) {
        const stock = page.locator('[data-case=stock-menubar]');
        const root = stock.getByRole('menubar', { name: 'Stock view menus' });
        const stockList = root.getByText('List view', { exact: true });
        await expect(stockList).toHaveAttribute('aria-haspopup', 'menu');
        await stockList.focus();
        await page.keyboard.press('Tab');
        await expect(stock.getByRole('button', { name: 'After views' })).toBeFocused();
        await stockList.focus();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('menu').getByRole('menuitem', { name: 'List action' })).toBeVisible();
      }
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ implementation, reducedMotion, aria, geometry, motion }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
