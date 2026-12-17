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

test("a missing startup module triggers at most one recovery navigation", async ({ page }) => {
  let navigations = 0;
  page.on("request", (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) navigations++;
  });
  await page.route("**/_app/immutable/entry/app.*.js", (route) => route.fulfill({ status: 404 }));
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Reload page" })).toBeVisible({ timeout: 15000 });
  expect(navigations).toBe(2);
  await page.unrouteAll();
  await page.getByRole("button", { name: "Reload page" }).click();
  await expect(page.locator("html[data-hydrated]")).toBeAttached();
});
