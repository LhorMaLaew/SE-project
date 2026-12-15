# ADR-0001: Generate DB migrations before building the backend image
- Status: accepted
- Date: 2026-12-15

## Context
The first deploy of the sample app to the CMU server (group SE03) returned HTTP 500 on `/api/todo`
(`relation "todo" does not exist`). `logs/migration.log` ended with `Command failed with exit code 1` and no reason.
Postgres logged no error and the DB user/schema/permissions were correct. The image had no `db/migration`
folder because the upstream repo git-ignores `migration/`, so `drizzle-kit migrate` had nothing to apply.

## Decision
Run `pnpm db:generate` before every image build, so the image contains `db/migration`
(SQL files + `meta/_journal.json`), and keep using `db:migrate` at container start. Do not use `db:push` in deployments.

## Consequences
- Schema changes are versioned SQL files applied in order and reproducible on any environment.
- The build steps are documented in `deploy/README.md`; when the real app is chosen, commit its migration
  files (or generate them in CI) instead of relying on a manual step.
- A DB created earlier with `db:push` conflicts with the first migration and must be reset (test data only).
