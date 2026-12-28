# ADR-0005: PDPA Access Control (RBAC) and Automated Secret Scanning

- Status: accepted
- Date: 2026-12-25
- Deciders: Thanik Sirithon (670610704 — QA Lead & Scrum Master), LhorMaLaew team

## Context

**Ngan Tun** stores and processes sensitive student data—specifically PDF resumes (`#17`) and sPLO V5 competency evaluations (`#27`)—for the Student Development Unit, Faculty of Engineering, Chiang Mai University. Under Thailand's Personal Data Protection Act (PDPA) and Proposal Appendix A, unauthorized access to student files or exposure of credentials in our shared TypeScript monorepo (`pnpm workspace`: `apps/api`, `apps/web`, `packages/shared`) is unacceptable. This decision supports `#23`, `#25`, `#35`, `#17`, and `#27` (Proposal Risk #4).

## Decision

We enforce server-side RBAC and resource-ownership checks in `apps/api` (Express + Drizzle + Zod), restrict all non-production environments to synthetic/anonymized data, and enable Dependabot and GitHub Secret Scanning on the repository, reviewing open alerts before each release.

### 1. Server-Side RBAC & Ownership Middleware (`#25`, `#35`)
- Implement centralized authentication and role/ownership middleware in `apps/api` (Node + Express + TypeScript) using **Zod** for request validation and **Drizzle ORM** (PostgreSQL) to verify resource ownership on every request.
- Serve student PDF resumes only through authenticated backend endpoints (never unauthenticated public URLs). Unauthorized requests return **`HTTP 403 Forbidden`** with a generic error body and **zero leaked file data or metadata**.

| Role / Caller | Student PDF Resume (`#17`) | sPLO V5 Evaluation (`#27`) | Expected API Status |
| :--- | :--- | :--- | :--- |
| **SD Admin** | Read all | Read all | `HTTP 200` |
| **Owning Job Poster** (poster of that job) | Read applicants' resumes for own job | Read & write evaluations for own job | `HTTP 200` |
| **Unrelated Job Poster** | Denied | Denied | `HTTP 403 Forbidden` |
| **Owning Student** | Read / upload own resume | Read own evaluation | `HTTP 200` |
| **Other Student** | Denied | Denied | `HTTP 403 Forbidden` |

### 2. Strict Synthetic & Anonymized Data Policy (PDPA)
- All local seeds, automated test fixtures (`Vitest`, `Supertest`, `Playwright`), staging deployments, client review recordings, and Public Demo Day environments use strictly synthetic or anonymized sample data—never real student personal data, real resumes, or actual evaluation scores.

### 3. Repository Security & Secret Scanning (`#23`)
- Enable **GitHub Dependabot** and **GitHub Secret Scanning with push protection** on the `LhorMaLaew/SE-project` repository, and review open alerts before each release.
- Block `.env` and credential files via `.gitignore`; keep only sanitized placeholders in `deploy/.env.example`, verify `deploy/logs/migration.log` contains no secrets or real data, and inject runtime secrets solely via environment variables / GitHub Actions Secrets.
- Verify access control (`HTTP 200` vs `HTTP 403`) via automated `Supertest` integration tests in CI and enforce **0 unresolved critical/high alerts** and **0 exposed secrets** in `docs/definition-of-done.md` and `.github/pull_request_template.md`.

## Alternatives considered

| Option | Pros | Cons |
| :--- | :--- | :--- |
| **Express RBAC & ownership middleware + GitHub native security (Chosen)** | Directly testable with `Supertest` (`200`/`403`), integrates cleanly with Drizzle/Zod, zero extra infrastructure cost, and easy to extend for `Co-evaluator` in Release 2 (`#47`). | Every new endpoint handling student records must explicitly attach the middleware and include negative (`403`) tests. |
| **PostgreSQL Row-Level Security (RLS)** | Strong isolation enforced directly inside the database engine. | Adds session-context and testing complexity with Drizzle ORM for a 7-person, one-semester team and is harder to adapt for Release 2 `Co-evaluator` rules. |
| **Public/obfuscated file URLs for PDF resumes** | Simple file serving with minimal backend overhead. | Cannot enforce per-request `HTTP 403` ownership checks (`#25`) or stop unauthorized access if a URL leaks. |
| **Frontend-only route guards (`apps/web`) & manual secret review** | Fast to prototype in the UI without backend middleware. | Easily bypassed via direct REST API calls to `apps/api`; manual review alone misses accidental `.env` or key commits (`#23`). |

## Consequences

- **Becomes easier:** Automated, repeatable verification of `#25` in CI (`Supertest`) and repository-level security monitoring for `#23` via the GitHub Security tab; clear PDPA protection across staging and Public Demo Day; straightforward addition of `Co-evaluator` permissions (`#47`) in Release 2.
- **Becomes harder:** Adding new student-data endpoints requires wiring ownership middleware and writing negative (`403`) integration tests; Dependabot alerts require periodic triage before each release across Sprints 1–4.
- **Risks accepted:**
  - Authorization relies on developers consistently applying the Express middleware to protected routes—mitigated by mandatory PR review (`≥ 1` approval), `docs/definition-of-done.md`, and `Supertest` RBAC checks in CI.
  - GitHub Secret Scanning and branch protection depend on the repository remaining public on the GitHub Free plan; if the repository is moved to private on a free plan, both features become unavailable and must be replaced with alternatives (e.g., CI-based secret scanning such as Gitleaks/TruffleHog and stricter manual review enforcement).

## Related NFRs

- **`#23` (CI security and secret scanning setup):** Directly supported by enabling Dependabot and GitHub Secret Scanning with push protection on the repository, reviewing open alerts before each release, blocking `.env`/mock keys via `.gitignore`, and enforcing 0 critical/high alerts and 0 exposed secrets in DoD.
- **`#25` (PDPA access control for student resumes and evaluation records):** Directly supported by Express server-side RBAC/ownership middleware returning `HTTP 200` for authorized roles and `HTTP 403 Forbidden` with zero leaked data for unauthorized users, verified via `Supertest`.