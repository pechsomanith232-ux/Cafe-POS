# Frontend / backend folders — design

Date: 2026-11-29. Status: approved by the owner (option 1: rename folders inside the same app).

## Intent
Make the split between screens, API and business logic visible in the folder names, like a classic backend/frontend project, without changing how the app runs.

## Approaches considered
1. **Rename folders inside the one Next.js app (chosen).** Clear separation, no behaviour change, about a day.
2. Monorepo packages (`apps/web`, `packages/core`). Stricter boundaries; more tooling for no user-visible gain now.
3. Separate backend server + REST API. Weeks of work (every server action, auth, tests, two deployments); only worth it if another client needs the backend.

## Design
- `backend/` (server only): `db/` (from `db/`), `services/`, `queries/`, `reports/` (from `lib/…`), and the server-only files `auth`, `auth-users`, `context`, `context-builder`, `permissions`, `storage`, `branch-defaults`, `health`, `menu-access` (from `lib/`).
- `frontend/components/` (from `components/`).
- `app/` keeps its name (Next.js requires it): pages under `app/[locale]`, API under `app/api`, server actions beside their pages.
- `lib/` keeps code shared by browser and server (domain, validators, pos, format, utils, dates, csv, errors, action-result, auth-client, branch-settings, nav, permissions-catalog, safe-redirect).
- Moves use `git mv`. Imports `@/lib/<moved>` → `@/backend/<moved>`, `@/db` → `@/backend/db`, `@/components` → `@/frontend/components`. Config follows: package.json db scripts, drizzle.config.ts schema, instrumentation.ts, components.json aliases, the i18n guard test's scanned folders. README layout and docs/business-logic.md code map updated.

## Non-goals
No logic, URL, database or behaviour change. `drizzle/` stays at the root.

## Verification
typecheck, lint, unit, integration, e2e, production build; a browser check of login, dashboard and POS.
