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
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url, { timeout: 30000 });
      const svelte = implementation === 'svelte';
      if (svelte) await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const fixture = page.locator('[data-case=dropdown]');
      const trigger = fixture.getByRole('button', { name: 'Record actions', exact: true });
      const menu = page.getByRole('menu').filter({ has: page.getByRole('menuitem', { name: 'Edit record', exact: true }) });
      const edit = menu.getByRole('menuitem', { name: 'Edit record', exact: true });
      const unavailable = menu.getByRole('menuitem', { name: 'Unavailable record action', exact: true });
      const bookmarks = menu.getByRole('menuitemcheckbox', { name: 'Show bookmarks', exact: true });
      const more = menu.getByRole('menuitem', { name: 'More record actions', exact: true });
      const sub = page.getByRole('menu').filter({ has: page.getByRole('menuitem', { name: 'Archive record', exact: true }) });
      const archive = sub.getByRole('menuitem', { name: 'Archive record', exact: true });
      const value = fixture.locator('output');

      await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      const open = await page.evaluateHandle(() => {
        const entries = [];
        const collect = (event) => {
          if (event.target.getAttribute('role') === 'menu') entries.push(event.propertyName ?? event.animationName);
        };
        document.addEventListener('transitionrun', collect);
        document.addEventListener('animationstart', collect);
        return {
          finish() {
            document.removeEventListener('transitionrun', collect);
            document.removeEventListener('animationstart', collect);
            return [...new Set(entries)].sort();
          },
        };
      });
      await trigger.press('ArrowDown');
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(menu).toBeVisible();
      const controls = await trigger.getAttribute('aria-controls');
      const menuId = await menu.getAttribute('id');
      assert.ok(menuId);
      assert.equal(controls, menuId);
      await expect(edit).toBeFocused();
      await expect(unavailable).toBeDisabled();
      await expect(bookmarks).toHaveAttribute('aria-checked', 'false');
      await expect.poll(() => menu.evaluate(element => element.getAnimations().length)).toBe(0);
      const box = await menu.boundingBox();
      const state = await menu.evaluate(element => ({
        label: element.getAttribute('aria-labelledby'),
        name: element.getAttribute('aria-label'),
        radius: getComputedStyle(element).borderRadius,
        duration: getComputedStyle(element).transitionDuration,
        animation: getComputedStyle(element).animationDuration,
      }));
      const motion = await open.evaluate(handle => handle.finish());
      await page.keyboard.press('ArrowDown');
      const arrowTarget = await page.evaluate(() => document.activeElement.textContent.trim());
      assert.equal(arrowTarget, svelte ? 'Show bookmarks' : 'Unavailable record action');
      if (svelte) {
        await page.keyboard.press('u');
        await expect(bookmarks).toBeFocused();
      }
      assert.equal(state.label, svelte ? null : await trigger.getAttribute('id'));
      assert.equal(state.name, null);
      assert.equal(state.radius, svelte ? '0px' : '8px');
      assert.equal(state.duration, '0.15s');
      assert.deepEqual(motion, reducedMotion === 'reduce' ? [] : ['opacity', 'scale']);
      assert.ok(Math.abs(box.width - 192) <= 1);
      assert.equal(box.height, 177);
      console.log(JSON.stringify({ implementation, reducedMotion, aria: state, arrowTarget, motion, width: box.width, height: box.height }));
      await bookmarks.click();
      await expect(value).toHaveText(':true');
      await expect(bookmarks).toHaveAttribute('aria-checked', 'true');
      await more.focus();
      await page.keyboard.press('ArrowRight');
      await expect(sub).toBeVisible();
      await expect(more).toHaveAttribute('aria-haspopup', 'menu');
      const expanded = await more.getAttribute('aria-expanded');
      assert.equal(expanded, svelte ? 'true' : null);
      const submenuId = await sub.getAttribute('id');
      assert.ok(submenuId);
      await expect(more).toHaveAttribute('aria-controls', submenuId);
      await expect(archive).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(value).toHaveText('archive:true');
      await expect(menu).toHaveCount(0);
      await expect(page.locator(`[id="${menuId}"]`)).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await trigger.click();
      await expect(menu).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(menu).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await trigger.click();
      const link = menu.getByRole('menuitem', { name: 'Record guide', exact: true });
      await expect(link).toHaveAttribute('href', '#dropdown-target');
      assert.equal(await link.evaluate(element => element.tagName), 'A');
      await link.click();
      await expect(page).toHaveURL(/#dropdown-target$/);
      if (svelte) {
        const sdkTrigger = page.getByRole('button', { name: 'SDK record actions', exact: true });
        await sdkTrigger.press('ArrowDown');
        const sdkEdit = page.getByRole('menuitem', { name: 'SDK edit record', exact: true });
        const sdkBookmarks = page.getByRole('menuitemcheckbox', { name: 'SDK bookmarks', exact: true });
        await expect(sdkEdit).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(page.getByRole('menuitem', { name: 'SDK unavailable action', exact: true })).toBeFocused();
        await sdkBookmarks.click();
        await expect(sdkBookmarks).toHaveAttribute('aria-checked', 'true');
        await page.keyboard.press('Escape');

        const adapted = page.locator('[data-case=dropdown-adapter]');
        const adaptedTrigger = adapted.getByRole('button', { name: 'Open dropdown adapter', exact: true });
        const adaptedEdit = page.getByRole('menuitem', { name: 'Adapter edit record', exact: true });
        const adaptedDisabled = page.getByRole('menuitem', { name: 'Unavailable adapter action', exact: true });
        const adaptedBookmarks = page.getByRole('menuitemcheckbox', { name: 'Adapter bookmarks', exact: true });
        await adaptedTrigger.press('ArrowDown');
        await expect(adaptedEdit).toBeFocused();
        await expect(adaptedDisabled).toBeDisabled();
        await page.keyboard.press('ArrowDown');
        await expect(adaptedBookmarks).toBeFocused();
        await page.keyboard.press('ArrowUp');
        await expect(adaptedEdit).toBeFocused();
        await page.keyboard.press('u');
        await expect(adaptedDisabled).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(adapted.locator('output')).toHaveText(':false');
        await adaptedBookmarks.click();
        await expect(adaptedBookmarks).toHaveAttribute('aria-checked', 'true');
        await expect(adapted.locator('output')).toHaveText(':true');
        const adaptedMore = page.getByRole('menuitem', { name: 'Adapter more actions', exact: true });
        const adaptedReview = page.getByRole('menuitem', { name: 'Adapter review record', exact: true });
        const adaptedArchive = page.getByRole('menuitem', { name: 'Adapter archive record', exact: true });
        await adaptedMore.focus();
        await page.keyboard.press('ArrowRight');
        await expect(adaptedReview).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(adaptedArchive).toBeFocused();
        await page.keyboard.press('ArrowLeft');
        await expect(adaptedMore).toBeFocused();
        await adaptedEdit.hover();
        await adaptedMore.hover();
        await expect(adaptedArchive).toBeVisible();
        await adaptedArchive.click();
        await expect(adapted.locator('output')).toHaveText('archive:true');
        await expect(adaptedTrigger).toBeFocused();
        await adaptedTrigger.click();
        const adaptedLink = page.getByRole('menuitem', { name: 'Adapter record guide', exact: true });
        await expect(adaptedLink).toHaveAttribute('href', '#adapter-link-target');
        await adaptedLink.click();
        await expect(page).toHaveURL(/#adapter-link-target$/);

        const edges = page.locator('[data-case=dropdown-adapter-edges]');
        const edgeTrigger = edges.getByRole('button', { name: 'Open edge adapter', exact: true });
        await edgeTrigger.press('ArrowDown');
        const firstDisabled = page.getByRole('menuitem', { name: 'Disabled first item', exact: true });
        await expect(firstDisabled).toBeDisabled();
        await expect(firstDisabled).toBeFocused();
        await page.keyboard.press('Home');
        await expect(adaptedEdit).toBeFocused();
        await page.keyboard.press('End');
        await expect(adaptedLink).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(edgeTrigger).toBeFocused();
        await edgeTrigger.press('ArrowUp');
        const lastDisabled = page.getByRole('menuitem', { name: 'Disabled last item', exact: true });
        await expect(lastDisabled).toBeDisabled();
        await expect(lastDisabled).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(edgeTrigger).toBeFocused();

        const unregistered = page.locator('[data-case=dropdown-adapter-unregistered]');
        const unregisteredTrigger = unregistered.getByRole('button', { name: 'Open unregistered adapter' });
        await unregisteredTrigger.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await unregisteredTrigger.press('ArrowDown');
        await expect(firstDisabled).toBeDisabled();
        await expect(adaptedEdit).toBeFocused();
        await page.keyboard.press('u');
        await expect(adaptedEdit).toBeFocused();
        // Move within the settled popup without Playwright scrolling a row into view.
        await adaptedEdit.hover();
        await expect(adaptedEdit).toBeFocused();
        const disabledPoint = await adaptedDisabled.evaluate(row => {
          const { x, y, width, height } = row.getBoundingClientRect();
          return { x: x + width / 2, y: y + height / 2 };
        });
        await page.mouse.move(disabledPoint.x, disabledPoint.y, { steps: 6 });
        await expect.poll(() => adaptedDisabled.evaluate((row, point) =>
          row.contains(document.elementFromPoint(point.x, point.y)), disabledPoint)).toBe(true);
        await expect(adaptedEdit).toBeFocused();
        await adaptedDisabled.click({ force: true });
        await expect(unregistered.locator('output')).toHaveText(':false');
        await expect(adaptedEdit).toBeVisible();
        await adaptedDisabled.focus();
        await expect(adaptedDisabled).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(unregistered.locator('output')).toHaveText(':false');
        await page.keyboard.press('Home');
        await expect(adaptedEdit).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(adaptedBookmarks).toBeFocused();
        await page.keyboard.press('Space');
        await expect(adaptedBookmarks).toHaveAttribute('aria-checked', 'true');
        await adaptedMore.focus();
        await page.keyboard.press('ArrowRight');
        await expect(adaptedReview).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(adaptedArchive).toBeFocused();
        await page.keyboard.press('ArrowLeft');
        await expect(adaptedMore).toBeFocused();
        await page.keyboard.press('End');
        await expect(adaptedLink).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(unregisteredTrigger).toBeFocused();
        await unregisteredTrigger.press('ArrowUp');
        await expect(lastDisabled).toBeDisabled();
        await expect(adaptedLink).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(/#unregistered-link-target$/);
        const unguarded = page.locator('[data-case=dropdown-adapter-unguarded]');
        await unguarded.getByRole('button', { name: 'Open unguarded adapter' }).press('ArrowDown');
        await expect(adaptedEdit).toBeFocused();
        await adaptedDisabled.focus();
        await expect(adaptedDisabled).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(unguarded.locator('output')).toHaveText('edit:false');
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
