import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import km from "../../messages/km.json";
import { OWNER } from "./fixtures";

test("customer payments and aging agree in Khmer and English", async ({ page }) => {
  const name = "Test customer account";
  const k = km.Customers;
  const button = (name: string) => page.getByRole("button", { name, exact: true });

  await page.goto("/km/customers");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(km.Login.email).fill(OWNER.email);
  await page.getByLabel(km.Login.password).fill(OWNER.password);
  await button(km.Login.submit).click();
  await expect(page).toHaveURL(new RegExp("/km/customers$"));
  await page.setViewportSize({ width: 390, height: 844 });
  await button(km.Common.newCustomer).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(k.name, { exact: true }).fill(name);
  await dialog.getByLabel(k.creditLimitUsd, { exact: true }).fill("50");
  await button(km.Common.save).click();
  await page.getByRole("link", { name, exact: true }).click();
  await expect(page.getByText(k.nothingOwed)).toBeVisible();
  await expect(page.getByText(k.noPayments)).toBeVisible();
  const customerUrl = page.url();

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/en/pos");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Opening float USD").fill("0");
  await button("Open shift").click();
  const latte = page.getByRole("button", { name: /Latte/ }).first();
  await latte.click();
  await latte.click();
  await expect(page.getByTestId("cart-total")).toContainText("$5.00");
  await button("Pay $5.00").click();
  await dialog.getByRole("button", { name: en.PaymentMethods.account }).click();
  await dialog.getByRole("combobox", { name: "Customer to charge" }).click();
  await page.getByRole("option", { name: new RegExp(name) }).click();
  await dialog.getByRole("button", { name: "Exact", exact: true }).click();
  await dialog.getByRole("button", { name: "Complete payment" }).click();
  await expect(page.getByTestId("change-due")).toHaveText("$0.00");
  await button("New order").click();
  await button("POS menu").click();
  await page.getByRole("menuitem", { name: "Close shift" }).click();
  await page.getByLabel("Counted USD").fill("0");
  await page.getByLabel("Counted KHR").fill("0");
  await button("Close shift").click();
  await button("Done").click();

  for (const [locale, labels, before, after] of [
    ["km", km, "$5.00", "$4.00"],
    ["en", en, "$4.00", "$3.00"],
  ] as const) {
    const labelsForCustomer = labels.Customers;
    await page.goto(customerUrl.replace("/km/", "/" + locale + "/"));
    await expect(page.getByText(labelsForCustomer.balance.replace("{amount}", before), { exact: false })).toBeVisible();
    await button(labelsForCustomer.receive).click();
    await dialog.getByRole("combobox", { name: labelsForCustomer.paymentMethod }).click();
    await page.getByRole("option", { name: labels.PaymentMethods.bankTransfer }).click();
    const amount = dialog.getByRole("textbox", { name: labelsForCustomer.amount, exact: true });
    if (locale === "km") {
      await amount.fill("0");
      await dialog.getByRole("button", { name: labels.Common.save, exact: true }).click();
      await expect(page.getByText(labelsForCustomer.invalidAmount)).toBeVisible();
    }
    await amount.fill("1");
    await dialog.getByRole("button", { name: labels.Common.save, exact: true }).click();
    await expect(page.getByText(labelsForCustomer.paymentSaved)).toBeVisible();
    await expect(page.getByText(labelsForCustomer.balance.replace("{amount}", after), { exact: false })).toBeVisible();
    await page.goto("/" + locale + "/customers/aging");
    await expect(page.getByRole("heading", { name: labelsForCustomer.aging })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: name })).toContainText(after);
  }
});
