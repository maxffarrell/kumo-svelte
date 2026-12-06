import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const implementations = [
  ['upstream', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
  ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
];
const browser = await chromium.launch();
const reference = new Map();
try {
  for (const [implementation, url] of implementations) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ viewport: { width: 760, height: 900 }, reducedMotion });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const scope = page.locator('[data-case=tooltip]');
      const button = (name) => scope.getByRole('button', { name, exact: true });
      const trigger = button('Save draft');
      const disabled = button('Unavailable hint');
      const before = button('Before tooltip');
      const after = button('After tooltip');
      const popup = page.locator('.kumo-tooltip-popup');
      const describe = async () => {
        assert.equal(await popup.getAttribute('role'), null);
        await expect(page.getByRole('tooltip')).toHaveCount(0);
        if (implementation === 'svelte') {
          const id = await popup.getAttribute('id');
          assert.ok(id);
          await expect(trigger).toHaveAttribute('aria-describedby', id);
          await expect(trigger).toHaveAccessibleDescription('Save your changes');
        } else {
          assert.equal(await trigger.getAttribute('aria-describedby'), null);
          await expect(trigger).toHaveAccessibleDescription('');
        }
      };

      await expect(trigger).toBeVisible();
      await expect(popup).toBeHidden();
      assert.equal(await trigger.getAttribute('aria-describedby'), null);
      await expect(disabled).toHaveAttribute('tabindex', '-1');
      await disabled.hover();
      await expect(popup).toBeHidden();
      await page.evaluate(() => {
        document.documentElement.dataset.tooltipTransitions = '';
        for (const eventType of ['transitionrun', 'transitionend']) {
          document.addEventListener(eventType, event => {
            if (event.target.matches('.kumo-tooltip-popup') && event.propertyName === 'opacity') {
              document.documentElement.dataset.tooltipTransitions += `${eventType}:${getComputedStyle(event.target).opacity};`;
            }
          });
        }
      });
      const animation = page.locator('html');
      await before.focus();
      await trigger.hover();
      await expect(before).toBeFocused();
      await expect(popup).toBeHidden();
      await expect(popup).toHaveText('Save your changes');
      await expect(popup).toBeVisible();
      await describe();
      const hasMotion = implementation === 'upstream' || reducedMotion === 'no-preference';
      if (hasMotion) await expect(animation).toHaveAttribute('data-tooltip-transitions', /^transitionrun:0;transitionend:1;/);
      else await expect(animation).toHaveAttribute('data-tooltip-transitions', '');
      await expect(popup).toHaveAttribute('data-side', 'top');
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      const visual = await popup.evaluate(el => {
        const { width, height } = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return { width, height, color: s.color, background: s.backgroundColor, duration: s.transitionDuration,
          easing: s.transitionTimingFunction, opacity: s.opacity, arrow: el.querySelector('svg').getBoundingClientRect().width };
      });
      const { width, ...style } = visual;
      if (implementation === 'upstream') reference.set(reducedMotion, visual);
      else {
        const { width: referenceWidth, ...referenceStyle } = reference.get(reducedMotion);
        assert.ok(Math.abs(width - referenceWidth) < 1, `popup widths: Svelte ${width}px, React ${referenceWidth}px`);
        assert.deepEqual(style, referenceStyle);
      }
      await expect(popup).toHaveCSS('transition-property', hasMotion ? 'transform, scale, opacity' : 'none');
      const [triggerBox, popupBox] = await Promise.all([trigger.boundingBox(), popup.boundingBox()]);
      assert.ok(Math.abs(triggerBox.y - popupBox.y - popupBox.height - 10) < 1);

      await popup.evaluate(el => {
        el.addEventListener('transitionrun', event => {
          if (event.propertyName !== 'opacity') return;
          const sample = () => {
            if (!el.isConnected) return;
            const opacity = Number(getComputedStyle(el).opacity);
            if (opacity > 0 && opacity < 0.8) document.documentElement.dataset.tooltipExit = 'fading';
            else requestAnimationFrame(sample);
          };
          requestAnimationFrame(sample);
        });
      });
      await page.mouse.move(0, 0);
      await expect(popup).toBeHidden();
      if (hasMotion) await expect(animation).toHaveAttribute('data-tooltip-exit', 'fading');
      else await expect(animation).toHaveAttribute('data-tooltip-transitions', '');
      await page.keyboard.press('Tab');
      await expect(trigger).toBeFocused();
      await expect(popup).toBeVisible();
      await describe();
      await page.keyboard.press('Escape');
      await expect(popup).toBeHidden();
      await expect(trigger).toBeFocused();
      assert.equal(await trigger.getAttribute('aria-describedby'), null);
      await page.keyboard.press('Tab');
      await expect(after).toBeFocused();
      if (implementation === 'svelte') {
        const disabledByProvider = button('Provider-disabled hint');
        await disabledByProvider.hover();
        await page.keyboard.press('Tab');
        await expect(disabledByProvider).toBeFocused();
        await expect(popup).toBeHidden();
        assert.equal(await disabledByProvider.getAttribute('aria-describedby'), null);

        // Negative control: a stock SDK tooltip inside the same provider
        // opens and describes its trigger even though that scope is disabled.
        const stock = button('Stock SDK hint');
        await expect(stock).toHaveAccessibleDescription('SDK description');
        await stock.hover();
        const sdkTip = page.getByRole('tooltip', { name: 'SDK description', exact: true });
        await expect(sdkTip).toBeVisible();
        await expect(stock).toHaveAttribute('aria-describedby', await sdkTip.getAttribute('id'));
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
  console.log('Tooltip baseline: hover, keyboard, focus, provider-disabled behavior, live descriptions, geometry, and motion.');
} finally {
  await browser.close();
}
