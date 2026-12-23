import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import km from "../../messages/km.json";
import { OWNER } from "./fixtures";

test("Khmer settings localize validation and preserve stored names", async ({ page }) => {
  const labels = km.Settings;
  const button = (name: string) => page.getByRole("button", { name, exact: true });

  await page.goto("/km/settings/branches");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(km.Login.email).fill(OWNER.email);
  await page.getByLabel(km.Login.password).fill(OWNER.password);
  await button(km.Login.submit).click();
  await expect(page).toHaveURL(new RegExp("/km/settings/branches$"));

  await page.setViewportSize({ width: 390, height: 844 });
  await button(labels.newBranch).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: labels.code, exact: true }).fill("B1");
  await dialog.getByRole("textbox", { name: labels.name, exact: true }).fill("Duplicate branch");
  await button(km.Common.save).click();
  await expect(page.getByText(labels.duplicateBranch.replace("{code}", "B1"))).toBeVisible();
  await button(km.Common.cancel).click();

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/km/settings/roles");
  await expect(page.getByText(km.PermissionDescriptions.pos_sell, { exact: true })).toBeVisible();
  await expect(page.getByText("pos.sell", { exact: true })).toBeVisible();
  const owner = page.getByRole("columnheader").filter({ hasText: "Owner" });
  await expect(owner.locator('[aria-label="' + labels.locked + '"]')).toBeVisible();
  await expect(owner.getByRole("button", { name: labels.edit.replace("{name}", "Owner") })).toHaveCount(0);

  await page.goto("/km/settings/pos");
  await expect(page.getByRole("heading", { name: labels.pos })).toBeVisible();
  await expect(page.locator('[data-slot="card-title"]').filter({ hasText: labels.methods })).toBeVisible();
  await page.locator('aside button[aria-haspopup="dialog"]').click();
  await button(km.Profile.tabs.store).click();
  await dialog.getByLabel(km.Profile.store.fields.name).fill("Settings Test Café");
  await dialog.getByRole("button", { name: km.Profile.store.save }).click();
  await expect(page.getByText(km.Profile.store.saved)).toBeVisible();

  await page.goto("/en/settings/pos");
  await expect(page.getByRole("heading", { name: en.Settings.pos })).toBeVisible();
  await expect(page.locator("aside").getByText("Settings Test Café", { exact: true })).toBeVisible();
});
