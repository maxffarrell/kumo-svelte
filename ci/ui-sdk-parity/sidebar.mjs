import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch();
try {
  for (const [implementation, url] of [
    ['upstream', process.env.KUMO_REACT_URL ?? 'http://127.0.0.1:4189/'],
    ['svelte', process.env.KUMO_SVELTE_URL ?? 'http://127.0.0.1:4187/tests/ui-sdk'],
  ]) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ reducedMotion, viewport: { width: 1024, height: 768 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      if (implementation === 'svelte') await expect(page.locator('main[data-ready=true]')).toBeVisible();
      const scope = page.locator('[data-case=sidebar]');
      const sidebar = scope.getByRole('complementary', { name: 'Fixture navigation', exact: true });
      const house = sidebar.getByRole('link', { name: 'Sidebar home', exact: true });
      const collapse = scope.getByRole('button', { name: 'Collapse sidebar', exact: true });
      const expand = scope.getByRole('button', { name: 'Expand sidebar', exact: true });
      await expect(house).toBeVisible();
      await expect(sidebar.getByRole('list')).toHaveCount(1);
      await expect(sidebar.getByRole('listitem')).toHaveCount(1);
      await expect(collapse).toHaveAttribute('aria-expanded', 'true');
      const expandedWidth = await sidebar.evaluate(element => element.getBoundingClientRect().width);
      await collapse.click();
      await expect(expand).toBeFocused();
      await expect(expand).toHaveAttribute('aria-expanded', 'false');
      const transition = await sidebar.evaluate(element => ({
        duration: getComputedStyle(element).transitionDuration,
        running: element.getAnimations({ subtree: true }).filter(animation =>
          animation.playState === 'running').map(animation => animation.transitionProperty).filter(Boolean),
      }));
      const width = () => sidebar.evaluate(element => element.getBoundingClientRect().width);
      await expect.poll(width).toBeLessThan(expandedWidth);
      await sidebar.evaluate(element => Promise.allSettled(element.getAnimations({ subtree: true }).map(animation => animation.finished)));
      const collapsedWidth = await width();
      await expect(house).toHaveAccessibleName('Sidebar home');
      await expand.press('Enter');
      await expect(collapse).toHaveAttribute('aria-expanded', 'true');
      await expect(collapse).toBeFocused();
      await expect.poll(width).toBe(expandedWidth);
      await house.press('Enter');
      await expect(page).toHaveURL(/#sidebar-target$/);
      assert.equal(expandedWidth, 260);
      assert.equal(collapsedWidth, 57);
      assert.equal(transition.duration, '0.2s');
      assert.equal(transition.running.includes('width'), reducedMotion === 'no-preference');

      await page.setViewportSize({ width: 580, height: 740 });
      await expect(sidebar).toHaveCount(0);
      const navigation = scope.getByRole('navigation', { name: 'Fixture navigation', exact: true });
      const mobileLink = navigation.getByRole('link', { name: 'Sidebar home', exact: true });
      if (implementation === 'svelte') {
        await expect(navigation).toBeVisible();
        await expect(collapse).toHaveAttribute('aria-expanded', 'true');
        await expect(mobileLink).toBeFocused();
        await mobileLink.press('Escape');
      }
      await expect(navigation).toHaveCount(0);
      const mobileClosedTrigger = implementation === 'svelte' ? expand : collapse;
      await expect(mobileClosedTrigger).toHaveAttribute('aria-expanded', implementation === 'svelte' ? 'false' : 'true');
      await mobileClosedTrigger.click();
      await expect(navigation).toBeVisible();
      await expect(collapse).toHaveAttribute('aria-expanded', 'true');
      if (implementation === 'svelte') await expect(scope.locator('output')).toHaveText('true');
      await expect(mobileLink).toBeFocused();
      const mobileMotion = await navigation.evaluate(element =>
        element.getAnimations().some(animation => animation.transitionProperty === 'translate'));
      assert.equal(mobileMotion, reducedMotion === 'no-preference');
      await mobileLink.press('Escape');
      await expect(navigation).toHaveCount(0);
      await expect(mobileClosedTrigger).toBeFocused();
      if (implementation === 'svelte') await expect(scope.locator('output')).toHaveText('false');
      await expect(mobileClosedTrigger).toHaveAttribute('aria-expanded', implementation === 'svelte' ? 'false' : 'true');
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ implementation, reducedMotion, expandedWidth, collapsedWidth, transition, mobileMotion }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
