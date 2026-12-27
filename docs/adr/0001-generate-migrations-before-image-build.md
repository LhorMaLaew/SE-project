# ADR-0001: Generate DB migrations before building the backend image
- Status: accepted
- Date: 2026-12-15 (updated 2026-12-27: template sections added, wording aligned with ADR-0002)
- Deciders: Tech Lead

## Context
The first deploy of the sample app to the CMU server (group SE03) returned HTTP 500 on `/api/todo`
(`relation "todo" does not exist`). `logs/migration.log` ended with `Command failed with exit code 1` and no reason.
Postgres logged no error and the DB user/schema/permissions were correct. The image had no `db/migration`
folder because the upstream repo git-ignores `migration/`, so `drizzle-kit migrate` had nothing to apply.

## Decision
Run `pnpm db:generate` before every image build, so the image contains `db/migration`
(SQL files + `meta/_journal.json`), and keep using `db:migrate` at container start. Do not use `db:push` in deployments.

For Ngan Tun itself (ADR-0002), run `drizzle-kit generate` whenever the schema changes and **commit** the generated files in the same
pull request. The image build then uses the committed files and generates nothing.

## Alternatives considered
| Option | Pros | Cons |
|---|---|---|
| **Generate migration files and ship them in the image (chosen)** | Ordered, reviewable SQL; the same result on every environment | A step to remember when the schema changes |
| `drizzle-kit push` against the server database | No files to manage; it was the quick fix used on 15 Dec | No history or review; can change or drop data without a record; must be run by hand after each deploy |
| Generate migrations inside the container at start | Nothing to commit | Each environment could produce different files; needs development tools at run time |

## Consequences
- Schema changes are versioned SQL files applied in order and reproducible on any environment.
- The build steps for the sample app are in `deploy/README.md`. Ngan Tun does not depend on that manual step because its migration
  files are committed.
- A schema change without its migration file would break staging; reviewers check for it until CI does (#34).
- A DB created earlier with `db:push` conflicts with the first migration and must be reset (test data only).

## Related NFRs
- #23 CI security and secret scanning: migration SQL goes through the same pull request review and CI checks as code.
- #25 PDPA access control: changes to tables that hold personal data are visible in review and never applied by hand.
