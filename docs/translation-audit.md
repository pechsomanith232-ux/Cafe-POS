# English and Khmer form review

The login form, staff account editor and manager PIN dialog use messages in
`messages/en.json` and `messages/km.json`. Some errors returned directly by
server actions can still appear in English.

## Phase 0 verification

- Checked Customers and Purchasing → Suppliers under both /en and /km at 1280 × 800 and 390 × 844 in Edge. Search with no matches, add dialogs, Save, Cancel, Close and the offline alert passed. The narrow run passed after starting with a fresh test build cache.
- All 10 localization browser tests, 6 translation unit checks and TypeScript passed. The Next.js development server warned about runtime data during prerendering at NextIntlClientProvider. ESLint warned about React Compiler compatibility with TanStack Table.
- Shared table defaults and caller-supplied search and empty-state labels now have translations. Module-specific columns, dialog fields, validation errors and CSV headings remain in the queue below.

## Phase 0 terminology

Use these working terms when translating the next modules. Review them in
context with a fluent Khmer speaker during the final review.

| English | Khmer | Context |
| --- | --- | --- |
| Stock | ស្តុក | Quantity on hand |
| Unit | ឯកតា | Measurement or packaging |
| Goods receipt | បង្កាន់ដៃទទួលទំនិញ | Receiving goods from a supplier |
| Sales receipt | វិក្កយបត្រលក់ | Printed for the customer |
| Supplier return | ការប្រគល់ទំនិញទៅអ្នកផ្គត់ផ្គង់វិញ | Goods sent back |
| Refund | ការសងប្រាក់វិញ | Money returned to a customer |
| Outstanding balance | សមតុល្យមិនទាន់ទូទាត់ | Specify who owes whom |
| Customer owes | ប្រាក់ដែលអតិថិជនជំពាក់ | Receivable |
| Owed to supplier | ប្រាក់ជំពាក់អ្នកផ្គត់ផ្គង់ | Payable |
| Payment | ការទូទាត់ប្រាក់ | Money paid or received |

## Phase 1 inventory verification

- Added 215 English and Khmer messages covering stock items, categories, packaging, reorder levels, stock movements, adjustments, counts and branch transfers. CSV headings and built-in movement labels follow the current language.
- In Edge, tested a zero conversion factor and its correction at 390 × 844. On desktop, confirmed the same 50 ml in both locales, posted a count of 45 ml, sent and received 5 ml, and verified branch balances of 40 ml and 5 ml. Checked the movement history and adjustment reason in Khmer.
- TypeScript, inventory lint, six translation unit checks, the inventory workflow and ten existing language checks passed. The development prerender warning from Phase 0 remains.
- Unknown inventory errors use a general Khmer message. Some service errors are matched by English wording until stable error codes are available. Historical notes, product names and custom units retain their original text. The glossary still needs a fluent review.

## Phase 2 Purchasing

Supplier forms, receiving, direct purchases, returns, payments, supplier
statements and overdue balances use English and Khmer labels. Supplier names,
custom method names and stored notes retain their original text. Unknown
server errors use a general Khmer message. The existing Next.js development
prerender warnings can still appear on session-dependent pages.

The Edge test created a supplier and posted a $20 credit purchase at 390 × 844.
It verified the Khmer over-return error, posted a $4 return and recorded a $5
payment. Both locales showed $11 due. TypeScript, Purchasing lint, six translation
unit tests and 14 Purchasing integration tests passed.

## Phase 3 Menu management

English and Khmer cover menu categories, products, recipes, ingredient search,
modifier groups, images, branch prices and cost previews. Product and modifier
editors show when changes are unsaved. Menu names and other entered values keep
their original wording. Unrecognized server errors use a general Khmer message.

In Edge, the Khmer form rejected invalid selection limits at 390 × 844. The
product reopened with the modifier group, 100 ml of Fresh Milk and the saved
price. The English form showed the same price at desktop width. TypeScript,
menu lint, six translation unit checks and 15 menu integration tests passed.
The existing Next.js development prerender warning appeared during browser testing.

## Phase 4 Customers

Customer lists, create and edit forms, account balances, payment collection,
overdue balances and CSV headings use English and Khmer. Payment forms
show the current balance when reopened. Customer names, custom payment method
names and stored notes retain their wording. Unrecognized server errors use a
general Khmer message.

Edge verified the empty account at phone width, a $5 account charge, a rejected
zero payment in Khmer, and two $1 payments with confirmations in Khmer and
English. The account and overdue report agreed on the remaining balances of
$4 and $3. TypeScript, customer lint, six translation unit checks and seven
customer integration tests passed. The existing Next.js development prerender
warning appeared during the browser run.

## Phase 5 Settings

Branch, role and POS preferences use English and Khmer. The permission matrix
translates descriptions while retaining permission keys and stored role names.
Existing store profile, staff and account translations now cover more validation
and manager PIN feedback. Unknown server errors use a general Khmer message.

Edge verified the duplicate branch code error in Khmer at phone width, the
locked Owner role and unchanged permission identifiers, and a store name saved
in Khmer and reopened in English. The existing store-profile browser test,
TypeScript, Settings lint, six translation unit checks and 13 role and user
integration tests passed. The existing Next.js development prerender warning
appeared during the browser runs.

## Phases 6 and 7 Reports and final review

Report headings, filters, empty states, column labels and CSV headings use
English and Khmer. Built-in movement, order and payment labels follow the
selected language. Printable reports hide the report navigation and wrap table
headings to fit the page. The POS refund estimate and kitchen loading message
also follow the active language.

The cross-module browser workflow received Fresh Milk, used 200 ml in a recipe,
recorded a sale and found it in the sales report. Switching languages
preserved the route, branch and date filters, and row values. The Khmer report
table fit the print viewport. A second browser check loaded all 16 Khmer report
routes and verified their headings.

TypeScript, lint and 152 unit tests passed. All 21 browser tests and 249
integration tests passed across the full runs and targeted reruns. The till
check now selects its own order in shared test data. The permission matrix
supplies the default locale when invoking actions outside Next.js. The existing
Next.js prerender and TanStack Table warnings remain.

## Remaining review

A fluent Khmer wording review is still pending. An exhaustive review of every
runtime error was outside the form audit. User-entered names, notes and custom
labels are displayed as stored.
