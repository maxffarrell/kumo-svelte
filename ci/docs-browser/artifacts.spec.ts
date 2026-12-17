import { expect, test } from "@playwright/test";

test("Artifacts navigates files and compares revisions", async ({ page }) => {
  await page.goto("/blocks/artifacts");
  const block = page.locator('[data-kumo-block="Artifacts"]');
  await block.getByLabel("Find file").fill("read");
  await block.getByRole("button", { name: "README.md" }).click();
  await expect(block.getByRole("heading", { name: "Edge worker" })).toBeVisible();
  await block.getByRole("button", { name: "Commits", exact: true }).click();
  await block.getByText(/Update greeting/).click();
  await expect(block.getByText(/Welcome/)).toBeVisible();
  await block.getByLabel("Diff layout").selectOption("split");
  await expect(block.getByText(/Hello/)).toBeVisible();
  await block.getByRole("button", { name: "Tokens", exact: true }).click();
  await expect(block).toContainText("No tokens");
});
