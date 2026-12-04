## Agent skills

### Issue tracker

Issues live in GitHub Issues for `GaboDotCodes/tadap-onboarding`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Code

pnpm monorepo: `apps/api` (Hono), `apps/web` (Vue 3), `packages/schemas` (shared zod contract). Rules in `CODING_STANDARDS.md`.

Checks: `pnpm lint`, `pnpm typecheck`, `pnpm test` (API + view seams), `pnpm e2e` (Playwright; starts its own servers unless `E2E_BASE_URL` is set). Full stack: `docker compose up --build` → http://localhost:8080.
