import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { clickReset } from './reset-button.mjs';

const implementations = [
  ['upstream', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
  ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
];
const browser = await chromium.launch();
const frame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
const data = form => form.evaluate(el => [...new FormData(el)]);

async function dragToRightEdge(page, thumb, track) {
  await track.scrollIntoViewIfNeeded();
  const dragged = await thumb.boundingBox();
  const bounds = await track.boundingBox();
  const y = dragged.y + dragged.height / 2;
  await page.mouse.move(dragged.x + dragged.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width - 2, y, { steps: 12 });
  await page.mouse.up();
}

async function accessibleBounds(page, selectors, bound = 'valuemin') {
  const session = await page.context().newCDPSession(page);
  try {
    const { root } = await session.send('DOM.getDocument');
    return await Promise.all(selectors.map(async selector => {
      const { nodeId } = await session.send('DOM.querySelector', { nodeId: root.nodeId, selector });
      const { nodes: [node] } = await session.send('Accessibility.getPartialAXTree', {
        nodeId, fetchRelatives: false,
      });
      assert.equal(node.role.value, 'slider');
      return node.properties.find(property => property.name === bound)?.value.value;
    }));
  } finally {
    await session.detach();
  }
}

try {
  for (const [name, url] of implementations) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, reducedMotion });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      if (name === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const single = page.locator('[data-slider=single]');
      const span = page.locator('[data-slider=range]');
      const volume = single.getByRole('slider', { name: 'Volume', exact: true });
      const lower = span.getByRole('slider', { name: 'Minimum price', exact: true });
      const upper = span.getByRole('slider', { name: 'Maximum price', exact: true });
      const rail = single.locator('[class*="bg-kumo-recessed"]');
      const rangeRail = span.locator('[class*="bg-kumo-recessed"]');
      await expect(rail).toHaveCSS('height', '32px');
      await expect(rangeRail).toHaveCSS('height', '24px');
      await expect(rail).toHaveCSS('width', '440px');
      await expect(rangeRail).toHaveCSS('width', '440px');
      if (name === 'svelte') {
        const indicator = rangeRail.locator('[data-slider-range]');
        await expect(indicator).toBeVisible();
        const [fill, start, end] = await Promise.all([
          indicator.boundingBox(), lower.boundingBox(), upper.boundingBox(),
        ]);
        assert.ok(Math.abs(fill.x - start.x) <= 1, JSON.stringify({ fill, start, end }));
        assert.ok(Math.abs(fill.x + fill.width - end.x - end.width) <= 1, JSON.stringify({ fill, start, end }));
      }
      for (const thumb of [volume, lower, upper]) {
        const min = await thumb.getAttribute('aria-valuemin') ?? await thumb.getAttribute('min');
        const max = await thumb.getAttribute('aria-valuemax') ?? await thumb.getAttribute('max');
        assert.deepEqual([min, max], ['0', '100']);
      }
      await expect(lower).toHaveAttribute('aria-valuetext', name === 'svelte' ? '$20.00' : '$20.00 start range');
      await expect(upper).toHaveAttribute('aria-valuetext', name === 'svelte' ? '$70.00' : '$70.00 end range');
      await expect(volume).toHaveAttribute('aria-valuenow', '40');
      await volume.press('PageUp');
      await expect(single.locator(':scope > output')).toHaveText(name === 'svelte' ? '40' : '50');
      await volume.press('PageDown');
      await expect(single.locator(':scope > output')).toHaveText('40');
      await rail.evaluate(el => {
        el.dataset.sliderMotions = '0';
        for (const event of ['animationstart', 'transitionrun']) {
          el.addEventListener(event, () => { el.dataset.sliderMotions = '1'; });
        }
      });
      await volume.press('ArrowRight');
      await expect(volume).toBeFocused();
      await expect(volume).toHaveAttribute('aria-valuenow', '45');
      await expect(single.locator(':scope > output')).toHaveText('45');
      assert.deepEqual(await data(single), [['volume', '45']]);
      await clickReset(single, {
        cancel: true, controls: [[volume, '45']], attribute: 'aria-valuenow',
        value: '45', data: [['volume', '45']],
      });

      await rail.scrollIntoViewIfNeeded();
      const bounds = await rail.boundingBox();
      await rail.click({ position: { x: Math.round(bounds.width * 0.75), y: bounds.height / 2 } });
      await expect(volume).toHaveAttribute('aria-valuenow', '75');
      await expect(volume).toBeFocused();
      await frame(page);
      await expect(rail).toHaveAttribute('data-slider-motions', '0');
      const restored = name === 'svelte' ? '40' : '75';
      await clickReset(single, {
        cancel: false, controls: [[volume, restored]], attribute: 'aria-valuenow',
        value: restored, data: [['volume', restored]],
      });

      await lower.press('ArrowRight');
      await expect(lower).toBeFocused();
      await expect(lower).toHaveAttribute('aria-valuenow', '25');
      await lower.press('Tab');
      await expect(upper).toBeFocused();
      await upper.press('ArrowRight');
      await expect(upper).toHaveAttribute('aria-valuenow', '75');
      assert.deepEqual(await data(span), [['price', '25'], ['price', '75']]);
      await clickReset(span, {
        cancel: true, controls: [[lower, '25'], [upper, '75']], attribute: 'aria-valuenow',
        value: '25,75', data: [['price', '25'], ['price', '75']],
      });
      const immediateScriptReset = await span.evaluate(el => {
        el.reset();
        return [...new FormData(el)];
      });
      assert.deepEqual(immediateScriptReset, [['price', '25'], ['price', '75']]);
      await frame(page);
      const finalRange = name === 'svelte' ? ['20', '70'] : ['25', '75'];
      await expect(span.locator(':scope > output')).toHaveText(finalRange.join(','));
      assert.deepEqual(await data(span), finalRange.map(value => ['price', value]));
      await expect(lower).toHaveAttribute('aria-valuenow', finalRange[0]);
      await expect(upper).toHaveAttribute('aria-valuenow', finalRange[1]);
      await lower.press('End');
      const afterEnd = name === 'svelte' ? ['70', '100'] : ['75', '75'];
      await expect(span.locator(':scope > output')).toHaveText(afterEnd.join(','));
      await expect(name === 'svelte' ? upper : lower).toBeFocused();
      assert.deepEqual(await data(span), afterEnd.map(value => ['price', value]));

      if (name === 'svelte') {
        await span.evaluate(form => form.reset());
        await expect(span.locator(':scope > output')).toHaveText('20,70');
        await dragToRightEdge(page, lower, rangeRail);
        await expect(span.locator(':scope > output')).toHaveText('70,100');
        await expect(upper).toBeFocused();
        assert.deepEqual(await data(span), [['price', '70'], ['price', '100']]);

        const stockScalar = page.locator('[data-slider=stock-scalar]');
        const stockVolume = stockScalar.getByRole('slider', { name: 'Stock volume', exact: true });
        await stockVolume.press('PageUp');
        await expect(stockScalar.locator('output')).toHaveText('90');
        await stockVolume.press('Home');
        const stockTrack = await stockScalar.locator('[data-slot=slider-track]').boundingBox();
        const stockThumb = await stockVolume.boundingBox();
        assert.ok(Math.abs(stockThumb.x + stockThumb.width / 2 - stockTrack.x) < 1);
        await volume.press('Home');
        const kumoRail = await rail.boundingBox();
        const kumoThumb = await volume.boundingBox();
        assert.ok(Math.abs(kumoThumb.x + kumoThumb.width / 2 - kumoRail.x - 11) < 1);

        const previousVolume = await volume.elementHandle();
        await page.getByRole('button', { name: 'Change scalar step', exact: true }).evaluate(el => el.click());
        await expect(stockVolume).toHaveAttribute('max', '99.9');
        await expect(volume).toBeFocused();
        assert.equal(await volume.evaluate((el, previous) => el === previous, previousVolume), true);
        const [sdkMaximum, kumoMaximum] = await accessibleBounds(page, [
          '[data-slider=stock-scalar] [aria-label="Stock volume"]',
          '[data-slider=single] [role=slider]',
        ], 'valuemax');
        assert.ok(Math.abs(sdkMaximum - 99.9) < 0.00001);
        assert.equal(kumoMaximum, 100);

        // Negative control: stock SDK constrains each thumb to its neighbour
        // and encodes the whole range as one native form entry.
        const stock = page.locator('[data-slider=stock]');
        const stockLower = stock.getByRole('slider', { name: 'Minimum price', exact: true });
        const stockUpper = stock.getByRole('slider', { name: 'Maximum price', exact: true });
        await expect(stockLower).toHaveAttribute('max', '70');
        await expect(stockUpper).toHaveAttribute('min', '20');
        assert.deepEqual(await data(stock), [['price', '20/70']]);
        await stockLower.press('End');
        await expect(stock.locator(':scope > output')).toHaveText('70,70');
        await expect(stockLower).toBeFocused();
        assert.deepEqual(await data(stock), [['price', '70/70']]);

        const adapted = page.locator('[data-slider=adapter]');
        const adaptedLower = adapted.getByRole('slider', { name: 'Adapter minimum', exact: true });
        const adaptedUpper = adapted.getByRole('slider', { name: 'Adapter maximum', exact: true });
        const adaptedValue = adapted.locator('output');
        await adaptedLower.press('PageUp');
        await expect(adaptedValue).toHaveText('20,70');
        await adaptedLower.press('End');
        await expect(adaptedValue).toHaveText('70,100');
        await expect(adaptedUpper).toBeFocused();
        assert.deepEqual(await data(adapted), [['price', '70'], ['price', '100']]);

        await adapted.getByRole('button', { name: 'Restore adapter range' }).click();
        await expect(adaptedValue).toHaveText('20,70');
        await dragToRightEdge(page, adaptedLower, adapted.locator('[data-slot=slider-track]'));
        await expect(adaptedValue).toHaveText('70,70');
        await expect(adaptedLower).toBeFocused();
        assert.deepEqual(await data(adapted), [['price', '70'], ['price', '70']]);

        const crossing = page.locator('[data-slider=pointer-adapter]');
        const crossingLower = crossing.getByRole('slider', { name: 'Adapter minimum', exact: true });
        const crossingUpper = crossing.getByRole('slider', { name: 'Adapter maximum', exact: true });
        await dragToRightEdge(page, crossingLower, crossing.locator('[data-slot=slider-track]'));
        await expect(crossing.locator('output')).toHaveText('70,100');
        await expect(crossing.locator('[data-commit]')).toHaveText('70,100');
        await expect(crossingUpper).toBeFocused();
        assert.deepEqual(await data(crossing), [['price', '70'], ['price', '100']]);
        // The public SliderThumb attributes land on the wrapper, while the range remains bounded.
        await expect(crossing.locator('[data-slot=slider-thumb][data-index="1"]')).toHaveAttribute('aria-valuemin', '0');
        await expect(crossingUpper).not.toHaveAttribute('aria-valuemin', '0');
        await expect(crossingUpper).toHaveAttribute('min', '70');
        assert.deepEqual(await accessibleBounds(page, [
          '[data-slider=pointer-adapter] [aria-label="Adapter maximum"]',
          '[data-slider=range] [aria-label="Maximum price"]',
        ]), [70, 0]);
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
  console.log('Slider: named scalar and range values, pointer and keyboard focus, form data, trusted and scripted reset, and motion.');
} finally {
  await browser.close();
}
