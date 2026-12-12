import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const implementations = [
  ['upstream', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
  ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
];
const browser = await chromium.launch();
const reference = new Map();
const geometry = el => {
  const { width, height } = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  return [width, height, style.backgroundColor, style.borderRadius, style.padding,
    style.overflow, style.gap, style.display, style.animationName];
};
try {
  for (const [implementation, url] of implementations) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, reducedMotion,
        permissions: ['clipboard-read', 'clipboard-write'] });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const scope = page.locator('[data-case=layout]');
      const banner = scope.locator('[data-layout=banner] > *');
      const navigation = scope.getByRole('navigation', { name: 'Workspace trail', exact: true });
      const home = navigation.getByRole('link', { name: 'Home', exact: true });
      const projects = navigation.getByRole('link', { name: 'Projects', exact: true });
      const grid = scope.locator('[data-layout=grid]');
      const card = scope.getByRole('region', { name: 'Account details', exact: true });
      const surface = scope.getByRole('region', { name: 'Legacy details', exact: true });
      const empty = scope.locator('[data-layout=empty] > *');
      const loader = scope.getByRole('status', { name: 'Loading regions', exact: true });
      const measured = await Promise.all([banner, navigation, grid, card, card.getByText('Main details'),
        card.getByText('Secondary details'), surface, empty, loader].map(locator => locator.evaluate(geometry)));
      if (implementation === 'upstream') reference.set(reducedMotion, measured);
      else assert.deepEqual(measured, reference.get(reducedMotion));

      await expect(banner.getByRole('paragraph')).toHaveCount(2);
      await expect(banner.getByRole('alert')).toHaveCount(0);
      const action = banner.getByRole('link', { name: 'View window', exact: true });
      await action.click();
      await expect(page).toHaveURL(/#warning-destination$/);
      await expect(navigation.locator('[aria-current=page]:visible')).toHaveText('Active project');
      await expect(navigation.getByRole('link')).toHaveCount(2);
      await expect(navigation.locator('[aria-hidden=true]:visible')).toHaveCount(2);
      await home.focus();
      await page.keyboard.press('Tab');
      await expect(projects).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#layout-project$/);
      await expect(grid).toHaveCSS('grid-template-columns', '208px 208px');
      await expect(grid).toHaveCSS('gap', '24px');
      await expect(grid.getByRole('grid')).toHaveCount(0);
      assert.equal(await grid.evaluate(el => el.tabIndex), -1);
      await page.setViewportSize({ width: 560, height: 900 });
      await expect(grid).toHaveCSS('grid-template-columns', '440px');
      await expect(home).toHaveCount(implementation === 'svelte' ? 1 : 0);
      if (implementation === 'svelte') {
        const items = scope.getByRole('navigation', { name: 'Items trail', exact: true });
        await expect(items.getByRole('link', { name: 'Home', exact: true })).toHaveCount(0);
        await expect(items.getByRole('link', { name: 'Projects', exact: true })).toBeVisible();
        await expect(items.locator('[aria-current=page]:visible')).toHaveText('Active project');
      }
      await expect(projects).toBeVisible();
      await expect(navigation.locator('[aria-current=page]:visible')).toHaveText('Active project');
      await page.setViewportSize({ width: 1000, height: 900 });

      await expect(card).toHaveText(/Main details\s*Secondary details/);
      await expect(surface).toHaveText('Legacy content');
      await expect(surface).toHaveAttribute('data-deprecated', 'surface');
      await expect(surface).toHaveAttribute('data-surface-color', 'secondary');
      assert.deepEqual(await scope.getByRole('region').evaluateAll(items => items.map(el => el.tabIndex)), [-1, -1]);
      const copy = empty.getByRole('button', { name: 'Copy command', exact: true });
      await expect(empty.getByRole('heading', { level: 2, name: 'No regions', exact: true })).toBeVisible();
      await expect(empty.getByRole('paragraph')).toHaveText('Add your first region');
      await expect(empty.getByRole('status')).toHaveCount(0);
      await copy.evaluate(el => el.addEventListener('animationstart', event => {
        el.dataset.copyAnimation = event.animationName;
      }));
      await copy.focus();
      await page.keyboard.press('Enter');
      await expect(copy).toBeFocused();
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('region list');
      await expect(copy.locator('svg')).toHaveClass(/text-kumo-success/);
      if (implementation === 'upstream') await expect(copy).toHaveAttribute('data-copy-animation', 'bounce-in');
      else {
        await expect(copy.locator('svg')).toHaveCSS('animation-name', 'none');
        await expect(copy).not.toHaveAttribute('data-copy-animation', /./);
      }
      await expect(copy.locator('svg')).not.toHaveClass(/text-kumo-success/);
      await page.evaluate(() => navigator.clipboard.writeText('other text'));
      await copy.click();
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('region list');

      await expect(loader).toHaveCSS('width', '16px');
      await expect(loader).toHaveCSS('height', '16px');
      const angles = await loader.evaluate(async svg => {
        const read = () => svg.querySelector('circle').transform.animVal.getItem(0).matrix.a;
        const first = read();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return [first, read()];
      });
      assert.notEqual(angles[0], angles[1]);
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
  console.log('Banner, Breadcrumbs, Grid, LayerCard, Surface, Empty, and Loader: rendered layout, semantics, actions, and motion.');
} finally {
  await browser.close();
}
