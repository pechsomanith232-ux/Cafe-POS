import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import km from "../../messages/km.json";
import { OWNER } from "./fixtures";

test("Khmer purchasing validates returns and preserves invoice balances across locales", async ({ page }) => {
  const receipts = km.PurchaseReceipts;
  const payments = km.PurchasePayments;
  const supplier = "Test supplier";
  const item = "Fresh Milk";
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/km/purchasing/suppliers");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(km.Login.email).fill(OWNER.email);
  await page.getByLabel(km.Login.password).fill(OWNER.password);
  await button(km.Login.submit).click();
  await expect(page).toHaveURL(/\/km\/purchasing\/suppliers$/);

  await page.setViewportSize({ width: 390, height: 844 });
  await button(km.Common.newSupplier).click();
  await page.getByRole("dialog").getByLabel(km.PurchaseSuppliers.name, { exact: true }).fill(supplier);
  await button(km.Common.save).click();
  await expect(page.getByRole("link", { name: supplier })).toBeVisible();

  await page.goto("/km/purchasing/receipts/new?type=credit");
  await page.waitForLoadState("networkidle");
  await page.getByRole("combobox", { name: receipts.supplier, exact: true }).click();
  await page.getByRole("option", { name: supplier }).click();
  await page.getByRole("combobox", { name: receipts.item, exact: true }).click();
  await page.getByRole("option", { name: item }).click();
  await page.getByLabel(receipts.quantity, { exact: true }).fill("10");
  await page.getByLabel(receipts.costPerUnit, { exact: true }).fill("2");
  page.once("dialog", (dialog) => dialog.accept());
  await button(receipts.postReceipt).click();
  await expect(page).toHaveURL(/\/receipts\/[a-f0-9-]{36}$/);
  const receiptUrl = page.url();

  await button(receipts.returnSupplier).click();
  const returned = page.getByLabel(receipts.returnQty.replace("{name}", item), { exact: true });
  await returned.fill("11");
  await page.getByLabel(receipts.reason, { exact: true }).fill("Damaged");
  await button(receipts.postReturn).click();
  await expect(page.getByText(km.PurchaseErrors.returnQuantity.replace("{remaining}", "10 ml"))).toBeVisible();
  await returned.fill("2");
  await button(receipts.postReturn).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByText(receipts.stillDue, { exact: true }).locator("..")).toContainText("$16.00");

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole("main").getByRole("link", { name: receipts.supplier, exact: true }).click();
  await page.getByRole("link", { name: km.PurchaseSuppliers.recordPayment, exact: true }).click();
  await expect(page.getByRole("cell", { name: "$16.00" })).toBeVisible();
  await page.getByLabel(payments.amount, { exact: true }).fill("5");
  await button(payments.record).click();
  await expect(page).toHaveURL(/\/suppliers\/[a-f0-9-]{36}$/);

  for (const [locale, due] of [["km", receipts.stillDue], ["en", en.PurchaseReceipts.stillDue]]) {
    await page.goto(receiptUrl.replace("/km/", `/${locale}/`));
    await expect(page.getByText(due, { exact: true }).locator("..")).toContainText("$11.00");
  }
});
