import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const react = process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/';
const svelte = process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk';
const browser = await chromium.launch();
const delay = 300;

async function observe(page, scope, selector, stock) {
  const trigger = name => scope.getByRole('button', { name, exact: true });
  const openPopup = page.locator(selector);
  const opens = async name => {
    const button = trigger(name);
    await button.evaluate(el => {
      el.addEventListener('pointerenter', () => { el.dataset.enterTime = String(performance.now()); }, { once: true });
    });
    await button.hover();
    const latency = await page.waitForFunction(({ selector, name }) => {
      const node = [...document.querySelectorAll(selector)].find(el => el.textContent.trim() === `${name} hint`);
      if (!node) return false;
      const button = [...document.querySelectorAll('[data-enter-time]')]
        .find(el => el.textContent.trim() === name);
      return button ? performance.now() - Number(button.dataset.enterTime) : false;
    }, { selector, name });
    return latency.jsonValue();
  };

  await scope.scrollIntoViewIfNeeded();
  const cold = await opens('First provider');
  assert.ok(cold >= delay - 25, `cold hover was ${cold} ms`);
  const within = await opens('Same provider');
  const across = await opens('Other provider');

  const popup = openPopup.filter({ hasText: 'Other provider hint' });
  await expect(popup).toBeVisible();
  const box = await popup.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
  await page.waitForTimeout(160);
  const pointerInHint = await popup.isVisible();
  await page.mouse.move(0, 0);
  await expect(popup).toBeHidden();
  await opens('Other provider');
  const toggle = trigger('Toggle other hint');
  // Preserve pointer position so the result reflects disabling, not mouseleave.
  await toggle.evaluate(el => el.click());
  await page.waitForTimeout(160);
  const visibleAfterDisable = await popup.isVisible();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(160);
  const visibleAfterDisabledExit = await popup.isVisible();
  if (stock && visibleAfterDisabledExit) {
    await toggle.evaluate(el => el.click());
    await popup.hover();
    await page.mouse.move(0, 0);
    await expect(popup).toBeHidden();
    await toggle.evaluate(el => el.click());
  } else {
    await expect(popup).toBeHidden();
  }
  await trigger('Other provider').hover();
  await page.waitForTimeout(delay + 100);
  await expect(popup).toBeHidden();
  return { cold, within, across, pointerInHint, visibleAfterDisable, visibleAfterDisabledExit };
}

try {
  for (const [name, url, testCase, selector] of [
    ['React Kumo', react, 'tooltip-providers', '.kumo-tooltip-popup[data-open]'],
    ['Svelte Kumo', svelte, 'tooltip-providers', '.kumo-tooltip-popup[data-state$=open]'],
    ['stock UI SDK', svelte, 'sdk-tooltip-providers', '.sdk-tooltip-timing[data-open]'],
  ]) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, reducedMotion });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      if (url === svelte) await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const stock = testCase === 'sdk-tooltip-providers';
      const observations = await observe(page, page.locator(`[data-case=${testCase}]`), selector, stock);
      assert.ok(observations.within < 150, `${name} missed the warm window within a provider`);
      if (stock) assert.ok(observations.across < 150, 'stock SDK warmed across Kumo provider boundaries');
      else assert.ok(observations.across >= delay - 25, `${name} retains a cold delay across providers`);
      assert.equal(observations.pointerInHint, true, `${name} keeps the hint visible under the pointer`);
      assert.equal(observations.visibleAfterDisable, name !== 'React Kumo');
      assert.equal(observations.visibleAfterDisabledExit, stock);
      console.log(name, reducedMotion, observations);
      await page.close();
    }
  }
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, reducedMotion });
    await page.goto(svelte, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('main[data-ready=true]')).toBeVisible();
    const adapted = page.locator('[data-case=tooltip-adapter]');
    const timings = await observe(page, adapted, '.adapter-tooltip-probe[data-open]', false);
    assert.ok(timings.within < 150);
    assert.ok(timings.across >= delay - 25);
    assert.equal(timings.visibleAfterDisable, true);
    assert.equal(timings.visibleAfterDisabledExit, false);
    assert.equal(timings.pointerInHint, true);
    const controllerTrigger = page.getByRole('button', { name: 'Controller exit', exact: true });
    const controllerHint = page.getByRole('tooltip', { name: 'Controller exit hint', exact: true });
    await controllerTrigger.hover();
    await expect(controllerHint).toBeVisible();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(220);
    await expect(controllerHint).toBeVisible();
    console.log('Scoped SDK adapter', reducedMotion, { ...timings, controllerNeedsExitHandler: true });
    await page.close();
  }
} finally {
  await browser.close();
}
