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
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const scope = page.locator('[data-case=flow]');
      const content = scope.getByTestId('flow-contents');
      const viewport = content.locator('..');
      const list = scope.getByRole('list');
      const start = scope.getByRole('button', { name: 'Start node', exact: true });
      await expect(scope.locator('output')).toHaveText('true:false');
      await expect(list).toHaveCount(1);
      await expect(list.getByRole('listitem')).toHaveCount(3);
      await expect(scope.getByRole('img')).toHaveCount(0);
      await expect(scope.locator('svg[aria-hidden=true]')).toHaveCount(1);
      await expect(scope.getByTestId('flow-start-flow-middle')).toHaveAttribute('d', /^M /);
      await expect(scope.getByTestId('flow-middle-flow-end')).toHaveAttribute('d', /^M /);
      await expect(viewport).toHaveCSS('cursor', 'grab');
      await viewport.scrollIntoViewIfNeeded();
      const size = async locator => locator.evaluate(element => {
        const { width, height } = element.getBoundingClientRect();
        return [width, height];
      });
      const geometry = await Promise.all([viewport, content, scope.getByTestId('flow-start')].map(size));
      const x = () => content.evaluate(element => Math.round(element.getBoundingClientRect().left -
        element.parentElement.getBoundingClientRect().left));
      assert.equal(await x(), 12);
      await start.focus();
      await expect(start).toBeFocused();
      await start.press('ArrowRight');
      assert.equal(await x(), 12);
      await expect(start).toBeFocused();

      const region = await viewport.boundingBox();
      assert.ok(region);
      await page.mouse.move(region.x + 180, region.y + 81);
      await page.mouse.wheel(70, 0);
      await expect.poll(x).toBe(-58);
      await page.mouse.wheel(1000, 0);
      const end = Math.round(12 - (geometry[1][0] - (geometry[0][0] - 24)));
      await expect.poll(x).toBe(end);
      await page.mouse.wheel(-1000, 0);
      await expect.poll(x).toBe(12);

      await page.mouse.move(region.x + 200, region.y + 81);
      await page.mouse.down();
      await page.mouse.move(region.x + 130, region.y + 81, { steps: 10 });
      await expect.poll(x).toBeLessThan(12);
      await page.mouse.up();
      await expect.poll(() => page.evaluate(() => document.body.style.userSelect)).toBe('');
      assert.equal(await content.evaluate(element => element.getAnimations().length), 0);

      console.log(JSON.stringify({ implementation, reducedMotion, geometry, end }));
      if (implementation === 'upstream') reference.set(reducedMotion, geometry);
      else assert.deepEqual(geometry, reference.get(reducedMotion));
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
