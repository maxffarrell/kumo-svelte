import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch();
const references = new Map();
try {
  for (const [implementation, url] of [
    ['upstream', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
    ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
  ]) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'], reducedMotion });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      const svelte = implementation === 'svelte';
      if (svelte) await expect(page.locator('main[data-ready=true]')).toBeVisible();

      const form = page.locator('[data-case=tags]');
      const editor = form.getByRole('textbox', { name: 'Regions', exact: true });
      const locked = form.getByRole('textbox', { name: 'Locked regions', exact: true });
      const remove = name => form.getByRole('button', { name: `Remove ${name}`, exact: true });
      const values = () => form.evaluate(element => new FormData(element).getAll('region'));
      const valid = () => form.evaluate(element => element.checkValidity());
      await expect(editor).toHaveAccessibleDescription('Choose supported regions');
      await expect(locked).not.toBeEditable();
      await expect(remove('saved')).toBeDisabled();
      assert.deepEqual(await values(), ['east']);
      assert.equal(await valid(), true);
      await remove('east').click();
      assert.deepEqual(await values(), []);
      assert.equal(await valid(), false);

      await editor.fill('north');
      await editor.press(',');
      await expect(remove('north')).toBeVisible();
      await expect(editor).toBeFocused();
      await expect(editor).toHaveValue('');
      assert.equal(await valid(), true);
      await editor.fill('west');
      await editor.press('Tab');
      await expect(editor).toBeFocused();
      await expect(remove('west')).toBeVisible();

      await editor.fill('bad');
      await editor.press('Enter');
      await expect(editor).toHaveAttribute('aria-invalid', 'true');
      await expect(editor).toHaveAccessibleDescription('"bad" is not valid.');
      assert.deepEqual(await values(), ['north', 'west']);
      await editor.fill('');
      await expect(editor).not.toHaveAttribute('aria-invalid', 'true');
      await page.evaluate(() => navigator.clipboard.writeText('south, east'));
      await editor.press(process.platform === 'darwin' ? 'Meta+v' : 'Control+v');
      await expect(remove('south')).toBeVisible();
      await expect(editor).toHaveValue('east');
      await expect(editor).toHaveAccessibleDescription('Limit of 3 tags reached.');
      assert.deepEqual(await values(), ['north', 'west', 'south']);
      await editor.fill('');
      await editor.press('Backspace');
      await expect(remove('south')).toHaveCount(0);
      assert.deepEqual(await values(), ['north', 'west']);
      await expect(editor).toBeFocused();

      const geometry = await editor.evaluate(element => {
        const p = element.parentElement;
        return [p, ...p.querySelectorAll('button'), element].map(item => {
          const { width, height } = item.getBoundingClientRect();
          const style = getComputedStyle(item);
          return { width, height, radius: style.borderRadius, font: style.fontSize };
        });
      });
      const motion = await editor.evaluate(element => element.parentElement.getAnimations().length);
      assert.equal(motion, 0);
      console.log(JSON.stringify({ implementation, reducedMotion, geometry }));
      if (!svelte) references.set(reducedMotion, geometry);
      else {
        for (const [index, { width, ...style }] of geometry.entries()) {
          const { width: expectedWidth, ...expectedStyle } = references.get(reducedMotion)[index];
          assert.ok(Math.abs(width - expectedWidth) <= (index === 3 ? 2 : 0));
          assert.deepEqual(style, expectedStyle);
        }
        const stock = page.getByRole('textbox', { name: 'Stock token editor', exact: true });
        await expect(stock).toHaveAttribute('contenteditable', 'true');
        assert.equal(await stock.evaluate(element => element.tagName), 'DIV');
        assert.equal(await editor.evaluate(element => element.tagName), 'INPUT');
      }
      assert.deepEqual(errors, []);
      await context.close();
    }
  }
} finally {
  await browser.close();
}
