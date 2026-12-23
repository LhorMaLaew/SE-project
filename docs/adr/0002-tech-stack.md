# ADR-0002: Tech stack for Ngan Tun
- Status: proposed (to be confirmed at the team meeting on 2026-12-25)
- Date: 2026-12-24
- Deciders: team (Tech Lead: Kamin Inthanon)

## Context
Ngan Tun is a web platform for work-study job posting, application, weighted hour logging, sPLO V5 rubric evaluation and CSV/API export
(see `docs/prd.md`). It has three roles (SD Admin, Job Poster, Student), PDF resume upload, PDPA-sensitive data and no real-time or ML needs.

Constraints:
- **Course**: one repository per team; GitHub Actions runs build, lint, unit and integration tests on every PR; `main` deploys to staging;
  one-command or CI-based deploy; tests must grow every sprint; OpenAPI file, DB schema file and C4 diagrams are graded.
- **Server**: faculty VM (group SE03, frontend port 6003) running Docker Compose with PostgreSQL. A working deployment based on the
  instructor's template (`deploy/`) already exists. The VM is reachable only from the CMU network/VPN.
- **Team** (Team CV): TypeScript/JavaScript, React, Vite, Tailwind, Next.js, Express.js, Laravel, Spring Boot, PostgreSQL, Docker,
  GitHub Actions, Postman/Bruno. 3 backend, 2 frontend/UX, 1 QA, 1 Tech Lead.
- **Schedule**: test plan 27 Dec, SRDS Part 2 (design baseline) 3 Jan, Sprint 1 mini demo 7 Jan, Release 1 tag 7 Feb.

## Options considered
| Option | Pros | Cons |
|---|---|---|
| **A. TypeScript: Express + Drizzle + PostgreSQL, React + Vite + Tailwind (nginx), Docker Compose** | Matches instructor template and the working deployment; one language across the team; most members already use it; TA can help | Two services to maintain; migrations must be committed (see ADR-0001) |
| B. Next.js full-stack + PostgreSQL | One deployable unit; familiar to some members | Differs from template (new compose/nginx setup); mixes UI and API concerns, harder to split work by role |
| C. Laravel (Blade/Inertia) or Spring Boot + React | Strong frameworks; some members experienced | Only part of the team knows them; splits the team; separate CI/test toolchains |
| D. Supabase / Firebase (BaaS) | Fast to start | Data would live outside the faculty server (PDPA); conflicts with the Docker deploy requirement |

## Decision (proposed)
Option A, in a **monorepo** (one repository per team): `apps/api`, `apps/web`, `deploy/`, `docs/`.
- Backend: Node.js + TypeScript, Express, Drizzle ORM, PostgreSQL. **Migration files are committed** and applied on container start.
- Frontend: React + Vite + Tailwind, served by nginx, proxying `/api` to the backend (as in the template).
- API contract: OpenAPI file in `docs/architecture/`; DB schema file linked from docs.
- Testing: Vitest (unit), Supertest (API integration), Playwright (end-to-end, QA); ESLint + Prettier; coverage reported in CI.
  The `Tests` field on the board links each finished item to its test (RTM).
- CI/CD: GitHub Actions builds, lints and tests on every PR; images built on `main` and pushed to a registry; staging update strategy
  to be decided (see Open points).

## Open points (to settle at the meeting)
1. **Staging deploy path**: GitHub-hosted runners cannot SSH into a private VPN address. Candidates: self-hosted runner on the VM
   (outbound connection only), or the VM pulling new images itself. Not yet tested on the faculty VM.
2. **Image registry**: GHCR under the organization vs. a personal Docker Hub account.
3. **Authentication for Release 1**: email + password with synthetic users, or CMU OAuth (to confirm with the client; tracked in the spike #36).
4. **Private repository**: the syllabus requires a private repo with the instructor as a Read collaborator; check branch protection on the free organization plan.

## Consequences
- Reuses a deployment path that is already proven on the faculty VM, reducing Sprint 0 risk.
- Everyone can contribute PRs in one language; roles map to areas (api, web, tests, deploy).
- Needs discipline on migrations, OpenAPI and test growth, all of which are graded.
- If the team picks another option, this ADR is superseded by a new one and `deploy/` must be adapted.
