import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const title = 'Review the selected deployment and confirm the long running update';
const browser = await chromium.launch();
try {
  for (const [implementation, url] of [
    ['2.19.1', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
    ['2.20.0', process.env.KUMO_REACT_220_URL ?? 'http://127.0.0.1:4190/'],
    ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
  ]) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ reducedMotion });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url, { timeout: 60000 });
      const svelte = implementation === 'svelte';
      if (svelte) await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const fixture = page.locator('[data-case=port-220]');
      const dropdown = page.locator('[data-case=dropdown]');
      const actionsTrigger = dropdown.getByRole('button', { name: 'Record actions', exact: true });
      const edit = page.getByRole('menuitem', { name: 'Edit record', exact: true });
      const actionMenu = page.getByRole('menu').filter({ has: edit });
      const align = menu => menu.evaluate(el => el.closest('[data-align]')?.getAttribute('data-align'));
      await actionsTrigger.evaluate(el => {
        el.closest('[data-case=dropdown]').style.paddingInlineStart = '240px';
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
      });
      await actionsTrigger.press('ArrowDown');
      await expect(edit).toBeFocused();
      await expect(actionMenu).toHaveAttribute('id', await actionsTrigger.getAttribute('aria-controls'));
      if (svelte) {
        await expect(actionMenu).not.toHaveAttribute('data-kumo-placement', 'sdk');
        const outside = dropdown.getByRole('button', { name: 'After record actions' });
        await outside.focus();
        await expect(outside).toBeFocused();
        await expect(actionMenu).toBeVisible();
        await edit.focus();
      }
      const rootAlignment = implementation === '2.19.1' ? 'center' : 'end';
      await expect.poll(() => align(actionMenu)).toBe(rootAlignment);
      await expect.poll(async () => {
        const [trigger, menu] = await Promise.all([actionsTrigger.boundingBox(), actionMenu.boundingBox()]);
        const fraction = rootAlignment === 'end' ? 1 : 0.5;
        return Math.abs(trigger.x + trigger.width * fraction - menu.x - menu.width * fraction);
      }).toBeLessThan(1);
      const submenuTrigger = actionMenu.getByRole('menuitem', { name: 'More record actions' });
      await submenuTrigger.focus();
      await page.keyboard.press('ArrowRight');
      const archive = page.getByRole('menuitem', { name: 'Archive record', exact: true });
      await expect(archive).toBeFocused();
      const submenu = page.getByRole('menu').filter({ has: archive }).filter({ hasNot: edit });
      await expect(submenu).toHaveAttribute('id', await submenuTrigger.getAttribute('aria-controls'));
      if (svelte) await expect(submenu).not.toHaveAttribute('data-kumo-placement', 'sdk');
      await expect.poll(() => align(submenu)).toBe('start');
      await page.keyboard.press('ArrowLeft');
      await expect(submenuTrigger).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(actionsTrigger).toBeFocused();
      await actionsTrigger.press('ArrowDown');
      await expect(edit).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(actionMenu).toHaveCount(0);
      await expect(dropdown.getByRole('button', { name: 'After record actions' })).toBeFocused();
      const stand = fixture.getByRole('button', { name: 'Standalone alignment', exact: true });
      await stand.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await stand.press('ArrowDown');
      const standItem = page.getByRole('menuitem', { name: 'Standalone menu item' });
      await expect(standItem).toBeFocused();
      const standMenu = page.getByRole('menu').filter({ has: standItem });
      if (svelte) await expect(standMenu).not.toHaveAttribute('data-kumo-placement', 'sdk');
      await expect.poll(() => align(standMenu)).toBe(svelte ? 'start' : 'center');
      await page.keyboard.press('Escape');
      await expect(stand).toBeFocused();
      const trappedTrigger = fixture.getByRole('button', { name: 'Trapped alignment' });
      await trappedTrigger.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const trappedMotion = await page.evaluateHandle(() => {
        const properties = new Set();
        const onTransition = event => {
          if (event.target instanceof Element && event.target.matches('[role=menu]')) {
            properties.add(event.propertyName);
          }
        };
        document.addEventListener('transitionrun', onTransition);
        return () => {
          document.removeEventListener('transitionrun', onTransition);
          return [...properties].sort();
        };
      });
      await trappedTrigger.press('ArrowDown');
      const trappedItem = page.getByRole('menuitem', { name: 'Trapped menu item' });
      const trappedMenu = page.getByRole('menu').filter({ has: trappedItem });
      await expect(trappedItem).toBeFocused();
      await expect(trappedMenu).toHaveAttribute('id', await trappedTrigger.getAttribute('aria-controls'));
      await expect.poll(() => align(trappedMenu)).toBe(rootAlignment);
      await expect.poll(() => trappedMenu.evaluate(el => getComputedStyle(el).opacity)).toBe('1');
      await expect.poll(() => trappedMenu.evaluate(el => el.getAnimations().length)).toBe(0);
      const properties = await trappedMotion.evaluate(finish => finish());
      assert.deepEqual(properties, reducedMotion === 'reduce' ? [] : ['opacity', 'scale']);
      if (svelte) {
        await expect(trappedMenu).toHaveAttribute('data-kumo-placement', 'sdk');
        await stand.focus();
        await expect(trappedItem).toBeFocused();
      }
      await page.keyboard.press('Escape');
      await expect(trappedTrigger).toBeFocused();
      if (implementation !== '2.19.1') {
        const numericTrigger = fixture.getByRole('button', { name: 'Numeric offset alignment' });
        await numericTrigger.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await numericTrigger.press('ArrowDown');
        const numericItem = page.getByRole('menuitem', { name: 'Numeric offset menu item' });
        const numericMenu = page.getByRole('menu').filter({ has: numericItem });
        await expect(numericItem).toBeFocused();
        const originalMenu = await numericMenu.elementHandle();
        await expect(numericMenu).toHaveAttribute('id', await numericTrigger.getAttribute('aria-controls'));
        if (svelte) await expect(numericMenu).toHaveAttribute('data-kumo-placement', 'sdk');
        const gap = async () => {
          const [trigger, menu] = await Promise.all([numericTrigger.boundingBox(), numericMenu.boundingBox()]);
          return menu.y - trigger.y - trigger.height;
        };
        await expect.poll(() => numericMenu.evaluate(el => el.getAnimations().length)).toBe(0);
        await expect.poll(async () => Math.abs(await gap() - 19)).toBeLessThan(1);
        const crossGap = async (fraction) => {
          const [trigger, menu] = await Promise.all([numericTrigger.boundingBox(), numericMenu.boundingBox()]);
          return menu.x + menu.width * fraction - trigger.x - trigger.width * fraction;
        };
        await expect.poll(async () => Math.abs(await crossGap(1) + 11)).toBeLessThan(1);
        await fixture.locator('[data-center-menu]').evaluate(button => button.click());
        await expect.poll(async () => Math.abs(await crossGap(0.5) - (svelte ? 0 : 11))).toBeLessThan(1);
        await fixture.locator('[data-start-menu]').evaluate(button => button.click());
        await expect.poll(async () => Math.abs(await crossGap(0) - 13)).toBeLessThan(1);
        await fixture.locator('[data-set-menu-offset]').evaluate(button => button.click());
        await expect.poll(async () => Math.abs(await gap())).toBeLessThan(1);
        await fixture.locator('[data-set-menu-callback]').evaluate(button => button.click());
        await expect.poll(async () => Math.abs(await gap() - 7)).toBeLessThan(1);
        assert.ok(await numericMenu.evaluate((element, original) => element === original, originalMenu));
        await expect(numericItem).toBeFocused();
        await expect(numericMenu).toHaveAttribute('id', await numericTrigger.getAttribute('aria-controls'));
        if (svelte) await expect(numericMenu).toHaveAttribute('data-kumo-placement', 'sdk');
        await page.keyboard.press('Escape');
        await expect(numericTrigger).toBeFocused();
      }
      if (svelte) {
        const callbackTrigger = fixture.getByRole('button', { name: 'Functional offset alignment' });
        await callbackTrigger.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await callbackTrigger.press('ArrowDown');
        const callbackItem = page.getByRole('menuitem', { name: 'Functional offset menu item' });
        const callbackMenu = page.getByRole('menu').filter({ has: callbackItem });
        await expect(callbackItem).toBeFocused();
        await expect(callbackMenu).toHaveAttribute('data-kumo-placement', 'sdk');
        await stand.focus();
        await expect(callbackItem).toBeFocused();
        await expect.poll(async () => {
          const [trigger, menu] = await Promise.all([callbackTrigger.boundingBox(), callbackMenu.boundingBox()]);
          return Math.round(menu.y - trigger.y - trigger.height);
        }).toBe(19);
        await callbackTrigger.evaluate(el => Object.assign(el.style, { position: 'fixed', bottom: '4px' }));
        await expect.poll(() => callbackMenu.getAttribute('data-side')).toBe('top');
        await expect.poll(async () => {
          const [trigger, menu] = await Promise.all([callbackTrigger.boundingBox(), callbackMenu.boundingBox()]);
          return Math.round(trigger.y - menu.y - menu.height);
        }).toBe(6);
        await page.keyboard.press('Escape');
        await expect(callbackTrigger).toBeFocused();
      }

      if (implementation === '2.19.1') {
        assert.deepEqual(errors, []);
        await page.close();
        continue;
      }

      for (const [which, query, option, expected] of [
        ['command-palette', 'Search project commands', 'Open reports', 'Open reports:true'],
        ['palette-compound', 'Filter deployments', 'Deploy beta', 'Deploy beta'],
      ]) {
        const command = page.locator(`[data-case=${which}]`);
        const trigger = command.getByRole('button').first();
        await trigger.click();
        const input = page.getByPlaceholder(query, { exact: true });
        const result = page.getByRole('option', { name: option, exact: true });
        const output = which === 'palette-compound' ? command.locator('[data-picked]') : command.locator('output');
        await input.fill(which === 'palette-compound' ? 'beta' : 'reports');
        await expect(input).toBeFocused();
        if (await input.getAttribute('aria-activedescendant') !== await result.getAttribute('id')) {
          await page.keyboard.press('ArrowDown');
        }
        await expect(input).toHaveAttribute('aria-activedescendant', await result.getAttribute('id'));
        for (const event of [
          { key: 'Escape', isComposing: true },
          { key: 'Escape', keyCode: 229 },
          { key: 'Enter', keyCode: 229 },
          { key: 'Enter', isComposing: true },
        ]) {
          await input.dispatchEvent('keydown', { bubbles: true, cancelable: true, ...event });
          await expect(input).toBeFocused();
          await expect(input).toHaveAttribute('aria-activedescendant', await result.getAttribute('id'));
          // In React 2.20.0 the underlying combobox still picks the highlighted
          // option on synthetic composing Enter without the legacy key code.
          const selected = !svelte && event.key === 'Enter' && event.isComposing;
          await expect(output).toHaveText(selected ? (which === 'palette-compound' ? option : option + ':false') : '');
        }
        await page.keyboard.press(which === 'palette-compound' ? 'Enter' : 'Control+Enter');
        await expect(output).toHaveText(expected);
        await page.keyboard.press('Escape');
        await expect(input).toHaveCount(0);
      }

      const buttonScope = fixture.locator('[data-port-button]');
      for (const [name, description] of [['Unavailable save', 'Team policy'], ['Unavailable link', 'External policy']]) {
        const button = buttonScope.getByRole('button', { name, exact: true });
        await expect(button).toHaveAttribute('aria-disabled', 'true');
        assert.equal(await button.getAttribute('disabled'), null);
        assert.equal(await button.getAttribute('href'), null);
        await button.focus();
        await expect(button).toBeFocused();
        await expect(button).toHaveAccessibleDescription(description);
        await button.hover({ force: true });
        await expect(page.locator('.kumo-tooltip-popup').filter({ hasText: description })).toBeVisible();
        await expect(button).toHaveAccessibleDescription(description);
        const before = new URL(page.url()).hash;
        await page.keyboard.press('Enter');
        await page.keyboard.press('Space');
        await button.click({ force: true });
        await expect(buttonScope.locator('output')).toHaveText('0');
        assert.equal(new URL(page.url()).hash, before);
      }

      const combo = fixture.locator('[data-port-combobox]');
      const chipGroup = combo.locator('[data-kumo-part=trigger-multiple]');
      const combobox = combo.getByRole('combobox');
      await expect(combobox).toHaveAccessibleName('Filter pinned teams');
      await chipGroup.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await combobox.press('ArrowDown');
      const options = page.getByRole('listbox');
      const banana = options.getByRole('option', { name: 'Banana', exact: true });
      await expect(banana).toBeVisible();
      await expect(combobox).toHaveAttribute('aria-controls', await options.getAttribute('id'));
      await expect.poll(async () => {
        const [group, list] = await Promise.all([chipGroup.boundingBox(), options.boundingBox()]);
        return Math.abs(group.x - list.x);
      }).toBeLessThan(1);
      await combobox.fill('ban');
      await expect(options.getByRole('option')).toHaveCount(1);
      await expect(banana).toBeVisible();
      await banana.click();
      await expect(combo.locator('output')).toHaveText('Apple,Banana');
      await expect(combobox).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(options).toHaveCount(0);

      const field = fixture.locator('[data-port-field]');
      const toggle = field.getByRole('switch', { name: 'Send updates' });
      const label = field.locator('label');
      const help = field.getByText('Updates go to your account inbox.', { exact: true });
      await expect(toggle).toHaveAccessibleDescription('Updates go to your account inbox.');
      const [controlBox, labelBox, helpBox] = await Promise.all([toggle.boundingBox(), label.boundingBox(), help.boundingBox()]);
      assert.ok(controlBox.x < labelBox.x && helpBox.y > labelBox.y);
      assert.ok(helpBox.width > labelBox.width);
      await label.click();
      await expect(toggle).toBeChecked();
      await field.getByRole('button', { name: 'Toggle field error' }).click();
      await expect(toggle).toHaveAccessibleDescription('Choose whether to send updates.');

      await fixture.getByRole('button', { name: 'Open wrapping dialog' }).click();
      const dialog = page.getByRole('dialog', { name: title, exact: true });
      await expect(dialog).toHaveAccessibleDescription('Check the project before proceeding.');
      const heading = dialog.getByText(title, { exact: true });
      await expect(heading).toHaveCSS('text-wrap-style', 'pretty');
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);

      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ implementation, reducedMotion, rootAlignment }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
