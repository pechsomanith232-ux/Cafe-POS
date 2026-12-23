import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import km from "../../messages/km.json";
import { todayLocal } from "../../lib/dates";
import { OWNER } from "./fixtures";

test("a purchase supplies a recipe sale with matching reports and Khmer print layout", async ({ page }) => {
  const receipts = en.PurchaseReceipts;
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const filter = new URLSearchParams({ branch: "all", from: todayLocal(), to: todayLocal(), by: "product" });
  await page.goto("/en/purchasing/receipts/new?type=direct");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(en.Login.email).fill(OWNER.email);
  await page.getByLabel(en.Login.password).fill(OWNER.password);
  await button(en.Login.submit).click();
  await expect(page.getByRole("heading", { name: receipts.quickTitle, exact: true })).toBeVisible();

  await page.getByRole("combobox", { name: receipts.item, exact: true }).click();
  await page.getByRole("option", { name: "Fresh Milk", exact: true }).click();
  await page.getByLabel(receipts.quantity, { exact: true }).fill("1000");
  await page.getByLabel(receipts.costPerUnit, { exact: true }).fill("0.004");
  await button(receipts.postPay).click();
  await expect(page).toHaveURL(new RegExp("/purchasing/receipts/[0-9a-f-]{36}$"));

  const product = "Workflow latte";
  await page.goto("/en/menu/products/new");
  await page.waitForLoadState("networkidle");
  await page.getByPlaceholder(en.MenuManagement.latteExample).fill(product);
  await page.getByLabel("Variant 1 price", { exact: true }).fill("2.50");
  await page.getByRole("combobox", { name: "Variant 1 item 1" }).click();
  await page.getByRole("option", { name: "Fresh Milk", exact: true }).click();
  await page.getByRole("textbox", { name: "Variant 1 quantity 1" }).fill("200");
  await button(en.MenuManagement.createProduct).click();
  await expect(page.getByRole("heading", { name: product, exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Variant 1 item 1" })).toContainText("Fresh Milk");
  await expect(page.getByRole("textbox", { name: "Variant 1 quantity 1" })).toHaveValue("200");

  await page.goto("/en/pos");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Opening float USD").fill("0");
  await button("Open shift").click();
  await page.getByRole("button", { name: new RegExp(product, "i") }).first().click();
  await page.getByRole("button", { name: /^Pay / }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Exact", exact: true }).click();
  await dialog.getByRole("button", { name: "Complete payment", exact: true }).click();
  await expect(page.getByTestId("change-due")).toHaveText("$0.00");

  await button("New order").click();
  await button("POS menu").click();
  await page.getByRole("menuitem", { name: "Close shift" }).click();
  await page.getByLabel("Counted USD").fill("2.50");
  await page.getByLabel("Counted KHR").fill("0");
  await button("Close shift").click();
  await button("Done").click();

  await page.goto("/en/reports/sales-by-item?" + filter.toString());
  await page.waitForLoadState("networkidle");
  const latte = page.getByRole("row").filter({ hasText: product });
  await expect(latte).toContainText("$2.50");
  const before = await latte.getByRole("cell").allTextContents();
  await page.locator('aside button[aria-haspopup="dialog"]').click();
  await button("Preferences").click();
  await page.getByRole("radio", { name: "ខ្មែរ" }).click();
  await expect(page.getByRole("heading", { name: km.ReportDetail.salesByProduct })).toBeVisible();
  const url = new URL(page.url());
  expect(url.pathname).toBe("/km/reports/sales-by-item");
  for (const [key, value] of filter.entries()) expect(url.searchParams.get(key)).toBe(value);
  expect(await latte.getByRole("cell").allTextContents()).toEqual(before);

  await page.setViewportSize({ width: 700, height: 993 });
  await page.emulateMedia({ media: "print" });
  await expect(button(km.ReportDetail.print)).toBeHidden();
  const table = page.getByRole("table").first();
  await expect(table.getByRole("columnheader", { name: km.ReportDetail.netSales })).toBeVisible();
  const fits = await table.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    return bounds.right <= window.innerWidth + 1
      && Array.from(element.querySelectorAll("th, td")).every((cell) => cell.scrollWidth <= cell.clientWidth + 1);
  });
  expect(fits).toBe(true);
});

test("all sixteen report routes render a Khmer heading", async ({ page }) => {
  const t = km.ReportDetail;
  await page.goto("/km/reports");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(km.Login.email).fill(OWNER.email);
  await page.getByLabel(km.Login.password).fill(OWNER.password);
  await page.getByRole("button", { name: km.Login.submit, exact: true }).click();
  await expect(page).toHaveURL(new RegExp("/km/reports$"));

  for (const [path, title] of [
    ["ap-aging", t.apAging], ["branches", t.branchComparison], ["customer-statement", t.customerStatement],
    ["direct-purchases", t.directPurchases], ["payments", t.paymentsCurrency], ["profit", t.profit],
    ["reorder", t.reorder], ["sales", t.sales], ["sales-by-item", t.salesByProduct], ["shifts", t.shifts],
    ["staff", t.salesByStaff], ["stock-valuation", t.valuation], ["supplier-statement", t.supplierStatement],
    ["usage", t.usage], ["void-refund", t.voidRefund], ["waste", t.waste],
  ]) {
    await page.goto("/km/reports/" + path, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  }
});
