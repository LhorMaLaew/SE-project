# Definition of Done

**Project:** Ngan Tun (SD - Fastwork) — Team หล่อมาแล้วคร้าบบบ (`LhorMaLaew/SE-project`)  
**Owner:** Thanik Sirithon (`670610704` — QA Lead & Scrum Master)  
**Synchronized With:** `.github/pull_request_template.md`

A Product Backlog Item (PBI), NFR, or bug fix is considered **Done** only when all 7 verifiable criteria below are satisfied before merging into `main` or including the increment in a release tag (`v1.0.0` / `v2.0.0`).

| # | Criterion | How It Is Checked | Related Policy / NFR |
| :--- | :--- | :--- | :--- |
| 1 | **Acceptance criteria verified:** All Given/When/Then acceptance criteria (including at least 1 failure or edge case) on the linked GitHub Issue are implemented and verified. | Reviewer checks the PR against the linked issue's acceptance criteria and confirms edge/failure cases pass. | Product Backlog DoR |
| 2 | **Peer-reviewed Pull Request:** Changes are submitted from a short-lived branch via PR into `main` with **≥ 1 approving review** from a teammate (no direct pushes to `main`). | Enforced by GitHub branch protection rules on `main`. | GitHub Flow (Syllabus Sec. 6) |
| 3 | **CI pipeline passes (Build, Lint & Tests):** GitHub Actions CI passes build, TypeScript/linter checks, and automated unit/integration tests (`Vitest` + `Supertest`) across the `pnpm` monorepo (`apps/api`, `apps/web`, `packages/shared`). | Required green GitHub Actions status check on the PR before merge. | CI/CD (`#34`) |
| 4 | **Automated tests & RTM updated:** New or changed behavior has automated tests (`Vitest`, `Supertest`, or `Playwright`), and the issue's `Tests` field on the GitHub Projects board links to the corresponding test file(s). | Verified in PR diff and on the `SE-project` GitHub Projects board (`Tests` field). | RTM / Test Plan |
| 5 | **Security & secret scanning clean (`#23`):** Zero unresolved critical/high Dependabot alerts, zero exposed secrets in GitHub Secret Scanning, and no `.env` files, credentials, or mock API keys committed. | Verified via GitHub Security tab (Dependabot + Secret Scanning) and PR diff review. | **NFR `#23`** |
| 6 | **PDPA access control & synthetic data enforced (`#25`):** Endpoints accessing student resumes or sPLO evaluations enforce RBAC (`HTTP 200` for owning Student, owning Job Poster, or SD Admin; `HTTP 403 Forbidden` with no leaked data for unauthorized users), and only synthetic/anonymized data is used in code, seeds, tests, and staging. | Verified via `Supertest` RBAC/PDPA integration tests and PR review for synthetic data compliance. | **NFR `#25`**, PDPA (Appendix A) |
| 7 | **Staging smoke-test, docs & AI disclosure updated:** Merged changes deploy cleanly to staging and pass a smoke test; affected docs (`README.md`, `docs/api/openapi.yaml`, `docs/architecture.md`, ADRs, or `docs/test-plan.md`) and the 1-line AI Tool Disclosure (when AI generated significant content) are updated. | Verified via staging deployment check and completed PR template checklist. | CD (`#34`), Syllabus Sec. 10.2 |
