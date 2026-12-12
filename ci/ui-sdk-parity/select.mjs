import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { clickReset } from './reset-button.mjs';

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
      const svelte = implementation === 'svelte';
      if (svelte) await expect(page.locator('main[data-ready=true]')).toBeVisible();

      const form = page.locator('[data-case=select]');
      const trigger = form.getByRole('combobox', { name: 'Deployment region', exact: true });
      const listbox = page.getByRole('listbox');
      const option = name => listbox.getByRole('option', { name, exact: true });
      const east = option('East');
      const middle = option('Middle');
      const blocked = option('Blocked region');
      const west = option('West');
      const values = () => form.evaluate(element => [...new FormData(element)]);
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect(trigger).toHaveText('East');
      assert.deepEqual(await values(), [['region', svelte ? 'kumo-select:0' : 'east']]);

      await trigger.press('Enter');
      await expect(listbox).toHaveCount(1);
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      const id = await trigger.getAttribute('aria-controls');
      assert.ok(id);
      await expect(listbox).toHaveAttribute('id', id);
      await expect(east).toHaveAttribute('aria-selected', 'true');
      await expect(west).toHaveAttribute('aria-selected', 'false');
      await expect(blocked).toBeDisabled();
      const geometry = await listbox.evaluate(element => {
        const { width, height } = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return { width, height, radius: style.borderRadius, duration: style.transitionDuration,
          active: document.activeElement?.textContent.trim() };
      });
      await page.keyboard.press('ArrowDown');
      if (!svelte) {
        await expect(blocked).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(listbox).toBeVisible();
        await page.keyboard.press('ArrowDown');
      }
      const focused = await listbox.evaluate((element, trigger) => ({
        actual: document.activeElement === trigger ? 'trigger' : document.activeElement?.textContent.trim(),
        active: document.getElementById(trigger.getAttribute('aria-activedescendant'))?.textContent.trim(),
      }), await trigger.elementHandle());
      assert.equal(geometry.active, 'East');
      assert.equal(geometry.duration, '0s');
      assert.equal(geometry.height, svelte ? 144 : 132);
      assert.equal(geometry.radius, svelte ? '8px' : '0px');
      assert.ok(Math.abs(geometry.width - (svelte ? 360 : 124.09375)) <= 1);
      assert.deepEqual(focused, svelte ? { actual: 'trigger', active: 'Middle' } : { actual: 'Middle', active: undefined });
      await page.keyboard.press('Enter');
      await expect(listbox).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveText('Middle');
      assert.deepEqual(await values(), [['region', svelte ? 'kumo-select:2' : 'middle']]);

      await trigger.click();
      await expect(middle).toHaveAttribute('aria-selected', 'true');
      await west.click();
      await expect(trigger).toHaveText('West');
      assert.deepEqual(await values(), [['region', svelte ? 'kumo-select:3' : 'west']]);
      await trigger.press('Enter');
      await expect(west).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('Escape');
      await expect(listbox).toHaveCount(0);
      await expect(trigger).toBeFocused();

      const controls = [[trigger, 'false']];
      const current = [['region', svelte ? 'kumo-select:3' : 'west']];
      await clickReset(form, { cancel: true, controls, value: 'west', data: current, attribute: 'aria-expanded' });
      await clickReset(form, { cancel: false, controls, value: 'west', data: current, attribute: 'aria-expanded' });
      await expect(trigger).toHaveText('West');
      const scripted = await form.evaluate(async element => {
        element.reset();
        const immediate = [...new FormData(element)];
        await new Promise(requestAnimationFrame);
        return [immediate, [...new FormData(element)]];
      });
      assert.deepEqual(scripted, [current, current]);
      const collision = page.locator('[data-case=select-collision]');
      // Keep the viewport-edge placement local to this suite so the shared
      // fixture does not cover another component's pointer targets.
      await collision.evaluate(form => {
        Object.assign(form.style, { position: 'fixed', bottom: '12px', right: '4px', width: '160px', zIndex: '1' });
        Object.assign(form.querySelector('button[type=reset]').style,
          { position: 'absolute', right: '100%', bottom: '0', whiteSpace: 'nowrap' });
      });
      const flipping = collision.getByRole('combobox', { name: 'Flipping deployment region' });
      if (svelte) await expect(flipping).toHaveAttribute('data-slot', 'select-trigger');
      await flipping.press('Enter');
      await expect(listbox).toHaveAttribute('id', await flipping.getAttribute('aria-controls'));
      const placement = async () => {
        const [popup, anchor, viewportRight] = await Promise.all([
          listbox.evaluate(element => element.closest('[data-side]').getBoundingClientRect().toJSON()),
          flipping.boundingBox(),
          page.evaluate(() => document.documentElement.clientWidth),
        ]);
        return [Math.round(anchor.y - popup.bottom), Math.round(viewportRight - popup.right)];
      };
      await expect.poll(placement).toEqual([4, 24]);
      await expect(listbox.getByRole('option', { name: 'East', exact: true })).toHaveAttribute('aria-selected', 'true');
      if (svelte) {
        await page.keyboard.press('ArrowUp');
        await expect(flipping).toHaveAttribute('aria-activedescendant',
          await listbox.getByRole('option', { name: 'West', exact: true }).getAttribute('id'));
        await page.keyboard.press('ArrowDown');
        await expect(flipping).toHaveAttribute('aria-activedescendant',
          await listbox.getByRole('option', { name: 'East', exact: true }).getAttribute('id'));
      }
      await listbox.getByRole('option', { name: 'West', exact: true }).click();
      await expect(flipping).toBeFocused();
      await expect(flipping).toHaveText('West');
      const collisionData = [['region', svelte ? 'kumo-select:3' : 'west']];
      for (const cancel of [false, true]) {
        await clickReset(collision, {
          cancel, buttonName: 'Reset placement', controls: [[flipping, 'false']],
          attribute: 'aria-expanded', value: 'west', data: collisionData,
        });
      }
      const fixedSide = collision.getByRole('combobox', { name: 'Fixed side deployment region' });
      if (svelte) await expect(fixedSide).not.toHaveAttribute('data-slot', 'select-trigger');
      await fixedSide.press('Enter');
      await expect(listbox).toHaveAttribute('id', await fixedSide.getAttribute('aria-controls'));
      await expect.poll(async () => listbox.evaluate(element => element.closest('[data-side]').getAttribute('data-side')))
        .toBe('bottom');
      await page.keyboard.press('Escape');
      await expect(fixedSide).toBeFocused();
      await collision.evaluate(form => {
        form.removeAttribute('style');
        form.querySelector('button[type=reset]').removeAttribute('style');
      });

      const controlled = page.locator('[data-case=select-controlled-open]');
      const controlledTrigger = controlled.getByRole('combobox', { name: 'Controlled deployment region' });
      const toggle = controlled.getByRole('button', { name: 'Toggle controlled list' });
      const openValue = controlled.locator('[data-select-open]');
      const openChanges = controlled.locator('[data-select-change]');
      const openCompletions = controlled.locator('[data-select-complete]');
      if (svelte) await expect(controlledTrigger).not.toHaveAttribute('data-slot', 'select-trigger');
      await toggle.click();
      await expect(openValue).toHaveText('true');
      await expect(controlledTrigger).toHaveAttribute('aria-expanded', 'true');
      await expect(listbox).toHaveAttribute('id', await controlledTrigger.getAttribute('aria-controls'));
      await expect(openChanges).toBeEmpty();
      await expect(openCompletions).toHaveText('true');
      await expect(svelte ? toggle : listbox.getByRole('option', { name: 'East', exact: true })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(toggle).toBeFocused();
      await expect(listbox).toHaveCount(0);
      await expect(openValue).toHaveText('false');
      await expect(openChanges).toHaveText('false');
      await expect(openCompletions).toHaveText('true,false');
      await controlledTrigger.press('Enter');
      await expect(openValue).toHaveText('true');
      await expect(openChanges).toHaveText('false,true');
      await expect(openCompletions).toHaveText('true,false,true');
      await listbox.getByRole('option', { name: 'West', exact: true }).click();
      await expect(controlledTrigger).toBeFocused();
      await expect(controlledTrigger).toHaveText('West');
      await expect(openValue).toHaveText('false');
      await expect(openChanges).toHaveText('false,true,false');
      await expect(openCompletions).toHaveText('true,false,true,false');

      const events = page.locator('[data-case=select-open-events]');
      const eventTrigger = events.getByRole('combobox', { name: 'Deployment region with events' });
      const changes = events.locator('[data-select-change]');
      const completions = events.locator('[data-select-complete]');
      if (svelte) await expect(eventTrigger).toHaveAttribute('data-slot', 'select-trigger');
      await eventTrigger.press('Enter');
      await expect(listbox).toHaveAttribute('id', await eventTrigger.getAttribute('aria-controls'));
      await expect(changes).toHaveText('true');
      await expect(completions).toHaveText('true');
      await page.keyboard.press('Escape');
      await expect(eventTrigger).toBeFocused();
      await expect(listbox).toHaveCount(0);
      await expect(changes).toHaveText('true,false');
      await expect(completions).toHaveText('true,false');
      await eventTrigger.click();
      await listbox.getByRole('option', { name: 'West', exact: true }).click();
      await expect(eventTrigger).toBeFocused();
      await expect(eventTrigger).toHaveText('West');
      await expect(changes).toHaveText('true,false,true,false');
      await expect(completions).toHaveText('true,false,true,false');

      const custom = page.locator('[data-case=select-custom-trigger]');
      const customTrigger = custom.getByRole('combobox', { name: 'Custom deployment region', exact: true });
      await expect(customTrigger).toHaveAttribute('data-custom-region', '');
      if (svelte) await expect(customTrigger).toHaveAttribute('data-slot', 'select-trigger');
      await expect(customTrigger).toContainText('East');
      const anchor = page.locator('[data-select-custom-anchor]');
      await anchor.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await expect(anchor).toBeInViewport();
      await customTrigger.press('Enter');
      await expect(customTrigger).toHaveAttribute('aria-expanded', 'true');
      const customListbox = page.locator('[data-select-custom-portal]').getByRole('listbox');
      await expect(customListbox).toHaveAttribute('id', await customTrigger.getAttribute('aria-controls'));
      await expect.poll(async () => {
        const [popupRect, anchorRect] = await Promise.all([
          customListbox.evaluate(element => element.closest('[data-side]').getBoundingClientRect().toJSON()),
          anchor.boundingBox(),
        ]);
        return [Math.round(popupRect.x - anchorRect.x), Math.round(popupRect.y - anchorRect.y - anchorRect.height)];
      }).toEqual([0, svelte ? 4 : 5]);
      await customListbox.getByRole('option', { name: 'Middle', exact: true }).click();
      await expect(customTrigger).toContainText('Middle');
      await expect(customTrigger).toBeFocused();
      await expect(custom.locator('output')).toHaveText('middle');
      const customValues = [['region', svelte ? 'kumo-select:2' : 'middle']];
      assert.deepEqual(await custom.evaluate(el => [...new FormData(el)]), customValues);
      await clickReset(custom, {
        cancel: true, controls: [[customTrigger, 'false']], attribute: 'aria-expanded',
        value: 'middle', data: customValues,
      });

      const multi = page.locator('[data-case=select-multiple]');
      const multiTrigger = multi.getByRole('combobox', { name: 'Enabled regions', exact: true });
      const requiredValid = () => multi.evaluate(element => element.checkValidity());
      assert.equal(await requiredValid(), false);
      await multiTrigger.click();
      await expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
      await east.click();
      await expect(east).toHaveAttribute('aria-selected', 'true');
      await west.click();
      await expect(west).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('Escape');
      await expect(listbox).toHaveCount(0);
      assert.equal(await requiredValid(), true);
      assert.deepEqual(await multi.evaluate(element => new FormData(element).getAll('regions')),
        svelte ? ['kumo-select:0', 'kumo-select:3'] : ['east', 'west']);
      const virtual = page.locator('[data-case=select-virtual-anchor]');
      const virtualTrigger = virtual.getByRole('combobox', { name: 'Virtual deployment region' });
      if (svelte) await expect(virtualTrigger).toHaveAttribute('data-slot', 'select-trigger');
      await anchor.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await virtualTrigger.press('Enter');
      await expect(customListbox).toHaveAttribute('id', await virtualTrigger.getAttribute('aria-controls'));
      const dx = async () => {
        const [popupRect, anchorRect] = await Promise.all([customListbox.boundingBox(), anchor.boundingBox()]);
        return Math.round(popupRect.x - anchorRect.x);
      };
      await expect.poll(dx).toBe(48);
      if (svelte) {
        await anchor.evaluate(element => { element.style.marginLeft = '62px'; });
        await expect.poll(dx).toBe(48);
      }
      await customListbox.getByRole('option', { name: 'West', exact: true }).click();
      await expect(virtualTrigger).toBeFocused();
      await expect(virtualTrigger).toHaveText('West');
      assert.deepEqual(await virtual.evaluate(el => [...new FormData(el)]), [['region', svelte ? 'kumo-select:3' : 'west']]);

      const selector = page.locator('[data-case=select-selector]');
      const selectorTrigger = selector.getByRole('combobox', { name: 'Selector deployment region' });
      const selectorAnchor = page.locator('#selector-region-anchor');
      const firstPortal = page.locator('#selector-region-first');
      const secondPortal = page.locator('#selector-region-second');
      if (svelte) await expect(selectorTrigger).toHaveAttribute('data-slot', 'select-trigger');
      await selectorAnchor.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await selectorTrigger.press('Enter');
      await expect(firstPortal.getByRole('listbox')).toHaveAttribute('id', await selectorTrigger.getAttribute('aria-controls'));
      await expect.poll(async () => {
        const popup = await firstPortal.getByRole('listbox').boundingBox();
        const target = await selectorAnchor.boundingBox();
        return Math.round(popup.x - target.x);
      }).toBe(0);
      await selector.getByRole('button', { name: 'Move selector portal' }).evaluate(el => el.click());
      await expect(firstPortal.getByRole('listbox')).toHaveCount(0);
      await expect(secondPortal.getByRole('listbox')).toHaveAttribute('id', await selectorTrigger.getAttribute('aria-controls'));
      await expect(page.getByRole('listbox')).toHaveCount(1);
      await secondPortal.getByRole('option', { name: 'West', exact: true }).click();
      await expect(selectorTrigger).toBeFocused();
      await expect(selectorTrigger).toHaveText('West');
      const selectorData = [['region', svelte ? 'kumo-select:3' : 'west']];
      assert.deepEqual(await selector.evaluate(el => [...new FormData(el)]), selectorData);

      if (svelte) {
        const stock = page.locator('[data-case=select-stock]');
        const stockTrigger = stock.getByRole('combobox', { name: 'Stock deployment region', exact: true });
        await stockTrigger.press('Enter');
        await expect(listbox).toBeVisible();
        await page.keyboard.press('ArrowDown');
        const sdkFocus = await listbox.evaluate((element, trigger) => ({
          active: document.activeElement === trigger ? 'trigger' : document.activeElement?.textContent.trim(),
          descendant: document.getElementById(trigger.getAttribute('aria-activedescendant'))?.textContent.trim(),
        }), await stockTrigger.elementHandle());
        await page.keyboard.press('Enter');
        await expect(listbox).toHaveCount(0);
        const stockReset = stock.getByRole('button', { name: 'Reset controls', exact: true });
        await stockReset.click();
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const stockData = await stock.evaluate(element => [...new FormData(element)]);
        const stockScripted = await stock.evaluate(element => {
          element.reset();
          return [...new FormData(element)];
        });
        assert.deepEqual(sdkFocus, { active: 'Middle', descendant: undefined });
        assert.deepEqual(stockData, [['region', 'middle']]);
        assert.deepEqual(stockScripted, [['region', '']]);
      }
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ implementation, reducedMotion, geometry, focused, scripted }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
