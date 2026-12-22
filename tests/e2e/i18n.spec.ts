import { expect, test, type Page } from "@playwright/test";
import en from "../../messages/en.json";
import km from "../../messages/km.json";
import { OWNER } from "./fixtures";

// Fills the login form by field id, so it works in either language.
async function signIn(page: Page) {
  // The form only signs in once its JavaScript has loaded (a cold dev compile can take a while).
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(OWNER.email);
  await page.locator("#password").fill(OWNER.password);
  await page.locator('button[type="submit"]').click();
}

async function signedInAt(page: Page, path: string) {
  await page.goto(path);
  await expect(page).toHaveURL(/\/login/);
  await signIn(page);
  await expect(page).not.toHaveURL(/\/login/);
}

test("/ goes to the English login when signed out", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/:\d+\/en\/login(\?|$)/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("Khmer login validates locally and accepts a username", async ({ page }) => {
  await page.goto("/km/login");
  await page.waitForLoadState("networkidle");
  const submit = page.locator('button[type="submit"]');
  await submit.click();
  await expect(page.getByText(km.Login.errors.identifierRequired)).toBeVisible();
  await page.getByLabel(km.Login.email).fill(" OWNER ");
  await submit.click();
  await expect(page.getByText(km.Login.errors.passwordRequired)).toBeVisible();
  await page.locator("#password").fill("incorrect");
  await submit.click();
  await expect(page.getByText(km.Login.errors.wrongCredentials)).toBeVisible();
  await page.locator("#password").fill(OWNER.password);
  await submit.click();
  await expect(page).toHaveURL(/\/km\/dashboard/, { timeout: 60_000 });
});

test("Khmer login page", async ({ page }) => {
  await page.goto("/km/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "km");
  await expect(page.locator('button[type="submit"]')).toHaveText(km.Login.submit);
  const font = await page.locator("body").evaluate((el) => getComputedStyle(el).fontFamily);
  expect(font).toContain("Noto Sans Khmer");
});

test("deep link returns after login in the same locale", async ({ page }) => {
  await page.goto("/km/inventory/items");
  await expect(page).toHaveURL(/:\d+\/km\/login\?next=/);
  await signIn(page);
  // Anchored to the port so /km/km/… (double prefix) fails.
  await expect(page).toHaveURL(/:\d+\/km\/inventory\/items$/);
});

test("sidebar links keep the locale", async ({ page }) => {
  await signedInAt(page, "/km/dashboard");
  await expect(page).toHaveURL(/:\d+\/km\/dashboard$/);
  const links = page.locator("aside a[href]");
  await expect(links.first()).toBeVisible();
  const hrefs = await links.evaluateAll((els) => els.map((a) => a.getAttribute("href") ?? ""));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) expect(href).toMatch(/^\/km\//);
});

test("switching language keeps the page and query", async ({ page }) => {
  await signedInAt(page, "/en/inventory/movements?type=sale");
  await expect(page).toHaveURL(/:\d+\/en\/inventory\/movements\?type=sale$/);
  // The language choice lives in My profile → Preferences (opened from the sidebar footer).
  await page.locator('aside button[aria-haspopup="dialog"]').click();
  await page.getByRole("button", { name: "Preferences" }).click();
  await page.getByRole("radio", { name: "ខ្មែរ" }).click();
  await expect(page).toHaveURL(/:\d+\/km\/inventory\/movements\?type=sale$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "km");
});

test("unknown locale and path are 404", async ({ page }) => {
  // Signed in, so the login redirect doesn't hide the 404.
  await signedInAt(page, "/en/dashboard");
  expect((await page.goto("/fr/pos"))?.status()).toBe(404);
  expect((await page.goto("/en/nope"))?.status()).toBe(404);
});

test("the POS opens in Khmer", async ({ page }) => {
  await page.goto("/km/pos");
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveURL(/\/km\/login/);
  await signIn(page);
  await expect(page).toHaveURL(/\/km\/pos/);
  await expect(page.getByRole("button", { name: km.Pos.shift.open })).toBeVisible();
  await expect(page.getByLabel(km.Pos.shift.floatAria.replace("{currency}", "USD"))).toBeVisible();
});

for (const [locale, labels] of [["en", en.Common], ["km", km.Common]] as const) {
  test(`shared tables and dialogs in ${locale}`, async ({ page, context }) => {
    await signedInAt(page, `/${locale}/customers`);
    for (const [path, search, add] of [
      ["customers", labels.searchCustomers, labels.newCustomer],
      ["purchasing/suppliers", labels.searchSuppliers, labels.newSupplier],
    ]) {
      if (path !== "customers") await page.goto(`/${locale}/${path}`);
      await page.waitForLoadState("networkidle");
      await page.getByRole("textbox", { name: search }).fill("no-matching-record-9381");
      await expect(page.getByText(labels.noResults)).toBeVisible();
      await page.getByRole("button", { name: add }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByRole("button", { name: labels.save })).toBeVisible();
      await expect(dialog.getByRole("button", { name: labels.cancel })).toBeVisible();
      await dialog.getByRole("button", { name: labels.close, exact: true }).click();
      await expect(dialog).toBeHidden();
    }
    await context.setOffline(true);
    await expect(page.getByText(labels.offline)).toBeVisible();
    await context.setOffline(false);
    await expect(page.getByText(labels.offline)).toBeHidden();
  });
}
