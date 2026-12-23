# Café POS English and Khmer translation plan

Work through one module at a time. Each checkbox represents a separate change that can be reviewed and tested independently. Check it off only after the module passes the completion checks below. Use the [form audit](translation-audit.md) as the starting file list.

## Work queue

- [x] **0. Shared controls and terminology** — Review common buttons, table search and pagination, dialogs, loading states, permission messages and accessible labels. Fix the shared component once where all callers use the same wording. Agree on Khmer terms for stock, units, receipts, returns, outstanding balances and payments. Distinguish goods receipts from sales receipts. Verify a shared table and dialog on two different screens.

- [x] **1. Inventory** — Start with the item list, item editor and packaging units. Continue with branch stock, movements, adjustments, counts and transfers. Translate stock status, reason labels, unit conversion hints and quantity errors. Reuse existing `ItemSale` messages. Test creating an item, entering an invalid conversion, correcting it, counting stock and transferring it between branches. Confirm quantities are unchanged when switching languages.

- [x] **2. Purchasing** — Cover suppliers, receiving, direct purchases, returns, supplier payments and unpaid balances by age. Reuse inventory terms for units and quantities. Test a credit purchase, partial return and partial payment. Compare the remaining balance in both languages and check the error for returning too many items.

- [x] **3. Menu management** — Cover categories, product lists and editors, photos, recipes, ingredient search, sizes, extras and modifier groups. Translate empty search results, selection limits and warnings about unsaved changes. Test creating a product, adding an ingredient and modifier, correcting an invalid selection limit and reopening the saved product.

- [x] **4. Customers** — Cover customer search, creation, editing, account details, payment collection and overdue balances. Keep customer debt distinct from money owed to suppliers. Test a customer with no transactions and one with an outstanding balance. Record a partial payment and verify the balance and payment confirmation in both languages.

- [x] **5. Settings** — Cover branches, roles, permission descriptions, POS preferences and store profile fields. Recheck staff creation, manager PIN and account forms for remaining server errors. Test a duplicate branch code, a restricted role change and saving a store profile. Confirm that stored names and permission identifiers stay intact.

- [ ] **6. Reports** — Reuse `ReportsLibrary` and `ShiftReport`. Translate filters, date ranges, headings, columns, totals, empty results and print views. Review all 16 report pages in the groups below. Use identical branch and date filters to compare figures across languages. Check printable output for clipped Khmer text.
  - [ ] Sales, sales by item, profit, payments and voids/refunds
  - [ ] Staff, shifts and branch comparison
  - [ ] Stock valuation, usage, waste, reorder and direct purchases
  - [ ] Supplier aging, supplier statements and customer statements

- [ ] **7. Final cross-module review** — Fix the remaining POS order estimate in `order-tools.tsx`. Follow an item from purchasing through a recipe, sale and report. Switch languages on a filtered page and verify that the route and query survive. Check Khmer wording in context with a fluent reviewer and record any outstanding issues in the audit.

## Completion checks for each module

1. Review its routes under `app/[locale]/(app)`, reusable controls under `frontend/components`, validation schemas and server action responses. Include tooltips, page titles, screen-reader text, confirmations and failure states.
2. Add matching keys to `messages/en.json` and `messages/km.json`. Use the existing next-intl setup and named placeholders for dynamic values. Translate known errors through stable error codes or field validation types. Use a localized fallback for unexpected failures.
3. Keep user-entered data, SKUs, currency codes, calculations and stored values intact. Translate display labels for built-in statuses. Compare the same records in both languages on narrow and desktop layouts.
4. Add or extend a Playwright check for the module's main workflow and one failure state. Use the disposable test database for data-changing scenarios. Check the rendered Khmer wording directly. Matching message keys alone cannot detect untranslated English.
5. Run the checks below, plus the module's Playwright spec. Record the tested routes, results and any remaining English in the audit before marking the module complete.

```powershell
pnpm typecheck
pnpm test tests/unit/messages.test.ts tests/unit/i18n-guard.test.ts
pnpm test:e2e tests/e2e/i18n.spec.ts
```

After the final review, run the full lint, unit, integration and browser suites.
