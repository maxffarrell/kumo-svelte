import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch();
try {
  for (const [implementation, url] of [
    ['upstream', process.env.KUMO_REACT_220_URL ?? 'http://127.0.0.1:4190/'],
    ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
  ]) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ reducedMotion });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url, { timeout: 60000 });
      const svelte = implementation === 'svelte';
      if (svelte) await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const fixture = page.locator('[data-case=tooltip-placement]');
      for (const side of ['top', 'right', 'bottom', 'left']) {
        const trigger = fixture.getByRole('button', { name: 'Hint ' + side });
        const popup = page.locator('.kumo-tooltip-popup').filter({ hasText: 'Place ' + side });
        await trigger.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await trigger.hover();
        await expect(popup).toHaveAttribute('data-side', side);
        await expect.poll(() => popup.evaluate(el => el.getAnimations().length)).toBe(0);
        if (svelte) {
          await expect(popup).toHaveAttribute('data-kumo-placement', 'sdk');
          await expect(trigger).toHaveAccessibleDescription('Place ' + side);
        }
        await expect.poll(async () => {
          const [anchor, hint] = await Promise.all([trigger.boundingBox(), popup.boundingBox()]);
          const gap = {
            top: anchor.y - hint.y - hint.height,
            right: hint.x - anchor.x - anchor.width,
            bottom: hint.y - anchor.y - anchor.height,
            left: anchor.x - hint.x - hint.width,
          };
          return Math.abs(gap[side] - 10);
        }).toBeLessThan(1);
        const portaled = await popup.evaluate(el => Boolean(el.closest('[data-tooltip-placement-target]')));
        assert.equal(portaled, side === 'right' || side === 'left');
        const expectedArrowWidth = side === 'left' || side === 'right' ? 10 : 20;
        await expect.poll(async () => {
          const arrow = await popup.locator('svg').boundingBox();
          return Math.abs(arrow.width - expectedArrowWidth);
        }).toBeLessThan(1);
        const box = await popup.boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
        await expect(popup).toBeVisible();
        await page.mouse.move(0, 0);
        await expect(popup).toBeHidden();
      }

      const atTop = fixture.getByRole('button', { name: 'Hint top' });
      await atTop.evaluate(el => Object.assign(el.style, { position: 'fixed', top: '2px', left: '280px' }));
      await atTop.hover();
      const flipped = page.locator('.kumo-tooltip-popup').filter({ hasText: 'Place top' });
      await expect(flipped).toHaveAttribute('data-side', 'bottom');
      if (svelte) await expect(atTop).toHaveAccessibleDescription('Place top');
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ implementation, reducedMotion, sides: 4, edgeFlip: true }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
