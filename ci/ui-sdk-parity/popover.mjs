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
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const scope = page.locator('[data-case=popover]');
      const trigger = scope.getByRole('button', { name: 'Open details', exact: true });
      const hover = scope.getByRole('button', { name: 'Hover details', exact: true });
      const outside = scope.getByRole('button', { name: 'Outside popover', exact: true });
      const dialog = page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Result details', exact: true }) });
      const hoverPopup = page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Hover result', exact: true }) });
      const first = dialog.getByRole('button', { name: 'First popover action', exact: true });
      const last = dialog.getByRole('button', { name: 'Last popover action', exact: true });
      await scope.scrollIntoViewIfNeeded();
      await expect(dialog).toHaveCount(0);
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await page.evaluate(() => {
        window.popupTransitions = [];
        document.addEventListener('transitionrun', event => {
          if (event.target.getAttribute('role') === 'dialog') window.popupTransitions.push(event.propertyName);
        });
      });
      await trigger.press('Enter');
      await expect(dialog).toBeVisible();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      const id = await trigger.getAttribute('aria-controls');
      assert.ok(id);
      await expect(dialog).toHaveAttribute('id', id);
      await expect(dialog).toHaveAccessibleName('Result details');
      await expect(dialog).toHaveAccessibleDescription('Details about this result.');
      await expect(dialog).toHaveCSS('opacity', '1');

      const geometry = await dialog.evaluate((element, anchor) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        const trigger = anchor.getBoundingClientRect();
        const style = getComputedStyle(element);
        return { dx: x - trigger.x, gap: y - trigger.bottom, width, height, radius: style.borderRadius,
          descriptionId: element.getAttribute('aria-describedby'),
          labelId: element.getAttribute('aria-labelledby'),
          modal: element.getAttribute('aria-modal'),
          active: document.activeElement?.textContent.trim(),
        };
      }, await trigger.elementHandle());
      await first.focus();
      await page.keyboard.press('Tab');
      await expect(last).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(trigger).toBeFocused();
      const transitions = await page.evaluate(() => [...new Set(window.popupTransitions)].sort());

      await trigger.click();
      await expect(dialog).toBeVisible();
      await outside.click({ delay: 160 });
      await expect(scope.locator('output')).toHaveText('1');
      await expect(dialog).toHaveCount(0);
      await expect(implementation === 'svelte' ? trigger : outside).toBeFocused();

      const hoverAt = Date.now();
      await hover.hover();
      await expect(hoverPopup).toBeVisible();
      const opening = Date.now() - hoverAt;
      assert.ok(opening >= 250 && opening < 1500, opening);
      const popupBox = await hoverPopup.boundingBox();
      assert.ok(popupBox);
      await page.mouse.move(popupBox.x + 12, popupBox.y + 18, { steps: 4 });
      await expect(hoverPopup).toBeVisible();
      await outside.hover();
      await expect(hoverPopup).toHaveCount(0);
      const svelte = implementation === 'svelte';
      console.log(JSON.stringify({ implementation, reducedMotion, geometry, transitions, opening }));
      assert.equal(geometry.dx, 0);
      assert.ok(Math.abs(geometry.gap - 12.375) <= 1);
      assert.equal(geometry.radius, svelte ? '0px' : '8px');
      assert.ok(Math.abs(geometry.width - (svelte ? 192 : 188.578125)) <= 1);
      assert.equal(geometry.modal, null);
      assert.equal(geometry.active, 'First popover action');
      assert.ok(geometry.labelId && geometry.descriptionId);
      const compound = page.locator('[data-case=popover-compound-parts]');
      const compoundTrigger = compound.getByRole('button', { name: 'Open compound details', exact: true });
      const compoundPopup = page.getByRole('dialog', { name: 'Compound details', exact: true });
      await compoundTrigger.click();
      await expect(compoundPopup).toHaveAccessibleDescription('Choose how to close these details.');
      const keep = compoundPopup.getByRole('button', { name: 'Keep details open', exact: true });
      await keep.click();
      await expect(compoundTrigger).toHaveAttribute('aria-expanded', 'true');
      await expect(keep).toBeFocused();
      await compoundPopup.getByRole('button', { name: 'Close details', exact: true }).click();
      await expect(compoundTrigger).toBeFocused();
      await expect(compoundTrigger).toHaveAttribute('aria-expanded', 'false');
      await compoundTrigger.press('Enter');
      const customClose = compoundPopup.getByRole('button', { name: 'Close with custom content', exact: true });
      await expect(customClose).toHaveAttribute('data-custom-close', '');
      if (svelte) await expect(customClose).toHaveAttribute('data-slot', 'popover-close');
      await customClose.press('Space');
      await expect(compoundPopup).toHaveCount(0);
      await expect(compoundTrigger).toBeFocused();
      if (svelte) {
        assert.deepEqual(transitions, reducedMotion === 'reduce' ? [] : ['opacity']);
        const stock = page.locator('[data-case=stock-popover]');
        const stockTrigger = stock.getByRole('button', { name: 'Stock popover trigger', exact: true });
        const stockPopup = page.getByRole('dialog', { name: 'Stock popover details', exact: true });
        const stockOutside = stock.getByRole('button', { name: 'Outside stock popover', exact: true });
        await stockTrigger.click();
        await expect(stockPopup).toBeVisible();
        await stockOutside.click();
        await expect(stockPopup).toHaveCount(0);
        await expect(stockOutside).toBeFocused();
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
