import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const sample = 'const count = 2;\nconsole.log(count);';
const browser = await chromium.launch();
const reference = new Map();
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
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const scope = page.locator('[data-case=content]');
      const nav = scope.getByRole('navigation', { name: 'Fixture contents', exact: true });
      const intro = nav.getByRole('link', { name: 'Introduction', exact: true });
      const install = nav.getByRole('link', { name: 'Installation', exact: true });
      await expect(nav.getByRole('list')).toHaveCount(2);
      await expect(nav.getByRole('listitem')).toHaveCount(3);
      await expect(nav.getByText('Setup', { exact: true })).toBeVisible();
      await expect(nav.getByRole('link')).toHaveCount(2);
      await expect(intro).toHaveAttribute('aria-current', 'true');
      await expect(install).not.toHaveAttribute('aria-current');
      await intro.focus();
      await page.keyboard.press('Tab');
      await expect(install).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#content-install$/);
      await expect(install).toHaveAttribute('aria-current', 'true');
      await expect(intro).not.toHaveAttribute('aria-current');
      await intro.click();
      await expect(page).toHaveURL(/#content-intro$/);
      await expect(intro).toHaveAttribute('aria-current', 'true');
      await expect(install).not.toHaveAttribute('aria-current');

      for (const name of ['plain', 'block']) {
        const code = scope.locator(`[data-code=${name}]`);
        const pre = code.locator('pre');
        await expect(pre).toBeVisible();
        assert.equal(await pre.textContent(), sample);
        await expect(code.getByRole('button')).toHaveCount(0);
      }
      const highlight = scope.locator('[data-code=highlight]');
      const code = highlight.getByRole('code');
      const highlightedLine = code.locator('.line-highlighted');
      await expect(highlightedLine).toHaveText('console.log(count);');
      await expect(code.locator('.line')).toHaveCount(2);
      assert.equal(await code.textContent(), sample);
      await expect(highlight.locator('.kumo-line-numbers')).toHaveAttribute('aria-hidden', 'true');
      await expect(highlight.locator('.kumo-line-numbers > div')).toHaveCount(2);
      const copy = highlight.getByRole('button', { name: 'Copy', exact: true });
      await copy.focus();
      await expect(copy).toBeFocused();
      const copyWrapper = copy.locator('..');
      await expect(copyWrapper).toHaveCSS('opacity', '0');
      const copyFade = await copyWrapper.evaluateHandle(element => {
        let started = false;
        function track(event) {
          if (event.propertyName !== 'opacity') return;
          started = true;
          element.removeEventListener('transitionrun', track);
        }
        element.addEventListener('transitionrun', track);
        return { get started() { return started; } };
      });
      await copy.hover();
      await expect.poll(() => copyFade.evaluate(state => state.started)).toBe(true);
      await expect(copyWrapper).toHaveCSS('opacity', '1');
      await page.keyboard.press('Enter');
      const copied = highlight.getByRole('button', { name: 'Copied!', exact: true });
      await expect(copied).toBeFocused();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), sample);
      await expect(copy).toBeFocused({ timeout: 5000 });

      const layout = await scope.locator('nav a,pre,.line-highlighted').evaluateAll(elements => elements.map(element => {
        const { width, height } = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return { width, height, padding: style.padding, font: style.fontSize,
          family: style.fontFamily, lineHeight: style.lineHeight, bg: style.backgroundColor };
      }));
      console.log(JSON.stringify({ implementation, reducedMotion, layout }));
      if (implementation === 'upstream') reference.set(reducedMotion, layout);
      else {
        const [introStyle, installStyle, plainStyle, blockStyle, highlightStyle, lineStyle] = reference.get(reducedMotion);
        assert.deepEqual(layout, [
          introStyle, installStyle, plainStyle, blockStyle,
          { ...highlightStyle, width: highlightStyle.width - 12, height: 95, font: '14px', lineHeight: '21px' },
          { ...lineStyle, width: highlightStyle.width - 12, height: 21, padding: '0px 16px',
            font: '14px', lineHeight: '21px', bg: 'rgb(255, 255, 255)' },
        ]);
      }
      const motion = await intro.evaluate(element => element.getAnimations().length);
      assert.equal(motion, 0);
      assert.deepEqual(errors, []);
      await context.close();
    }
  }
} finally {
  await browser.close();
}
