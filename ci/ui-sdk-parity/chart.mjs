import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch();
const reference = new Map();
try {
  for (const [implementation, url] of [
    ['upstream', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
    ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
  ]) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ reducedMotion, deviceScaleFactor: 1 });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      const svelte = implementation === 'svelte';
      if (svelte) await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const fixture = page.locator('[data-case=chart]');
      const chart = fixture.getByRole('img', { name: 'Requests in London and Paris', exact: true });
      const canvas = fixture.locator('canvas');
      const increase = fixture.getByRole('button', { name: 'Increase requests', exact: true });
      const narrow = fixture.getByRole('button', { name: 'Narrow chart', exact: true });
      const removeName = fixture.getByRole('button', { name: 'Remove chart name', exact: true });
      const dark = fixture.getByRole('button', { name: 'Dark chart', exact: true });
      const value = fixture.getByRole('status');

      await expect(chart).toBeVisible();
      assert.equal(await chart.ariaSnapshot(), '- img "Requests in London and Paris"');
      await chart.focus();
      await expect(chart).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(increase).toBeFocused();
      const initialBox = await canvas.boundingBox();
      assert.deepEqual([initialBox.width, initialBox.height], [360, 180]);
      // Svelte paints off-screen charts without animation, then reinitializes them at first intersection.
      await chart.scrollIntoViewIfNeeded();
      await chart.evaluate(element => new Promise(resolve => {
        const observer = new IntersectionObserver(([entry]) => {
          if (entry.intersectionRatio < 0.1) return;
          observer.disconnect();
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        }, { threshold: 0.1 });
        observer.observe(element);
      }));

      const readColor = () => canvas.evaluate(element =>
        Array.from(element.getContext('2d').getImageData(90, 150, 1, 1).data));
      await expect.poll(async () => (await readColor())[3]).toBe(255);
      const baselineColor = await readColor();
      await canvas.click({ position: { x: 90, y: 150 } });
      await expect(value).toHaveText('London:3');

      await page.mouse.move(page.viewportSize().width - 1, 0);
      await expect.poll(readColor).toEqual(baselineColor);

      const sample = await canvas.evaluate(async (element) => {
        const context = element.getContext('2d');
        const column = () => {
          const pixelData = context.getImageData(90, 0, 1, 180).data;
          for (let y = 0; y < 180; y++) {
            if (pixelData[y * 4 + 3] >= 250) return y;
          }
          return null;
        };
        const color = Array.from(context.getImageData(90, 150, 1, 1).data);
        const frames = [column()];
        element.closest('section').querySelector('button').click();
        const start = performance.now();
        while (performance.now() - start < 670) {
          await new Promise(requestAnimationFrame);
          frames.push(column());
        }
        return { before: frames[0], after: frames.at(-1),
          intermediate: frames.filter(y => y > 45 && y < 119).length, color };
      });
      assert.ok(sample.before >= 125 && sample.before <= 127, JSON.stringify(sample));
      assert.ok(sample.after >= 35 && sample.after <= 37, JSON.stringify(sample));
      assert.ok(sample.intermediate >= 3, JSON.stringify(sample));
      if (!svelte) reference.set(reducedMotion, sample.color);
      else assert.deepEqual(sample.color, reference.get(reducedMotion));
      await canvas.click({ position: { x: 90, y: 70 } });
      await expect(value).toHaveText('London:8');

      await narrow.click();
      await expect.poll(async () => (await canvas.boundingBox()).width).toBe(240);
      await canvas.click({ position: { x: 180, y: 150 } });
      await expect(value).toHaveText('Paris:5');
      await removeName.click();
      await expect(chart).toHaveCount(0);
      await expect(canvas).toBeVisible();
      const lightCanvas = await canvas.elementHandle();
      await dark.click();
      await expect.poll(() => lightCanvas.evaluate(element => element.isConnected)).toBe(false);
      await expect.poll(() => canvas.evaluate(element =>
        element.getContext('2d').getImageData(60, 90, 1, 1).data[3])).toBe(255);
      await canvas.click({ position: { x: 60, y: 90 } });
      await expect(value).toHaveText('London:8');

      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ implementation, reducedMotion, sample }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
