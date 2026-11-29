# Frontend / backend folders Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Rename folders into `frontend/`, `backend/`, `lib/` (shared) and `app/` (pages + API) with no behaviour change.
**Spec:** `docs/superpowers/specs/2026-11-29-frontend-backend-folders-design.md`

## Global Constraints
- `git mv` for every move; no logic edits beyond import paths and config paths.
- Exact-match import rewrites (e.g. `"@/lib/auth"` must not touch `"@/lib/auth-client"`; `"@/lib/permissions"` must not touch `"@/lib/permissions-catalog"`; `"@/lib/context"` must not touch `"@/lib/context-builder"` except by its own rule).

## Review Focus
1. A string path (not an import) still pointing at an old folder: package.json scripts, drizzle.config.ts, instrumentation.ts, components.json, vitest include, tests that read files by path (i18n guard).
2. A relative import in a moved file that crosses the new boundary (e.g. `./permissions-catalog` from `backend/permissions.ts`).
3. `vi.mock("@/lib/…")` paths in tests: a stale mock path silently stops mocking.
4. Client components importing a backend module as a value (it must stay type-only).
5. Production start: migrations still run from `backend/db` via instrumentation.

### Task 1: Move and rewrite
- [ ] `git mv` per the spec.
- [ ] Rewrite imports with one script over app/, frontend/, backend/, lib/, i18n/, tests/, root config files.
- [ ] Fix boundary-crossing relative imports reported by `pnpm typecheck`.
- [ ] Update config paths and the i18n guard folders; update README and docs/business-logic.md.
- [ ] Run: `pnpm typecheck`, `pnpm lint`, `pnpm test` — all pass. Commit `refactor: separate frontend, backend and shared code into folders`.

### Task 2: Verify
- [ ] `pnpm test:int`, `pnpm test:e2e`, `pnpm build`, `pnpm db:migrate` (no-op) — all pass.
