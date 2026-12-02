import { expect, test } from "@playwright/test";
import { OWNER } from "./fixtures";

// 1×1 transparent PNG.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

test("owner sets the store profile; the sidebar shows the name and logo", async ({ page }) => {
  await page.goto("/en/dashboard");
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(OWNER.email);
  await page.locator("#password").fill(OWNER.password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/en\/dashboard/);

  await page.locator('aside button[aria-haspopup="dialog"]').click();
  await page.getByRole("button", { name: "Store profile" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Store name").fill("Oshare Test Café");
  await dialog.getByLabel("Phone").fill("012 345 678");
  await dialog.getByLabel("Telegram").fill("@oshare");
  await dialog.getByRole("button", { name: "Save store profile" }).click();
  await expect(page.getByText("Store profile saved.")).toBeVisible();

  await dialog.locator('input[type="file"][aria-label="Logo"]').setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText("Image saved.")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Replace" })).toBeVisible();
  await page.screenshot({ path: "test-results/store-profile-dialog.png" });

  await page.keyboard.press("Escape");
  const aside = page.locator("aside").first();
  await expect(aside.getByText("Oshare Test Café")).toBeVisible();
  await expect(aside.locator('img[src*="/api/uploads/store/logo/"]')).toBeVisible();
});
