import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import km from "../../messages/km.json";
import { OWNER } from "./fixtures";

test("Khmer menu editors validate limits and preserve product details across locales", async ({ page }) => {
  const t = km.MenuManagement;
  const group = "Test toppings";
  const product = "Test milk tea";
  const button = (name: string) => page.getByRole("button", { name, exact: true });

  await page.goto("/km/menu/modifiers/new");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(km.Login.email).fill(OWNER.email);
  await page.getByLabel(km.Login.password).fill(OWNER.password);
  await button(km.Login.submit).click();
  await expect(page).toHaveURL(new RegExp("/km/menu/modifiers/new$"));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByPlaceholder(t.milkExample, { exact: true }).fill(group);
  await page.getByLabel(t.minChoose, { exact: true }).fill("2");
  await page.getByLabel(t.optionName.replace("{number}", "1"), { exact: true }).fill("Extra cream");
  await expect(page.getByText(t.unsaved)).toBeVisible();
  await button(t.createGroup).click();
  await expect(page.getByText(t.invalidLimits)).toBeVisible();
  await page.getByLabel(t.minChoose, { exact: true }).fill("1");
  await button(t.createGroup).click();
  await expect(page).toHaveURL(new RegExp("/km/menu/modifiers/[0-9a-f-]{36}$"));

  await page.goto("/km/menu/products/new");
  await page.waitForLoadState("networkidle");
  await page.getByPlaceholder(t.latteExample).fill(product);
  await page.getByRole("checkbox", { name: new RegExp(group) }).check();
  await page.getByLabel(t.variantPrice.replace("{number}", "1"), { exact: true }).fill("3.50");
  const recipeLabel = t.variantNumber.replace("{number}", "1");
  const ingredient = t.recipeItem.replace("{label}", recipeLabel).replace("{number}", "1");
  const quantity = t.recipeQuantity.replace("{label}", recipeLabel).replace("{number}", "1");
  await page.getByRole("combobox", { name: ingredient }).click();
  await page.getByPlaceholder(t.searchItems).fill("no-matching-ingredient");
  await expect(page.getByText(t.noItem)).toBeVisible();
  await page.getByPlaceholder(t.searchItems).fill("Fresh Milk");
  await page.getByRole("option", { name: "Fresh Milk" }).click();
  await page.getByLabel(quantity, { exact: true }).fill("100");
  await button(t.createProduct).click();
  await expect(page).toHaveURL(new RegExp("/km/menu/products/[0-9a-f-]{36}$"));

  await expect(page.getByRole("heading", { name: product, exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: ingredient })).toContainText("Fresh Milk");
  await expect(page.getByRole("textbox", { name: quantity, exact: true })).toHaveValue("100");
  await expect(page.getByRole("checkbox", { name: new RegExp(group) })).toBeChecked();
  await expect(page.getByText(t.unsaved)).toBeHidden();

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(page.url().replace("/km/", "/en/"));
  await expect(page.getByRole("heading", { name: product, exact: true })).toBeVisible();
  await expect(button(en.MenuManagement.saveProduct)).toBeVisible();
  await expect(page.getByRole("textbox", { name: en.MenuManagement.variantPrice.replace("{number}", "1"), exact: true })).toHaveValue("3.5");
});
