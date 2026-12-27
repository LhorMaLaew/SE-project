# ADR-0002: Architecture style and tech stack
- Status: accepted
- Date: 2026-12-27 (proposed 2026-12-24)
- Deciders: team (Tech Lead: Kamin Inthanon)
- Related: ADR-0001 (migrations), ADR-0003 (database), #34, #35, #36, #23, #25, #26

## Context
Ngan Tun is a web platform for work-study job posting, application, weighted hour logging, sPLO V5 rubric evaluation and CSV/API export
(see `docs/prd.md`). It has three roles (SD Admin, Job Poster, Student), PDF resume upload, PDPA-sensitive data and no real-time or ML needs.
It is a data-centred application: most of its value is in relational data (students, jobs, applications, hours, scores) and in reports over it.

Constraints:
- **Course**: one repository per team; GitHub Actions runs build, lint, unit and integration tests on every PR; `main` deploys to staging;
  one-command or CI-based deploy; tests must grow every sprint; OpenAPI file, DB schema file and C4 diagrams are graded; every member
  merges code or test PRs each sprint.
- **Hosting**: a faculty VM running Docker Compose, reachable only from the CMU network/VPN.
- **Team** (Team CV): TypeScript/JavaScript, React, Vite, Tailwind, Next.js, Express.js, Laravel, Spring Boot, PostgreSQL, Docker,
  GitHub Actions, Postman/Bruno. 3 backend, 2 frontend/UX, 1 QA, 1 Tech Lead.
- **Schedule**: test plan 27 Dec, SRDS Part 2 (design baseline) 3 Jan, Sprint 1 mini demo 7 Jan, Release 1 tag 7 Feb, with two reading weeks in between.

## Decision
Use TypeScript end to end with a separate API and web app (option A below), in a **monorepo** (pnpm workspace; one repository per team).

| Layer | Choice |
|---|---|
| Repository layout | `apps/api`, `apps/web`, `packages/shared` (shared zod schemas and types), `deploy/`, `docs/` |
| Database | PostgreSQL (details in ADR-0003) |
| ORM and migrations | **Drizzle ORM and drizzle-kit**; migration SQL files are **committed** and applied on container start (ADR-0001) |
| Backend | Node.js, TypeScript, Express; request validation with zod |
| API contract | REST, described by an OpenAPI file in `docs/api/openapi.yaml` |
| Authentication (Release 1) | Email and password with synthetic accounts for all roles, server-side session in an HttpOnly cookie; only password hashes are stored. CMU sign-in may be added later (decided 2026-12-27, #35) |
| Frontend | React, Vite, TypeScript, Tailwind CSS, TanStack Query, React Hook Form; served by nginx, which proxies `/api` to the backend |
| Testing | Vitest (unit), Supertest (API integration against a real PostgreSQL), Playwright (end-to-end, QA); the board's `Tests` field links each finished item to its test (RTM) |
| Quality | ESLint, Prettier, `tsc --noEmit`; coverage reported in CI |
| Delivery | Docker images for api and web; GitHub Actions builds, lints and tests every PR and builds images on `main`; staging update path in Open points |

Why Drizzle: the schema is written in TypeScript and queries stay close to SQL, which suits the reporting needs (weighted hours per student
per semester, audit log, CSV export). It needs no client generation step, and `drizzle-zod` can reuse
table definitions for validation. Prisma was the main alternative: it has strong migration tooling and documentation, but it adds its own
schema language and a client generation step to every build, and its query API is further from SQL.

## Alternatives considered
| Option | Pros | Cons |
|---|---|---|
| **A. TypeScript, separate API and web in one monorepo: Express + Drizzle + PostgreSQL, React + Vite + Tailwind** | One language; backend and frontend can work in parallel against an OpenAPI contract; API is testable on its own; C4 containers map one-to-one to what runs | Two applications to build and deploy; contract can drift from code |
| B. Next.js full-stack + PostgreSQL | One deployable unit; familiar to some members | UI and API in one codebase, so work is harder to split by role; contract is implicit; harder API-level testing for QA |
| C. Laravel (Blade/Inertia) or Spring Boot + React | Strong frameworks; some members experienced | Only part of the team knows them; splits the team; separate CI and test toolchains |
| D. Supabase / Firebase (BaaS) | Fast to start | Business rules would sit in database policies that are hard to test; student data leaves the team's control (PDPA); NoSQL (Firebase) fits relational reports poorly |

## Open points (do not change the stack)
1. **Staging deploy path**: GitHub-hosted runners cannot SSH into a private VPN address. Candidates: self-hosted runner on the VM
   (outbound connection only), or the VM pulling new images itself. Not yet tested on the faculty VM.
2. **Image registry**: GHCR under the organization vs. a personal Docker Hub account.
3. **Private repository**: the syllabus requires a private repo with the instructor as a Read collaborator; check branch protection on the free organization plan.

## Consequences
Positive:
- Backend and frontend start in parallel once the OpenAPI contract is agreed; QA can test the API before the UI exists.
- Everyone can contribute PRs in one language; roles map to areas (api, web, tests, deploy), which supports the individual contribution rule.
- Shared zod schemas keep validation consistent between api and web.

Negative and risks:
- Two applications and a shared package to maintain; CORS or proxy and session handling must be set up.
- OpenAPI can drift from the code; mitigate by validating requests and responses against it in CI (to be set up in #34).
- Drizzle is younger than Prisma and may be less familiar; mitigate with a short spike at the start of Sprint 1 and a schema review.
- If the team picks another option, this ADR is superseded by a new one and `deploy/` must be adapted.

## Related NFRs
- #23 CI security and secret scanning: one monorepo gives one CI pipeline, with Dependabot and secret scanning enabled on it.
- #25 PDPA access control: role checks are enforced in API middleware, never only in the UI, and tests cover every role.
- #26 Response time: PostgreSQL with indexed queries and a simple two-tier design, measured on staging.
