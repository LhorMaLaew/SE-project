# Test Plan — Ngan Tun (SD - Fastwork)

**Course:** 261361 (CPE 361) Software Engineering — Semester 2/2026  
**Team:** หล่อมาแล้วคร้าบบบ (LhorMaLaew / SE03)  
**Client:** Student Development Unit, Faculty of Engineering, Chiang Mai University (Contact: P'Ann, coordinated via BA TA Suriyo Lumsom / `Suriyo05`)  
**Author (QA Lead & Scrum Master):** Thanik Sirithon (`670610704` / `Thanik30`)  
**Document Version:** v1.2 (Sprint 0 Submission)  
**Submission Date:** Tuesday, 29 Dec 2026 (Sprint 0 Submission)

## 1. Related Artifacts & Links

| Artifact | Location / Link |
| :--- | :--- |
| GitHub Repository | https://github.com/LhorMaLaew/SE-project |
| GitHub Projects Board (Backlog & RTM) | https://github.com/orgs/LhorMaLaew/projects/1/views/1 |
| Notion Team Space (PRD, Meetings, Execution Report) | https://cmu.to/Wx8lJ |
| Test Plan File Path | `docs/test-plan.md` |
| Definition of Done & PR Template | `docs/definition-of-done.md` / `.github/pull_request_template.md` |
| Data Export Strategy (ADR-0004) | `docs/adr/0004-data-export-csv-fallback-to-api.md` |
| Security & PDPA Decision (ADR-0005) | `docs/adr/0005-pdpa-access-control-and-secret-scanning.md` |
| API Contract (OpenAPI) | `docs/api/openapi.yaml` |
| Staging Environment URL | `<Paste exact Staging URL from README.md>` |

## 2. Test Objectives & Success Metrics

This Test Plan defines the verification and validation strategy for **Ngan Tun**, a web-based work-study scholarship and sPLO V5 competency management platform. Testing ensures Release 1 (`v1.0.0`) and Release 2 (`v2.0.0`) satisfy all functional acceptance criteria, non-functional requirements (NFRs), PDPA privacy rules, and the Product Goal success metrics aligned with `docs/prd.md` below.

| Success Metric | Target (by Release 2) | Verification Method & Timing |
| :--- | :--- | :--- |
| Job posting & work-log approval time | ≤ 10 minutes per job posting and task approval | System timestamps / timed UAT walkthrough with P'Ann and job posters at Release 2 review (8–10 Mar 2027) |
| High-Skill job matching rate | ≥ 80% of posted High-Skill jobs matched with students | Database query comparing matched High-Skill jobs against total posted High-Skill jobs at Release 2 review |
| Data export readiness (Scholarship System & ENGiNX) | 100% of approved weighted work hours and sPLO V5 scores (levels 1–4) exportable in agreed schema with 0 format errors | Automated export validation and dry-run import check with SD staff at Release 2 review |
| sPLO V5 evaluation completeness | 100% of completed High-Skill assignments evaluated on the 1–4 sPLO V5 rubric scale before export | Database audit comparing completed High-Skill jobs against submitted rubric evaluations at Release 2 review |
| User satisfaction score | ≥ 4.0 / 5.0 average satisfaction rating | Post-UAT and client review survey with SD staff, Job Posters, and Students at Release 2 review (8–10 Mar 2027) |

## 3. Test Scope

### 3.1 In-Scope (28 Backlog Items Across 7 Epics)

| Epic | Release 1 Scope (`v1.0.0`, Sprint 0–2) | Release 2 Scope (`v2.0.0`, Sprint 3–4) |
| :--- | :--- | :--- |
| **1. Job Category Management** | Walking skeleton, API, DB, CI/CD staging (`#34`); Role-based auth & profiles for SD Admin, Poster, Student (`#35`); SD Admin job category & multiplier cap 1.0x–2.0x CRUD (`#40`); Job Poster category request & SD approval/rejection (`#41`) | Completed in Release 1 |
| **2. High-Skill Job Posting** | Create High-Skill job post with category multiplier & sPLO V5 sub-criteria (`#15`); Discovery on incentive rules, category caps & sPLO limits (`#42`); Custom screening questions & edit/close active job posts (`#44`) | Duplicate previous job posting as a template (`#46`, Should) |
| **3. Student Job Application** | Search & filter High-Skill jobs with sPLO rubric preview (`#16`); PDF resume upload, screening answers & apply (`#17`); PDPA access control for resumes & evaluations (`#25`); Applicant review, selection & result notification (`#45`) | Default reusable profile/resume & withdraw application before deadline (`#18`, Should) |
| **4. Work Hour Logging** | Discovery on official scholarship tiers & required hours (`#43`); Daily clock-in/clock-out & task summary (`#20`); Personal work history, weighted hours & sPLO summary (`#21`) | Completed in Release 1 |
| **5. Hour & Rubric Evaluation** | CI security & secret scanning (`#23`); Staging page/API response time NFR (`#26`); sPLO V5 rubric evaluation on 1–4 scale (`#27`); Job Poster verifies logged hours, gives feedback & auto-calculates weighted hours (`#22`) | Assign Co-evaluator (office staff) to help verify student work hours (`#47`, Should) |
| **6. Data Export Integration** | Spike on Scholarship System & ENGiNX API/CSV schema (`#36`); Export verified weighted hours & sPLO V5 scores as UTF-8 CSV MVP fallback (`#28`) | REST API export integration to Scholarship System & ENGiNX with rubric versioning (`#37`, Must) |
| **7. General Job & Deliverables** | Discovery on Co-evaluator scope & General Job deliverable rules (`#31`, Should) | Create General/Admin job post (1.0x) with required deliverable (`#29`, Must); Student submits deliverable & poster reviews/approves (`#30`, Must); SD Admin semester summary dashboard (`#24`, Should) |

*Note: Items prioritized as **Later** — Job bookmarks (`#19`) and Automated API retry queue & audit log (`#32`) — are deferred beyond Release 2 and excluded from current release test execution (28 in-scope items total: 21 in Release 1 + 7 in Release 2).*

### 3.2 Out of Scope

Per Project Proposal Section 2, the following areas will not be built or tested this semester:
- Financial disbursement, stipend calculation, and payment processing (handled by the existing Scholarship System).
- Automated student eligibility verification against scholarship tiers prior to applying.
- Direct real-time API integration if external systems (ENGiNX / Scholarship System) do not provide API specifications in time (fallback to UTF-8 CSV/structured export).
- Native mobile applications (iOS / Android).

## 4. Test Strategy, Tech Stack & Tooling

### 4.1 Confirmed Tech Stack & CI Pipeline

| Component | Selected Technology / Configuration |
| :--- | :--- |
| Repository Structure | Monorepo (`pnpm workspace`): `apps/api`, `apps/web`, `packages/shared` |
| Frontend | React + Vite + TypeScript + Tailwind CSS (TanStack Query, React Hook Form) |
| Backend & API Contract | Node.js + Express + TypeScript + Zod (`REST` + `docs/api/openapi.yaml`) |
| Database & ORM | PostgreSQL + **Drizzle ORM** |
| CI/CD Pipeline | GitHub Actions (`CI / build-and-test`) running lint, type check, unit & integration tests, and build on every PR targeting `main` |

### 4.2 Test Levels & Tools

| Test Level | Focus Areas for Ngan Tun | Execution Timing | Tool / Framework |
| :--- | :--- | :--- | :--- |
| **Static Checks & Linting** | TypeScript strict type checking, ESLint/linter rules, and production build verification across `apps/api`, `apps/web`, and `packages/shared` | Every PR via GitHub Actions (`CI / build-and-test`) | TypeScript (`tsc`) + Linter |
| **Unit Testing** | Weighted hour calculation (`1.0x–2.0x`), multiplier cap validation, Zod request schemas, sPLO V5 sub-criteria limits, rubric 1–4 validation, CSV/JSON formatting logic | Every commit / PR via GitHub Actions CI | **Vitest** |
| **Integration / API Testing** | Auth & RBAC endpoints (`#35`), PDPA access control returning `HTTP 200` vs `HTTP 403 Forbidden` with zero leaked data (`#25`), category request/approval flows (`#40`, `#41`), PDF upload validation (`#17`), export schema integrity (`#28`, `#37`) | Every PR via GitHub Actions CI (separated integration step) | **Supertest** + **Vitest** |
| **End-to-End (E2E) Testing** | Full High-Skill workflow (R1): Category setup → Job post → Student search/apply → Hour logging → Verification & sPLO evaluation → UTF-8 CSV export; General Job & Co-evaluator workflow (R2) | Pre-release / Staging verification | **Playwright** |
| **Security & Secret Scanning** | Automated dependency vulnerability scanning (Dependabot), GitHub Secret Scanning with push protection, `.gitignore` blocking `.env` and mock API keys (`#23`) | Repository-level on GitHub; review open alerts before each release | GitHub Dependabot & Secret Scanning |
| **Performance / Load Testing** | Response time of core web pages and API endpoints under 50 simulated concurrent users on staging (`#26`) | Sprint 2 (before Release 1) & Sprint 4 (before Release 2) | **k6** *(confirm before Sprint 2)* |
| **User Acceptance Testing (UAT)** | Usability testing during design phase, **short client review check-ins in Sprint 1 & Sprint 3**, Release 1 & Release 2 client demos, timed ≤ 10-minute workflow walkthrough and dry-run export check with P'Ann | Design phase, Sprint 1 & 3 short reviews, Release 1 (8–12 Feb 2027), Release 2 (8–10 Mar 2027) | Manual walkthrough + Notion Review Record |

## 5. Non-Functional Requirements (NFR) Verification Plan

| Issue | NFR Title | Target Sprint | Measurable Pass Criterion |
| :--- | :--- | :--- | :--- |
| `#23` | CI security and secret scanning setup | Sprint 0 | Dependabot and GitHub Secret Scanning enabled on the repository; Security tab reports **0 unresolved critical/high** vulnerability alerts and **0 exposed secrets**; push protection / `.gitignore` blocks `.env` and mock API keys before `main`. |
| `#25` | PDPA access control for student resumes and evaluation records | Sprint 1 | Authorized roles (owning Student, owning Job Poster, SD Admin) receive **HTTP 200** for resume/evaluation endpoints; any unauthorized Student or unrelated Poster receives **HTTP 403 Forbidden** with no leaked file data (per `ADR-0005`). |
| `#26` | Page and API response time under staging load | Sprint 2 | **95%** of core web pages and API endpoints respond in **≤ 2.0 seconds** on staging under **50 simulated concurrent users**. |

## 6. Test Environment & PDPA Test Data Policy

### 6.1 Environments
- **Local Development:** Developers run lint, type check, `Vitest` unit tests, and `Supertest` integration tests locally before opening a pull request.
- **CI Environment (GitHub Actions):** Runs `CI / build-and-test` (lint, type check, unit tests, integration tests, build) on every PR targeting `main`. Red builds block merge.
- **Staging / Demo Environment:** Deployed via `deploy/docker-compose.yml` on a free cloud tier or university VM (per Proposal Assumption #4) for `Playwright` E2E tests, load testing (`#26`), internal mini demos, and client release demos.

### 6.2 Test Data & PDPA Compliance (Mandatory)
- **Strictly Synthetic / Anonymized Data:** Per Proposal Appendix A, Risk #4, and `ADR-0005`, all development seeds, automated test fixtures, staging deployments, video recordings, and Public Demo Day sessions must use strictly synthetic or anonymized sample data.
- **Zero Real Personal Data:** No real student personal information, real resumes, or actual evaluation scores may be uploaded to staging, shown at Public Demo Day, or entered into public AI tools.
- **Recording Consent:** Obtain PDPA consent before recording client review sessions; store full review videos privately in the shared course space.
- **Seed Data Coverage:** Test fixtures must cover all three Release 1 roles (`SD Admin`, `Job Poster`, `Student`), the fixed 18 sPLO V5 sub-criteria, sample job categories (`1.0x–2.0x`), and boundary/negative cases (non-PDF uploads, oversized files, invalid multipliers, unauthorized cross-user requests).

## 7. Requirements Traceability (RTM) & Defect Management

### 7.1 Requirements Traceability Matrix (RTM)
- Traceability is maintained directly on the **GitHub Projects Board** (`LhorMaLaew/SE-project`) using the required **`Tests`** custom field.
- Starting in **Sprint 1**, every implemented PBI and NFR issue must link to its corresponding automated test file(s) (`Vitest`, `Supertest`, or `Playwright`) in the `Tests` field.
- Each Ready backlog item specifies at least 2 Given/When/Then acceptance criteria (including at least 1 failure or edge case) as the baseline for test case design.
- Complete **Test Cases + RTM** will be verified and submitted at the end of **Sprint 3 (Sunday, 21 Feb 2027)**.

### 7.2 Defect Tracking & Severity Levels
Defects discovered during testing are logged as GitHub Issues with the `bug` label **and a severity label** (per Syllabus Section 6), reproduction steps, expected vs. actual behavior, environment/commit reference, and an assigned owner:

| Severity | Definition | Target Resolution |
| :--- | :--- | :--- |
| **Critical** | System crash, data loss, security/PDPA leak (`#23`/`#25`, e.g., `HTTP 403` bypassed), or blocked core Release 1/2 flow with no workaround | Fix immediately; **blocks release tag** |
| **High** | Major feature fails acceptance criteria (e.g., wrong weighted-hour math, broken CSV export, broken job application submission) | Fix within current sprint; **blocks release tag** |
| **Medium** | Non-blocking functional defect or partial edge-case failure with a clear workaround | Fix in current or next sprint |
| **Low** | Minor UI/copy issue, spacing defect, or cosmetic typo with no functional impact | Fix when capacity allows / backlog |

- Code and test fixes follow GitHub Flow: short-lived branch → PR → **≥ 1 peer review approval** + green `CI / build-and-test` → merge into `main`.
- QA non-code tasks (manual testing, UAT facilitation, defect triage) are tracked as GitHub Issues labeled `role:qa`.
- **Test Execution & Defect Report** will be compiled in **Notion** and exported as PDF to LMS before the Release 2 Client Review (**by Sunday, 7 Mar 2027**).

## 8. Entry, Exit Criteria & Feature Freeze Policy

Synchronized with `docs/definition-of-done.md` and `.github/pull_request_template.md`:

### Entry Criteria (Ready for Testing)
- Issue has `Refinement = Ready` with Given/When/Then acceptance criteria (including failure/edge cases).
- Feature branch passes local lint/type check/build and is testable in CI or Staging.

### Exit Criteria (Ready for Release Tag `v1.0.0` / `v2.0.0`)
- All **8 criteria** in `docs/definition-of-done.md` are satisfied (Before Merge criteria 1–7 on the PR + After Merge criterion 8 staging smoke test before closing the issue).
- `CI / build-and-test` (lint, type check, `Vitest` unit tests, `Supertest` integration tests, build) is green on `main`.
- All Release Must-have PBIs and applicable NFRs (`#23`, `#25`, `#26`) meet their measurable pass criteria.
- **0 open Critical or High severity bugs**, and **0 unresolved critical/high security alerts or exposed secrets** on the GitHub Security tab.
- Release tag (`v1.0.0` on 7 Feb 2027; `v2.0.0` on 7 Mar 2027) is created and verified on Staging prior to client review.

### Feature Freeze Policy (Syllabus Section 5.1)
- To stabilize releases before tagging, the team will freeze new feature merges **1–2 days before each release tag** (`5–6 Feb 2027` for `v1.0.0`; `5–6 Mar 2027` for `v2.0.0`) and reserve that window strictly for bug fixes, regression/E2E testing (`Playwright`), and demo rehearsal.

## 9. Test Schedule, Milestones & Roles

### 9.1 Testing Milestones

| Sprint / Milestone | Date | QA / Testing Deliverables & Activities |
| :--- | :--- | :--- |
| **Sprint 0** | 21–27 Dec 2026 | Submit `docs/test-plan.md` (1%) *(submitted 29 Dec 2026)*; verify CI security & secret scanning (`#23`). |
| **Sprint 1** | 28 Dec 2026 – 10 Jan 2027 | Begin populating board `Tests` field; test Sprint 1 PBIs (`#35` login/RBAC auth, `#15–#17`, `#40–#41`, `#44`) & PDPA RBAC (`#25`); close Discovery `#31`; Internal Mini Demo (Thu 7 Jan); **Short Client Review #1** (early feedback before R1, per Proposal feedback); report CI/test counts in Progress Report 1 (Sun 10 Jan). |
| **Midterm Break** | 11–24 Jan 2027 | No sprint deadlines. |
| **Sprint 2 (Release 1)** | 25 Jan – 7 Feb 2027 | Execute staging load test (`#26`); `Playwright` E2E test R1 flow & UTF-8 CSV export (`#28`); Feature Freeze (`5–6 Feb`); verify Release 1 Tag `v1.0.0` + Progress Report 2 (**Sun 7 Feb**); followed by Release 1 Client Review (**8–12 Feb**) & Role Rotation (**Sun 14 Feb**). |
| **Sprint 3** | 8–21 Feb 2027 | Triage R1 client feedback (by 14 Feb); Internal Mini Demo 2 (Thu 18 Feb); **Short Client Review #2** (early R2 feedback); submit **Test Cases + RTM (2.5%)** + Progress Report 3 (**Sun 21 Feb**). |
| **Sprint 4 (Release 2)** | 22 Feb – 7 Mar 2027 | Test R2 features (`#29`, `#30`, `#37`, `#18`, `#24`, `#46`, `#47`); run Timed UAT & export dry-run; Feature Freeze (`5–6 Mar`); tag `v2.0.0` + submit **Test Execution & Defect Report PDF (3.5%)** + Progress Report 4 (**Sun 7 Mar**); followed by Release 2 Client Review (**8–10 Mar**) & Public Demo Day (**Thu 11 Mar**). |

### 9.2 Team Roles & Responsibilities for Quality

| Role | Team Member (Release 1) | Testing Responsibility |
| :--- | :--- | :--- |
| **QA Lead & Scrum Master** | Thanik Sirithon (`670610704`) | Own Test Plan, RTM (`Tests` field), NFR verification (`#23`, `#25`, `#26`), Discovery `#31`, defect triage, Execution/Defect Report, E2E/integration test PRs, and scope-creep guardrails (Risk #5). |
| **Tech Lead / DevOps** | Kamin Inthanon (`670610677`) | Maintain CI/CD pipeline (`#34`), staging deployment, and external API/CSV spike (`#36`, `#37`). |
| **Product Owner / Frontend** | Thittawin Khongna (`670610706`) | Confirm acceptance criteria, Discovery `#42` & `#43`, and coordinate short client reviews & UAT sessions with P'Ann/TA. |
| **Frontend & Backend Developers** | Thanakorn (`670610703`), Nattapat (`670610690`), Nasapong (`670610711`), Kittipot (`610610571`) | Write `Vitest` / `Supertest` unit & integration tests for assigned PBIs, enforce RBAC/PDPA (`#25`), review peer PRs (≥ 2/sprint), and resolve `bug` issues. |

*Note: Team roles rotate after Release 1 Review (14 Feb 2027) per course guidelines; the incoming QA Lead will take over Sprint 3–4 RTM and Test Execution reporting.*

## 10. Assumptions, Open Questions & Testing Risks

The following items from Proposal Appendix B, OpenAPI/DB schema, and instructor feedback directly affect test case design. Test cases follow these working assumptions until confirmed by the TA/Client (P'Ann):

| Ref | Open Question / Risk | Current Working Assumption for Testing | Impact if Assumption Changes |
| :--- | :--- | :--- | :--- |
| `#36` / Risk #1 | External API availability, schemas & aligned risk level (`H/H` vs `L/H` across teams) for ENGiNX and Scholarship System | API availability is not confirmed yet (`#36`); UTF-8 CSV export (`#28`) with provisional columns is the accepted Release 1 fallback until `#36` is answered. | Shift Sprint 4 integration tests from CSV validation to REST API contract tests (`#37`) and finalize CSV columns once `#36` is answered. |
| `#42` / Risk #3 | Incentive rules for High-Skill jobs (hour multiplier and sPLO evaluation) | Current OpenAPI/DB schema supports **both** an hour multiplier and sPLO V5 evaluation simultaneously on a High-Skill job; test cases cover combined multiplier + sPLO behavior while awaiting any final client constraints. | If the client restricts jobs to either multiplier or sPLO only, tighten job-creation validation and update weighted-hour/evaluation test cases. |
| `#42` / Risk #2 | Max sPLO V5 sub-criteria per job & finalization of 8 sample category caps (`1.0x–2.0x`) | Each High-Skill job can select **up to 3** sPLO V5 sub-criteria; admin panel uses configurable seed categories. | Update boundary/negative validation test cases for the confirmed maximum count and multiplier caps. |
| `#31` | Can Co-evaluators be assigned to High-Skill jobs, or General jobs only? General job deliverable count/topics? | Pending confirmation in Sprint 1 (blocks R2 RBAC and General Job deliverable test cases). | Adjust RBAC matrix (`ADR-0005`) and General Job (`#29`, `#30`, `#47`) test scenarios accordingly. |
| `#43` | Official scholarship tiers and required weekly/monthly hours table | Pending confirmation from SD unit in Sprint 1. | Update student hour-summary (`#21`) verification assertions once official tiers are received. |