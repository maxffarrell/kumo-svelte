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
      const fixture = page.locator('[data-case=command-palette]');
      const opener = fixture.getByRole('button', { name: 'Open project commands', exact: true });
      const input = page.getByPlaceholder('Search project commands', { exact: true });
      const dialog = page.getByRole('dialog').filter({ has: input });
      const value = fixture.locator('output');
      const watchMotion = () => page.evaluateHandle(() => {
        const properties = new Set();
        const listener = (event) => {
          const node = event.target;
          if (node instanceof Element && node.matches('[role=dialog]') &&
              node.querySelector('[placeholder="Search project commands"]')) properties.add(event.propertyName);
        };
        document.addEventListener('transitionrun', listener);
        return {
          finish() {
            document.removeEventListener('transitionrun', listener);
            return [...properties].sort();
          },
        };
      });
      const opening = await watchMotion();
      await opener.click();
      await expect(input).toBeFocused();
      const name = svelte ? 'Command menu' : 'Search project commands';
      await expect(dialog.getByRole('combobox', { name, exact: true })).toBeFocused();
      await expect(input).toHaveAttribute('aria-expanded', 'true');
      await expect(page.getByRole('option', { name: 'Disabled command', exact: true })).toBeDisabled();
      await input.fill('reports');
      const report = page.getByRole('option', { name: 'Open reports', exact: true });
      await expect(report).toBeVisible();
      await expect(page.getByRole('option', { name: 'Open settings', exact: true })).toHaveCount(0);
      const active = async () => input.evaluate(element =>
        document.getElementById(element.getAttribute('aria-activedescendant'))?.textContent.trim());
      if (await active() !== 'Open reports') await page.keyboard.press('ArrowDown');
      await expect.poll(active).toBe('Open reports');
      if (svelte) await expect(report).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('Control+Enter');
      await expect(value).toHaveText('Open reports:true');
      await expect(input).toBeFocused();
      await expect.poll(() => dialog.evaluate(element => getComputedStyle(element).opacity)).toBe('1');
      await expect.poll(() => dialog.evaluate(element => element.getAnimations().length)).toBe(0);
      const panel = await dialog.boundingBox();
      assert.equal(panel.width, 672);
      assert.ok(Math.abs(panel.height - 94) <= 2, JSON.stringify(panel));
      const openProperties = await opening.evaluate(handle => handle.finish());
      assert.deepEqual(openProperties, svelte && reducedMotion === 'reduce' ? [] : ['opacity', 'scale']);
      const panelElement = await dialog.elementHandle();
      const closing = await watchMotion();
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect.poll(() => panelElement.evaluate(element => element.isConnected)).toBe(false);
      const closeProperties = await closing.evaluate(handle => handle.finish());
      assert.deepEqual(closeProperties, svelte && reducedMotion === 'reduce' ? [] : ['opacity', 'scale']);
      if (svelte) {
        await expect(opener).toBeFocused();
        const custom = page.locator('[data-case=palette-dialog]');
        const launch = custom.getByRole('button', { name: 'Open custom commands', exact: true });
        await launch.click();
        const customDialog = custom.locator('#palette-target').getByRole('dialog', { name: 'Custom project dialog' });
        await expect(customDialog.getByRole('textbox', { name: 'Custom search' })).toBeFocused();
        await page.mouse.click(10, 10);
        await expect(custom.locator('output')).toHaveText('1');
        await expect(customDialog).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(customDialog).toHaveCount(0);
        await expect(launch).toBeFocused();

        const decorated = page.locator('[data-case=palette-input-attributes]');
        const decoratedLaunch = decorated.getByRole('button', { name: 'Open decorated commands', exact: true });
        await decoratedLaunch.click();
        const decoratedInput = page.getByRole('combobox', { name: 'Find a project command', exact: true });
        await expect(decoratedInput).toBeFocused();
        await expect(decoratedInput).toHaveAccessibleDescription('Filter the project commands.');
        await expect(decoratedInput).toHaveAttribute('placeholder', 'Filter commands');
        await expect(decoratedInput).toHaveAttribute('data-project-search', 'custom');
        await expect(decoratedInput).toHaveAttribute('data-slot', 'command-input');
        await expect(decoratedInput).toHaveAttribute('autocomplete', 'organization');
        await expect(decoratedInput).toHaveAttribute('inputmode', 'search');
        await expect(decoratedInput).toHaveAttribute('enterkeyhint', 'search');
        await expect(decoratedInput).toHaveAttribute('spellcheck', 'false');
        await expect(decoratedInput).toHaveAttribute('maxlength', '12');
        const commandForm = decorated.locator('form');
        const inputForm = () => commandForm.evaluate(el => ({
          valid: el.checkValidity(), fields: [...new FormData(el)],
        }));
        assert.deepEqual(await inputForm(), { valid: false, fields: [['command', '']] });
        await decoratedInput.fill('re');
        assert.deepEqual(await inputForm(), { valid: false, fields: [['command', 're']] });
        await decoratedInput.fill('reports');
        assert.deepEqual(await inputForm(), { valid: true, fields: [['command', 'reports']] });
        await page.getByRole('option', { name: 'Open reports', exact: true }).click();
        await expect(decorated.locator('output')).toHaveText('Open reports');
        await decoratedInput.press('Escape');
        await expect(decoratedInput).toHaveCount(0);
        await expect(decoratedLaunch).toBeFocused();
      } else assert.equal(await page.evaluate(() => document.activeElement === document.body), true);
      await opener.click();
      await input.fill('no matching command');
      await expect(dialog.getByText('No results found.', { exact: true })).toBeVisible();
      await expect(dialog.getByRole('option')).toHaveCount(0);
      await input.fill('settings');
      await page.getByRole('option', { name: 'Open settings', exact: true }).click();
      await expect(value).toHaveText('Open settings:false');
      await page.mouse.click(10, 10);
      await expect(dialog).toHaveCount(0);
      console.log(JSON.stringify({ implementation, reducedMotion, width: panel.width, height: panel.height, openProperties, closeProperties }));
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
