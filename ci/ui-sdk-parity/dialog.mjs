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
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      for (const [kind, title, role] of [
        ['normal', 'Edit fixture', 'dialog'],
        ['protected', 'Protected fixture', 'dialog'],
        ['alert', 'Confirm removal', 'alertdialog'],
      ]) {
        const trigger = page.locator(`[data-dialog=${kind}] > button`);
        const popup = page.getByRole(role, { name: title, exact: true });
        const cancel = popup.getByRole('button', { name: 'Cancel action', exact: true });
        const proceed = popup.getByRole('button', { name: 'Continue action', exact: true });
        const svelte = implementation === 'svelte';
        await expect(trigger).toHaveAccessibleName(title);
        const closedTrigger = await trigger.evaluate(element => [
          element.getAttribute('aria-haspopup'), element.getAttribute('aria-expanded'), element.getAttribute('aria-controls')
        ]);
        await expect(popup).toHaveCount(0);
        await page.evaluate(() => {
          window.dialogTransitionRuns = [];
          if (window.dialogTransitionWatch) return;
          window.dialogTransitionWatch = true;
          document.addEventListener('transitionrun', event => {
            if (['dialog', 'alertdialog'].includes(event.target.getAttribute('role'))) {
              window.dialogTransitionRuns.push(event.propertyName);
            }
          });
        });
        if (kind === 'normal') {
          await trigger.focus();
          await trigger.press('Enter');
        } else await trigger.click();
        await expect(popup).toBeVisible();
        await expect(popup).toHaveAccessibleDescription('Use the available actions.');
        await expect(popup.getByRole('heading', { name: title, exact: true })).toBeVisible();
        const attributes = await popup.evaluate(element => ({
          modal: element.getAttribute('aria-modal'),
          names: ['aria-labelledby', 'aria-describedby'].map(attribute =>
            document.getElementById(element.getAttribute(attribute))?.textContent),
          initialFocus: document.activeElement?.textContent.trim(),
          duration: getComputedStyle(element).transitionDuration,
        }));
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await expect(popup).toHaveCSS('opacity', '1');
        const settledFocus = await popup.evaluate(element => document.activeElement === element ? 'dialog' :
          element.contains(document.activeElement) ? document.activeElement.textContent.trim() : 'outside');
        const openTrigger = await trigger.evaluate(element => [
          element.getAttribute('aria-haspopup'), element.getAttribute('aria-expanded'), element.getAttribute('aria-controls')
        ]);
        assert.deepEqual(closedTrigger, ['dialog', 'false', null]);
        assert.deepEqual(openTrigger.slice(0, 2), ['dialog', 'true']);
        assert.ok(openTrigger[2]);
        await expect(popup).toHaveAttribute('id', openTrigger[2]);
        assert.equal(settledFocus, 'Cancel action');
        assert.equal(attributes.modal, svelte ? 'true' : null);
        if (kind === 'protected') {
          await expect(page.locator('#fixture-dialog-portal').getByRole(role, { name: title, exact: true })).toBeVisible();
        } else {
          assert.ok(await popup.evaluate(element => element.closest('[data-dialog]') === null));
        }
        if (svelte && kind === 'normal') {
          await expect(page.locator('[data-dialog=normal] output')).toHaveText('true:true|true');
        }
        const geometry = await popup.evaluate(element => {
          const { width, height } = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return { width, height, background: style.backgroundColor, radius: style.borderRadius };
        });
        const motion = await page.evaluate(() => [...new Set(window.dialogTransitionRuns)].sort());
        assert.deepEqual(attributes.names, [title, 'Use the available actions.']);
        assert.deepEqual(geometry, { width: 384, height: svelte ? 100 : 88, background: 'rgb(255, 255, 255)', radius: '12px' });
        const expectedMotion = svelte && reducedMotion === 'reduce' ? [] : ['opacity', 'scale'];
        assert.deepEqual(motion, expectedMotion);

        await cancel.focus();
        await page.keyboard.press('Shift+Tab');
        await expect(proceed).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(cancel).toBeFocused();
        await popup.evaluate(async element => {
          await Promise.allSettled(element.getAnimations().map(animation => animation.finished));
          window.dialogExitRuns = [];
          element.addEventListener('transitionrun', event => {
            if (event.target === element) window.dialogExitRuns.push(event.propertyName);
          });
        });
        await page.mouse.click(8, 8);
        if (kind === 'normal') {
          await expect(popup).toHaveCount(0);
        } else {
          await expect(popup).toBeVisible();
          if (kind === 'alert') await cancel.click();
          else await page.keyboard.press('Escape');
          await expect(popup).toHaveCount(0);
        }
        await expect(trigger).toBeFocused();
        const dialogId = openTrigger[2];
        await expect(page.locator(`[id="${dialogId}"]`)).toHaveCount(0);
        const closeMotion = await page.evaluate(() => [...new Set(window.dialogExitRuns)].sort());
        if (svelte && kind === 'normal') {
          await expect(page.locator('[data-dialog=normal] output')).toHaveText('true:true,false:false|true,false');
        }
        console.log(JSON.stringify({ implementation, reducedMotion, kind, geometry, attributes,
          motion, closeMotion, settledFocus, closedTrigger, openTrigger }));
        assert.deepEqual(closeMotion, expectedMotion);
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
