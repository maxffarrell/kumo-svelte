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
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      for (const [family, label, placeholder, description] of [
        ['autocomplete', 'Project search', 'Type a project', 'Search terms'],
        ['combobox', 'Team selection', 'Find a team', 'Choose a team'],
      ]) {
        const scope = page.locator(`[data-case=${family}]`);
        const input = scope.getByRole('combobox', { name: label, exact: true });
        await expect(input).toHaveAttribute('placeholder', placeholder);
        await expect(input).toHaveAccessibleDescription(description);
        const value = scope.locator('output');
        await expect(input).toBeVisible();
        const fieldLabel = scope.locator('label').filter({ hasText: label });
        await fieldLabel.click();
        await expect(input).toBeFocused();
        await input.fill('Ap');
        const apple = page.getByRole('option', { name: 'Apple', exact: true });
        const apricot = page.getByRole('option', { name: 'Apricot', exact: true });
        await expect(apple).toBeVisible();
        await expect(apricot).toBeVisible();
        await expect(page.getByRole('option', { name: 'Banana', exact: true })).toHaveCount(0);
        await expect(input).toBeFocused();
        const active = () => input.evaluate(element =>
          document.getElementById(element.getAttribute('aria-activedescendant'))?.textContent.trim());
        let highlighted = await active();
        for (let step = 0; step < 4 && highlighted !== 'Apricot'; step++) {
          await page.keyboard.press('ArrowDown');
          highlighted = await active();
        }
        assert.equal(highlighted, 'Apricot');
        await expect(input).toBeFocused();
        await expect(input).toHaveAttribute('aria-expanded', 'true');
        const relationships = await input.evaluate(element => {
          const list = document.getElementById(element.getAttribute('aria-controls'));
          const option = document.getElementById(element.getAttribute('aria-activedescendant'));
          return { controls: list?.getAttribute('role'), option: option?.getAttribute('role') };
        });
        assert.deepEqual(relationships, { controls: 'listbox', option: 'option' });
        await page.keyboard.press('Enter');
        await expect(value).toHaveText('Apricot');
        await expect(input).toHaveValue('Apricot');
        await expect(input).toBeFocused();
        await input.fill('Ba');
        const banana = page.getByRole('option', { name: 'Banana', exact: true });
        await expect(banana).toBeVisible();
        const box = await input.boundingBox();
        const geometry = await banana.evaluate(option => {
          const popup = option.closest('[role=listbox]');
          const { width, height } = popup.getBoundingClientRect();
          return {
            width, height,
            radius: getComputedStyle(popup).borderRadius,
            active: popup.getAnimations().map(animation => animation.transitionProperty ?? animation.animationName),
          };
        });
        const transition = await input.evaluate(element => getComputedStyle(element).transitionDuration);
        assert.deepEqual([box.width, box.height, transition], [320, 36, '0s']);
        await page.keyboard.press('Escape');
        await expect(banana).toHaveCount(0);
        await expect(input).toBeFocused();
        const expected = family === 'autocomplete' ? 'Ba' : 'Apricot';
        await expect(input).toHaveValue(expected);
        await expect(value).toHaveText(expected);
        assert.deepEqual(geometry, implementation === 'svelte'
          ? { width: 320, height: 45, radius: '8px', active: [] }
          : { width: 320, height: 33, radius: '0px', active: [] });
        await input.fill('');
        await input.fill('Ba');
        await banana.click();
        await expect(value).toHaveText('Banana');
        await expect(input).toHaveValue('Banana');
        console.log(JSON.stringify({ implementation, reducedMotion, family, geometry }));
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
