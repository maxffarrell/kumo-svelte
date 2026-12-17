import { expect, test } from "@playwright/test";

for (const path of ["/", "/components/slider"]) {
  test(`${path} hydrates without third-party font requests`, async ({ page }) => {
    const requests: string[] = [];
    await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => {
      requests.push(route.request().url());
      return route.abort();
    });
    await page.goto(path);
    await expect(page.locator("#svelte-announcer")).toBeAttached();
    expect(requests).toEqual([]);
  });
}
