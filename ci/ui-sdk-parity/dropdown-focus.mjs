import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch();
try {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const page = await browser.newPage({ reducedMotion });
    await page.goto(process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk');
    await expect(page.locator('main[data-ready=true]')).toBeVisible();
    for (const [engine, triggerName, itemName, afterName, selector] of [
      ['kumo', 'Record actions', 'Edit record', 'After record actions', '[data-case=dropdown]'],
      ['sdk', 'Stock nonmodal', 'First Stock nonmodal command', 'After Stock nonmodal', '[data-dropdown-focus-probe="Stock nonmodal"]'],
      ['pointer', 'Stock pointer mode', 'First Stock pointer mode command', 'After Stock pointer mode', '[data-dropdown-focus-probe="Stock pointer mode"]'],
      ['cancel', 'Cancel focus out', 'First Cancel focus out command', 'After Cancel focus out', '[data-dropdown-focus-probe="Cancel focus out"]'],
    ]) {
      const fixture = page.locator(selector);
      const trigger = fixture.getByRole('button', { name: triggerName, exact: true });
      const item = page.getByRole('menuitem', { name: itemName, exact: true });
      const menu = page.getByRole('menu').filter({ has: item });
      const outside = fixture.getByRole('button', { name: afterName });
      await trigger.evaluate(el => el.scrollIntoView({ block: 'center' }));
      let afterClicks = 0;
      await page.exposeBinding('recordAfterClick' + engine, () => { afterClicks += 1; });
      await outside.evaluate((el, key) => {
        Object.assign(el.style, { position: 'fixed', top: '20px', right: '35px' });
        el.addEventListener('click', () => window[key]());
      }, 'recordAfterClick' + engine);
      for (const action of ['focus', 'Tab', 'Shift+Tab', 'Escape', 'click']) {
        await trigger.press('ArrowDown');
        await expect(item).toBeFocused();
        if (action === 'focus') await outside.focus();
        else if (action === 'click') {
          const box = await outside.boundingBox();
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
          await expect(menu).toHaveCount(0);
        } else await page.keyboard.press(action);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const state = {
          active: await page.evaluate(() => document.activeElement === document.body ? 'body' : document.activeElement?.textContent.trim()),
          open: (await menu.count()) > 0,
        };
        console.log(JSON.stringify({ reducedMotion, engine, action, ...state,
          reason: engine === 'kumo' ? undefined : await fixture.locator('output').textContent(), afterClicks }));
        if (engine !== 'cancel' && action === 'focus') assert.deepEqual(state, { active: afterName, open: true });
        if (action === 'Tab') assert.deepEqual(state, { active: afterName, open: engine === 'cancel' });
        if (action === 'Shift+Tab') assert.equal(state.open, engine === 'cancel');
        if (action === 'Escape') assert.deepEqual(state, { active: triggerName, open: false });
        if (action === 'click') {
          assert.equal(afterClicks, engine === 'sdk' || engine === 'cancel' ? 1 : 0);
        }
        if (state.open) {
          await item.focus();
          await page.keyboard.press('Escape');
        }
        await expect(menu).toHaveCount(0);
      }
      await outside.evaluate(el => el.removeAttribute('style'));
    }
    // The existing default Dropdown wrapper resolves LTR even inside an RTL document.
    await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
    const rtlTrigger = page.getByRole('button', { name: 'Record actions', exact: true });
    await rtlTrigger.evaluate(node => {
      node.closest('[data-case=dropdown]').style.paddingInlineStart = '240px';
      node.scrollIntoView({ block: 'center' });
    });
    await rtlTrigger.press('ArrowDown');
    const rtlRoot = page.getByRole('menu').filter({ has: page.getByRole('menuitem', { name: 'Edit record', exact: true }) });
    await expect(rtlRoot).toHaveAttribute('data-kumo-placement', 'sdk');
    await expect(rtlRoot).toHaveCSS('direction', 'ltr');
    await expect.poll(async () => {
      const [button, menu] = await Promise.all([rtlTrigger.boundingBox(), rtlRoot.boundingBox()]);
      return Math.abs(button.x + button.width - menu.x - menu.width);
    }).toBeLessThan(1);
    const rtlSubmenu = rtlRoot.getByRole('menuitem', { name: 'More record actions', exact: true });
    await rtlSubmenu.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('menuitem', { name: 'Archive record', exact: true })).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(rtlSubmenu).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(rtlTrigger).toBeFocused();
    console.log(JSON.stringify({ reducedMotion, documentDirection: 'rtl', menuDirection: 'ltr', submenuKeys: ['ArrowRight', 'ArrowLeft'] }));
    await page.close();
  }
} finally {
  await browser.close();
}
