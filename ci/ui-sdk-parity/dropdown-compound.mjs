import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch();
const url = process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk';

const portalPlacement = menu => menu.evaluate(el =>
  el.closest('[id$="-root"], [id$="-sub"]')?.id
    ?? (el.closest('[data-case=dropdown-compound]') ? 'inline' : 'body'));

async function observe(page, engine, placement) {
  const fixture = page.locator(`[data-case=dropdown-compound][data-engine=${engine}][data-placement=${placement}]`);
  const engineNames = { kumo: 'Kumo', sdk: 'SDK', shim: 'Shim', stable: 'Stable' };
  const trigger = fixture.getByRole('button', { name: `${engineNames[engine]} compound ${placement}` });
  const status = fixture.getByRole('status');
  const checkboxStatus = fixture.locator('[data-checkbox-values]');
  const item = (name, role = 'menuitem') => page.getByRole(role, { name, exact: true });
  const bookmarks = item('Enable bookmarks', 'menuitemcheckbox');
  const blockedCheckbox = item('Blocked bookmarks', 'menuitemcheckbox');
  const blockedLink = item('Blocked guide');
  const blockedRadio = item('Blocked radio', 'menuitemradio');
  const compact = item('Compact radio', 'menuitemradio');
  const blockedSub = item('Blocked submenu');
  const more = item('More compound actions');
  const nested = item('Run nested command');
  const blockedNested = item('Blocked nested command');
  const live = item('Live command');
  const review = item('Review record');
  const root = page.getByRole('menu').filter({ has: bookmarks });
  const submenu = page.getByRole('menu').filter({ has: nested }).filter({ hasNot: bookmarks });
  const hash = new URL(page.url()).hash;

  await trigger.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await trigger.press('ArrowDown');
  await expect(bookmarks).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(root).toHaveAttribute('id', await trigger.getAttribute('aria-controls'));
  const rootParent = await portalPlacement(root);
  assert.equal(rootParent, placement === 'default' ? 'body' : `${engine}-compound-${placement}-root`);
  const rootAlignment = placement !== 'selector' && (engine === 'kumo' || engine === 'stable') ? 'end' : 'start';
  await expect(root).toHaveAttribute('data-align', rootAlignment);
  if (engine === 'kumo') await expect(root).toHaveAttribute('data-kumo-placement', 'sdk');
  await expect.poll(async () => {
    const [menu, button] = await Promise.all([root.boundingBox(), trigger.boundingBox()]);
    return Math.round(menu.y - button.y - button.height);
  }).toBe(8);
  for (const control of [blockedCheckbox, blockedLink, blockedRadio, blockedSub]) await expect(control).toBeDisabled();
  await expect(root.getByRole('group', { name: 'Compound bookmark settings' })).toContainText('Blocked bookmarks');
  await expect(checkboxStatus).toHaveText('blocked:0');
  await expect(blockedCheckbox).toHaveAttribute('aria-checked', 'mixed');
  await expect(blockedRadio).toHaveAttribute('aria-checked', 'true');
  await expect(blockedSub).toHaveAttribute('aria-haspopup', 'menu');
  await expect(blockedSub).toHaveAttribute('aria-expanded', 'false');
  await expect(blockedLink).toHaveAttribute('href', '#compound-blocked-link');

  await page.keyboard.press('b');
  await expect(bookmarks).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(compact).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(compact).toHaveAttribute('aria-checked', 'true');
  await expect(blockedRadio).toHaveAttribute('aria-checked', 'false');

  for (const control of [blockedCheckbox, blockedRadio, blockedSub]) {
    await control.focus();
    await expect(control).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await expect(status).toHaveText(':false:compact');
    await expect(item('Blocked child')).toHaveCount(0);
  }
  await blockedSub.press('ArrowRight');
  await expect(item('Blocked child')).toHaveCount(0);
  await blockedLink.focus();
  await expect(blockedLink).toBeFocused();
  await page.keyboard.press('Enter');
  const disabledLinkKeyboardHash = engine === 'kumo' ? '#compound-blocked-link' : hash;
  await expect.poll(() => new URL(page.url()).hash).toBe(disabledLinkKeyboardHash);
  await page.evaluate(previousHash => {
    const url = new URL(location.href);
    url.hash = previousHash;
    history.replaceState(history.state, '', url);
  }, hash);
  await blockedLink.click({ force: true });
  assert.equal(new URL(page.url()).hash, hash);

  await bookmarks.click();
  await expect(bookmarks).toHaveAttribute('aria-checked', 'true');
  await expect(status).toHaveText(':true:compact');
  await expect(checkboxStatus).toHaveText('blocked,enabled:1');
  await more.focus();
  await page.keyboard.press('ArrowRight');
  await expect(nested).toBeFocused();
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await expect(submenu).toHaveAttribute('id', await more.getAttribute('aria-controls'));
  await expect(blockedNested).toBeDisabled();
  const subParent = await portalPlacement(submenu);
  const subNested = await submenu.evaluate(el => Boolean(el.parentElement.closest('[role=menu]')));
  assert.equal(subNested, engine === 'sdk');
  assert.equal(subParent, engine === 'sdk' || placement === 'default'
    ? rootParent : `${engine}-compound-${placement}-sub`);
  await page.keyboard.press('Home');
  await expect(nested).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(more).toBeFocused();
  await bookmarks.hover();
  await more.hover();
  await expect(nested).toBeVisible();
  await nested.click();
  await expect(status).toHaveText('nested:true:compact');
  await expect(trigger).toBeFocused();
  await expect(root).toBeHidden();
  await expect(submenu).toBeHidden();

  await trigger.press('ArrowUp');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.press('ArrowDown');
  await expect(bookmarks).toBeFocused();
  await page.keyboard.press('End');
  await expect(review).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(live).toBeFocused();
  const initialLive = await live.elementHandle();
  const focusEvents = await live.evaluateHandle(el => {
    let count = 0;
    const id = el.id;
    const listen = event => { if (event.target.id === id) count += 1; };
    document.addEventListener('focusin', listen);
    return () => {
      document.removeEventListener('focusin', listen);
      return count;
    };
  });
  const toggleLive = fixture.getByRole('button', { name: 'Toggle live command' });
  await toggleLive.evaluate(el => el.click());
  await expect(live).toBeDisabled();
  const liveFocus = await live.evaluate(el => document.activeElement === el);
  const sameLiveElement = await live.evaluate((el, previous) => el === previous, initialLive);
  assert.equal(sameLiveElement, engine === 'kumo' || engine === 'stable');
  assert.equal(liveFocus, engine !== 'sdk');
  const refocusEvents = await focusEvents.evaluate(finish => finish());
  assert.equal(refocusEvents, engine === 'shim' ? 1 : 0);
  if (engine === 'stable') {
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await live.click({ force: true });
    await expect(status).toHaveText('nested:true:compact');
    await expect(live).toBeFocused();
  }
  await page.keyboard.press('ArrowDown');
  const liveNext = await page.evaluate(() => document.activeElement === document.body
    ? 'body' : document.activeElement?.textContent.trim());
  assert.equal(liveNext, engine === 'sdk' ? 'body' : 'Enable bookmarks');
  await review.focus();
  // The retained menu keeps a 1s typeahead buffer even when closed and reopened.
  await page.waitForTimeout(1050);
  await page.keyboard.press('l');
  await expect(review).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await toggleLive.click();
  await trigger.press('ArrowDown');
  await expect(bookmarks).toBeFocused();
  await page.waitForTimeout(1050);
  await page.keyboard.press('l');
  await expect(live).toBeFocused();
  await live.click();
  await expect(status).toHaveText('live:true:compact');
  await page.mouse.click(page.viewportSize().width - 10, 10);
  await expect(root).toBeHidden();
  return { rootParent, subParent, subNested, liveFocus, sameLiveElement, refocusEvents, liveNext, disabledLinkKeyboardHash };
}

try {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    for (const placement of ['default', 'element', 'selector']) {
      for (const engine of ['kumo', 'sdk', 'shim', 'stable']) {
        const page = await browser.newPage({ reducedMotion });
        page.setDefaultTimeout(4000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(url, { timeout: 30000 });
        await expect(page.locator('main[data-ready=true]')).toBeVisible();
        const result = await observe(page, engine, placement);
        console.log(JSON.stringify({ reducedMotion, placement, engine, ...result }));
        assert.deepEqual(errors, []);
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
