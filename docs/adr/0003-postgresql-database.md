# ADR-0003: PostgreSQL as the only database
- Status: accepted
- Date: 2026-12-27
- Deciders: team (data model owner: Nattapat Jantain)
- Related: ADR-0001 (migrations), ADR-0002 (tech stack), #15, #17, #22, #27, #28, #42, #43

## Context
Ngan Tun stores users, jobs, applications, work logs and sPLO scores. These records depend on each other:
a score belongs to an evaluation, which belongs to an application, which belongs to a student and a job.
The CSV export (#28) and the student summary (#21) join most of them.

The database has to meet these needs:
- **Correct hours and scores.** Weighted hours go to the Scholarship System and scores go to ENGiNX, so a duplicate application,
  a multiplier outside 1.0-2.0 or a level outside 1-4 must never be saved, even if the API has a bug.
- **Personal data.** Resumes and evaluations may be read only by the student, the job's poster and SD Admin (#25).
- **Rules that are not final.** The sub-criteria limit (#42) and the hours per scholarship tier (#43) are waiting for the client.
- **Hosting.** One faculty VM running Docker Compose. `deploy/docker-compose.yml` already runs `postgres:18-alpine`.

## Decision
Use **PostgreSQL 18** as the only database. The schema is written with Drizzle ORM (chosen in ADR-0002) in
`apps/api/src/db/schema.ts`. The generated SQL files in `apps/api/migrations/` are committed and applied as described in ADR-0001.

Rules for the data model:
1. **The database enforces rules that fit in one row or one unique key**, with unique, foreign key and check constraints. Rules that
   span tables, such as "the job multiplier must not exceed the category cap", are enforced and tested in the API.
2. **Approved hours do not change later.** The job's multiplier is copied to the work log on approval. Generated columns calculate
   `hours` and `weighted_hours` and round them once, as defined in `docs/api/openapi.yaml`, so the summary and the export use the same numbers.
3. **Pending client rules are data.** The sub-criteria limit is in `settings` and the required hours are in `scholarship_tiers`.
4. **Resume files are not stored in the database.** `applications` keeps only the file key. The PDF is in the resume volume and is
   served by the API after a permission check.
5. **The sPLO rubric is versioned**, and each job keeps the version it was published with, so old scores keep their meaning (#37).

## Alternatives considered
| Option | Pros | Cons |
|---|---|---|
| **PostgreSQL (chosen)** | Relational; strong constraints and generated columns; already in the Compose file and CI | Every schema change needs a migration |
| MySQL / MariaDB | Also relational and widely known | No clear gain for this project; the Compose file, init script and CI service would have to change |
| MongoDB | Flexible documents for rubrics and answers | Our data is relational; the database does not enforce references between collections |
| SQLite | No server to run | One writer at a time, which is a risk under the 50-user load in #26 |
| Resumes inside PostgreSQL (`bytea`) | One backup covers everything | Up to 5 MB per application makes the database and its dumps grow quickly |

## Consequences
Positive:
- Invalid or duplicate records are rejected even when a check is missed in the API.
- Export and summary are plain SQL joins over one source of truth.
- Local development, CI and staging run the same PostgreSQL version.

Negative and risks:
- Two branches that both add a migration can conflict; the later branch regenerates its migration.
- The database does not know who is asking. Access control (#25) depends on API checks, and those need tests for each role.
- `pg_dump` does not include resumes, so the resume volume needs its own backup.
- Work that passes midnight must be logged as two entries, because a work log has one date.

## Related NFRs
- #25 PDPA access control: `applications.student_id` and `jobs.poster_id` give the API what it needs to decide between HTTP 200 and 403.
  The file key is never returned to the client.
- #26 Response time (95% of requests within 2.0 s, 50 concurrent users): indexes cover the job board filters, a poster's jobs,
  a student's applications and work logs by status and date. To be measured on staging.
