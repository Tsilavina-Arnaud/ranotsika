import { expect, test } from "@playwright/test";

test("public queue and water points are visible", async ({ page }) => {
  await page.goto("/toerana-fakana-rano");
  await expect(page.getByRole("heading").first()).toBeVisible();
});

test("login rejects invalid credentials", async ({ page }) => {
  await page.goto("/miditra", { waitUntil: "networkidle" });
  await page.getByLabel(/telefaona/i).fill("0320000000");
  await page.getByLabel("Tenimiafina", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: /miditra/i }).click();
  await expect(page.getByText(/diso/i).first()).toBeVisible();
});
