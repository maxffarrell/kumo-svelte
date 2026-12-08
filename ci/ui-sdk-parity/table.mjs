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
      await page.goto(url);
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const table = page.getByRole('table', { name: 'Regions', exact: true });
      const heading = table.getByRole('columnheader', { name: 'Region', exact: true });
      const selectAll = table.getByRole('checkbox', { name: 'Select all rows', exact: true });
      const east = table.getByRole('checkbox', { name: 'Select East', exact: true });
      const west = table.getByRole('checkbox', { name: 'Select West', exact: true });
      const disabled = table.getByRole('checkbox', { name: 'Select unavailable', exact: true });
      const link = table.getByRole('link', { name: 'East', exact: true });
      await expect(table.getByRole('row')).toHaveCount(5);
      await expect(table.getByRole('rowgroup')).toHaveCount(3);
      await expect(table.getByRole('columnheader')).toHaveCount(2);
      await expect(table.getByRole('cell', { name: 'Total 3', exact: true })).toBeVisible();
      await expect(table.getByRole('grid')).toHaveCount(0);
      await expect(table.getByRole('button', { name: 'Resize column', exact: true })).toHaveCount(0);
      await expect(selectAll).toHaveAttribute('aria-checked', 'mixed');
      await expect(east).toBeChecked();
      await expect(west).not.toBeChecked();
      await expect(disabled).toBeDisabled();

      await selectAll.focus();
      await page.keyboard.press('Space');
      await expect(selectAll).toBeChecked();
      await expect(east).toBeChecked();
      await expect(west).toBeChecked();
      await expect(disabled).not.toBeChecked();
      await expect(selectAll).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(east).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(link).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(west).toBeFocused();
      await page.keyboard.press('Tab');
      assert.equal(await disabled.evaluate(element => element === document.activeElement), false);
      await west.click();
      await expect(selectAll).toHaveAttribute('aria-checked', 'mixed');
      await expect(west).not.toBeChecked();
      await expect(west).toBeFocused();

      await table.scrollIntoViewIfNeeded();
      await heading.hover({ position: { x: 30, y: 12 } });
      const handle = table.getByRole('button', { name: 'Resize column', exact: true });
      await expect(handle).toBeVisible();
      await expect(handle).toHaveCSS('width', '10px');
      await expect(handle).toHaveCSS('cursor', 'col-resize');
      const handleRect = await handle.boundingBox();
      assert.ok(handleRect);
      await page.mouse.click(handleRect.x + handleRect.width / 2, handleRect.y + handleRect.height / 2);
      await expect(handle).toBeFocused();
      const resizeActions = page.locator('[data-case=table] output');
      await expect(resizeActions).toHaveText('1');
      await handle.press('Enter');
      await expect(resizeActions).toHaveText('2');
      await expect(table).toHaveCSS('table-layout', 'fixed');
      const hoveredHeading = table.getByRole('columnheader', { name: 'Region Resize column', exact: true });
      await expect(hoveredHeading).toHaveCSS('position', 'sticky');
      await expect(hoveredHeading).toHaveAttribute('scope', 'col');
      const running = await table.evaluate(element => element.getAnimations({ subtree: true }).filter(animation =>
        animation.playState === 'running').length);
      assert.equal(running, 0);
      const geometry = await table.locator('thead, th,tbody tr,tfoot').evaluateAll(elements => elements.map(element => {
        const { width, height } = element.getBoundingClientRect();
        return { width, height };
      }));
      if (implementation === 'upstream') reference.set(reducedMotion, geometry);
      else assert.deepEqual(geometry, reference.get(reducedMotion));
      await link.press('Enter');
      await expect(page).toHaveURL(/#region-east$/);
      console.log(JSON.stringify({ implementation, reducedMotion, geometry }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
