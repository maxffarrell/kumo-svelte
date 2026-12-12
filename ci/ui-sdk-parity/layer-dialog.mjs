import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

async function nestedPortal(page, placement, { svelte, stock = false } = {}) {
  const outerName = placement + (stock ? ' stock layer' : ' profile');
  const launch = page.getByRole('button', { name: 'Open ' + outerName, exact: true });
  const outer = page.getByRole('dialog', { name: outerName, exact: true });
  const field = outer.getByRole('textbox', {
    name: stock ? 'Stock editable value' : 'Layer editable value',
    exact: true,
  });
  const opener = outer.getByRole('button', {
    name: stock ? 'Open stock confirmation' : 'Open nested confirmation',
    exact: true,
  });
  const alert = page.getByRole('alertdialog', {
    name: stock ? 'Stock confirmation' : 'Nested confirmation',
    exact: true,
  });

  await launch.click();
  await field.fill('Keep this value');
  await opener.click();
  await expect(alert).toHaveAccessibleDescription(stock ? 'Stock confirmation description' : 'Confirm the pending change.');
  if (svelte) await expect(alert).toBeFocused();
  const target = stock ? '#stock-nested-target' : '#nested-target-custom';
  assert.equal(await alert.evaluate((node, selector) => Boolean(node.closest(selector)), target), placement === 'custom');
  const exposed = stock || (!svelte && placement === 'custom');
  await expect(outer).toHaveCount(Number(exposed));

  const contained = [];
  for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
    await page.keyboard.press(key);
    contained.push(await alert.evaluate(node => node.contains(document.activeElement)));
  }
  if (svelte) assert.deepEqual(contained, Array(6).fill(true));

  await page.keyboard.press('Escape');
  await expect(alert).toHaveCount(0);
  await expect(outer).toBeVisible();
  if (svelte) await expect(opener).toBeFocused();
  await expect(field).toHaveValue('Keep this value');
  const openerRestored = await opener.evaluate(node => node === document.activeElement);
  await page.keyboard.press('Escape');
  await expect(launch).toBeFocused();
  return { placement, exposed, contained, openerRestored };
}

const browser = await chromium.launch();
try {
  for (const [implementation, url] of [
    ['upstream', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
    ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
  ]) {
    for (const viewport of [{ width: 1100, height: 800 }, { width: 390, height: 680 }]) {
      for (const reducedMotion of ['no-preference', 'reduce']) {
        const page = await browser.newPage({ reducedMotion, viewport });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(url);
        const svelte = implementation === 'svelte';
        if (svelte) await expect(page.locator('main[data-ready=true]')).toBeVisible();
        const open = page.getByRole('button', { name: 'Open profile', exact: true });
        const popup = page.getByRole('dialog', { name: 'Edit profile', exact: true });
        const alert = page.getByRole('alertdialog', { name: 'Confirm deletion', exact: true });
        const textbox = popup.getByRole('textbox', { name: 'Profile name', exact: true });
        const close = popup.getByRole('button', { name: 'Close profile', exact: true });
        const remove = popup.getByRole('button', { name: 'Delete profile', exact: true });
        const cancel = alert.getByRole('button', { name: 'Keep profile', exact: true });

        const watchMotion = () => page.evaluateHandle(() => {
          const transitions = new Set();
          const collect = (event) => {
            if (event.target instanceof HTMLElement &&
                event.target.getAttribute('role') === 'dialog' &&
                event.target.querySelector('input[aria-label="Profile name"]')) {
              transitions.add(event.propertyName);
            }
          };
          document.addEventListener('transitionrun', collect);
          return {
            report() {
              document.removeEventListener('transitionrun', collect);
              return [...transitions].sort();
            },
          };
        });
        const transition = svelte ? 'translate' : 'transform';
        const mobile = viewport.width < 640;
        const expectedMotion = reducedMotion === 'reduce' ? [] : mobile ? [transition] : ['opacity', transition];
        const opening = await watchMotion();
        await open.click();
        await expect(popup).toHaveAccessibleDescription('Update the profile details.');
        await expect(popup).toBeFocused();
        await expect.poll(() => popup.evaluate(element => getComputedStyle(element).opacity)).toBe('1');
        await expect.poll(() => popup.evaluate(element => element.getAnimations().length)).toBe(0);
        const openMotion = await opening.evaluate(handle => handle.report());
        assert.deepEqual(openMotion, expectedMotion);

        await textbox.fill('Sample name');
        await remove.click();
        await expect(alert).toHaveAccessibleDescription('This cannot be undone.');
        await expect(alert.getByRole('button', { name: 'Delete permanently', exact: true })).toBeVisible();
        await expect(popup).toHaveCount(0);
        await expect(alert).toBeFocused();
        await cancel.click();
        await expect(alert).toHaveCount(0);
        await expect(popup).toBeVisible();
        await expect(textbox).toHaveValue('Sample name');
        await expect(remove).toBeFocused();
        await expect.poll(() => popup.evaluate(element => element.getAnimations().length)).toBe(0);
        const rect = await popup.boundingBox();
        const layout = [rect.width, rect.height, rect.y + rect.height];
        assert.equal(layout[0], mobile ? viewport.width : 576);
        assert.equal(layout[1], (mobile ? 158 : 137) - (svelte ? 3 : 0));
        assert.ok(Math.abs(layout[2] - (mobile ? viewport.height : (viewport.height + layout[1]) / 2)) <= 1);
        const closing = await watchMotion();
        await page.keyboard.press('Escape');
        await expect(popup).toHaveCount(0);
        const endMotion = await closing.evaluate(handle => handle.report());
        assert.deepEqual(endMotion, expectedMotion);
        console.log(JSON.stringify({ implementation, viewport, reducedMotion, layout, openMotion, endMotion }));
        await expect(open).toBeFocused();
        await open.press('Enter');
        await expect(close).toBeVisible();
        await close.click();
        await expect(popup).toHaveCount(0);
        const launchLong = page.getByRole('button', { name: 'Open long profile', exact: true });
        const long = page.getByRole('dialog', { name: 'Long profile', exact: true });
        const history = long.getByText('Profile history', { exact: true });
        await launchLong.click();
        await expect(long).toHaveAccessibleDescription('Scroll for more profile fields.');
        await expect.poll(() => long.evaluate(element => element.getBoundingClientRect().bottom))
          .toBeLessThanOrEqual(viewport.height + 1);
        const scrollport = await history.evaluateHandle(element => {
          for (let node = element.parentElement; node; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (/auto|scroll/.test(style.overflowY) && node.scrollHeight > node.clientHeight) return node;
          }
          throw new Error('Expected a scrollable body');
        });
        const before = await scrollport.evaluate(node => ({
          top: node.scrollTop, height: node.clientHeight, scrollHeight: node.scrollHeight,
        }));
        assert.equal(before.top, 0);
        assert.ok(before.scrollHeight > before.height + 100);
        const scrollBox = await scrollport.boundingBox();
        await page.mouse.move(scrollBox.x + scrollBox.width / 2, scrollBox.y + scrollBox.height / 2);
        await page.mouse.wheel(0, 220);
        await expect.poll(() => scrollport.evaluate(node => node.scrollTop)).toBeGreaterThan(40);
        await expect(long.locator('[data-condensed]')).toHaveCount(1);
        await expect(long).toHaveAccessibleDescription('Scroll for more profile fields.');
        await page.mouse.wheel(0, -700);
        await expect.poll(() => scrollport.evaluate(node => node.scrollTop)).toBe(0);
        await expect(long.locator('[data-condensed]')).toHaveCount(0);
        await page.keyboard.press('Escape');
        await expect(launchLong).toBeFocused();

        const launchProtected = page.getByRole('button', { name: 'Open protected layer', exact: true });
        const protectedLayer = page.getByRole('dialog', { name: 'Protected layer', exact: true });
        await launchProtected.click();
        await expect(protectedLayer).toHaveAccessibleDescription('Work is in progress.');
        await expect(protectedLayer.getByRole('button', { name: 'Dismiss protected layer', exact: true })).toBeDisabled();
        await page.keyboard.press('Escape');
        await expect(protectedLayer).toBeFocused();
        await page.mouse.click(viewport.width - 4, 4);
        await expect(protectedLayer).toBeVisible();
        await protectedLayer.getByRole('button', { name: 'Finish work', exact: true }).click();
        await expect(protectedLayer).toHaveCount(0);
        await expect(launchProtected).toBeFocused();

        for (const placement of ['standard', 'custom']) {
          const evidence = await nestedPortal(page, placement, { svelte });
          console.log(JSON.stringify({ implementation, viewport, reducedMotion, ...evidence }));
        }

        if (svelte) {
          const launchEditable = page.getByRole('button', { name: 'Open editable layer', exact: true });
          const editable = page.locator('#layer-portal-target').getByRole('dialog', { name: 'Editable layer', exact: true });
          await launchEditable.click();
          await expect(editable).toHaveAccessibleDescription('Escape keeps the draft open.');
          await page.keyboard.press('Escape');
          await expect(editable.locator('output')).toHaveText('1');
          await expect(editable).toBeFocused();
          await editable.getByRole('button', { name: 'Dismiss editable layer', exact: true }).click();
          await expect(launchEditable).toBeFocused();

          for (const placement of ['standard', 'custom']) {
            const evidence = await nestedPortal(page, placement, { svelte: true, stock: true });
            console.log(JSON.stringify({ implementation: 'stock-sdk', viewport, reducedMotion, ...evidence }));
          }
        }

        assert.deepEqual(errors, []);
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
