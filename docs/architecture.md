# Architecture: Ngan Tun

- Status: draft (sections 1-3 by Tech Lead; section 4 by the data model owner)
- Scope: Release 1 (tag `v1.0.0`) with notes on Release 2
- Related: [PRD](prd.md), [ADR-0001](adr/0001-generate-migrations-before-image-build.md), [ADR-0002](adr/0002-tech-stack.md)

Diagrams are written in Mermaid and render on GitHub.

## 1. System context (C4 level 1)

```mermaid
C4Context
    title System context: Ngan Tun

    Person(student, "Student", "Work-study scholarship student")
    Person(poster, "Job Poster", "Faculty or staff member who posts jobs and evaluates students")
    Person(admin, "SD Admin", "Student Development staff who manage categories, rules and exports")
    Person(coeval, "Co-evaluator", "Office staff who help verify hours (Release 2)")

    System(ngantun, "Ngan Tun", "Web platform for work-study job posting, applications, weighted hour logging and sPLO V5 evaluation")

    System_Ext(scholarship, "Scholarship System", "Existing system of the Student Development Unit; receives approved weighted hours")
    System_Ext(enginx, "ENGiNX e-Portfolio", "Receives sPLO V5 evaluation scores")
    System_Ext(email, "Email service", "Sends notifications; to be confirmed")
    System_Ext(sso, "CMU sign-in", "University single sign-on; to be confirmed, Release 1 uses local accounts")

    Rel(student, ngantun, "Searches jobs, applies, logs hours, views summary", "HTTPS")
    Rel(poster, ngantun, "Posts jobs, selects applicants, verifies hours, evaluates sPLO", "HTTPS")
    Rel(admin, ngantun, "Manages categories and multipliers, exports verified data", "HTTPS")
    Rel(coeval, ngantun, "Confirms student hours (Release 2)", "HTTPS")
    Rel(ngantun, scholarship, "Exports approved weighted hours", "UTF-8 CSV in Release 1, REST API in Release 2")
    Rel(ngantun, enginx, "Exports sPLO V5 scores", "UTF-8 CSV in Release 1, REST API in Release 2")
    Rel(ngantun, email, "Sends application result notifications", "SMTP, to be confirmed")
    Rel(ngantun, sso, "Authenticates users (optional)", "OAuth 2.0, to be confirmed")
```

**Table 1: elements of the context diagram**

| Element | Type | Responsibility | Release |
|---|---|---|---|
| Student | User | Searches High-Skill jobs, uploads a PDF resume and applies, logs clock-in and clock-out, views weighted hours and sPLO summary | R1 |
| Job Poster | User | Creates and edits job posts, reviews applicants, verifies hours, evaluates sPLO sub-criteria on a 1-4 scale | R1 |
| SD Admin | User | Manages job categories and multiplier caps (1.0x-2.0x), approves new category requests, exports verified data | R1 |
| Co-evaluator | User | Helps verify hours for jobs where this is allowed | R2 (#47) |
| Ngan Tun | System in scope | Everything in the Release 1 and Release 2 backlog | R1, R2 |
| Scholarship System | External | Existing system that holds scholarship records. Release 1 uses a CSV file that staff import manually; Release 2 uses an API if its specification is available (#36, #37) | R1 CSV, R2 API |
| ENGiNX e-Portfolio | External | Holds student sPLO records. Same export path as above | R1 CSV, R2 API |
| Email service | External, optional | Notifies students of application results (#45). Whether e-mail or in-app notification is used is not decided | To be confirmed |
| CMU sign-in | External, optional | University login. Release 1 starts with local accounts and synthetic users; the choice is open (ADR-0002, open point 3) | To be confirmed |

Out of scope (see PRD): payment and stipend calculation, automatic eligibility checks against scholarship tiers, native mobile apps.

## 2. Containers (C4 level 2)

```mermaid
C4Container
    title Containers: Ngan Tun

    Person(user, "Student, Job Poster, SD Admin", "Use the platform through a web browser")
    System_Ext(scholarship, "Scholarship System", "Receives approved hours")
    System_Ext(enginx, "ENGiNX e-Portfolio", "Receives sPLO scores")

    System_Boundary(ngantun, "Ngan Tun (Docker Compose on the faculty VM)") {
        Container(web, "Web app", "React, Vite, TypeScript, Tailwind; served by nginx", "Single-page application for all roles; nginx also proxies /api to the API")
        Container(api, "API", "Node.js, Express, TypeScript, zod", "REST API: authentication and role checks, business rules, weighted hour calculation, CSV export")
        ContainerDb(db, "Database", "PostgreSQL, Drizzle migrations", "Users, jobs, categories, applications, work logs, evaluations, audit log")
        ContainerDb(files, "Resume storage", "Docker volume (files on disk)", "PDF resumes, readable only through the API")
    }

    Rel(user, web, "Uses", "HTTPS")
    Rel(web, api, "Calls", "JSON over HTTPS, via nginx /api")
    Rel(api, db, "Reads and writes data", "PostgreSQL protocol, TCP 5432")
    Rel(api, files, "Stores and serves resumes after permission check", "File system")
    Rel(api, scholarship, "Release 2: sends approved hours; Release 1 produces a CSV file instead", "REST API or UTF-8 CSV")
    Rel(api, enginx, "Release 2: sends sPLO scores; Release 1 produces a CSV file instead", "REST API or UTF-8 CSV")
```

**Table 2: containers**

| Container | Technology | Responsibility | Exposed to |
|---|---|---|---|
| Web app | React, Vite, TypeScript, Tailwind, TanStack Query, React Hook Form; static files served by nginx | All screens for the three roles; form validation for user convenience; shows or hides menus by role (never the only access check) | The internet or university network (port 6003 on staging) |
| API | Node.js, Express, TypeScript, zod; contract in `docs/api/openapi.yaml` | Authentication, role-based access control, job and application rules, work-hour verification with multipliers, sPLO evaluation, CSV export, audit log | Only the web app's nginx; no public port |
| Database | PostgreSQL; schema and migrations in the repository (ADR-0001, ADR-0003) | Relational data and reports; the single source of truth | Only the API |
| Resume storage | Docker volume mounted into the API container | Keeps uploaded PDF resumes; downloads go through the API so access can be checked (#25) | Only the API |

A shared TypeScript package (`packages/shared`) holds zod schemas used by both the web app and the API. It is a build-time library, not a running container.

### Backlog mapping: Release 1 Must items per container

Every Release 1 Must item (20 items) is covered by at least one container. "Infra" means CI/CD and the Compose deployment.

| Issue | Item | Web | API | DB | Files | Infra |
|---|---|:-:|:-:|:-:|:-:|:-:|
| #15 | Create High-Skill job post with multiplier and sPLO sub-criteria | x | x | x | | |
| #16 | Student searches and filters jobs with rubric preview | x | x | x | | |
| #17 | Student uploads PDF resume, answers screening questions, applies | x | x | x | x | |
| #20 | Student logs daily clock-in and clock-out | x | x | x | | |
| #21 | Student views history, weighted hours, sPLO summary | x | x | x | | |
| #22 | Job Poster verifies hours; weighted hours calculated | x | x | x | | |
| #23 | CI security and secret scanning | | | | | x |
| #25 | PDPA access control for resumes and evaluations | x | x | x | x | |
| #26 | Page and API response time on staging | x | x | x | | x |
| #27 | Job Poster evaluates sPLO on a 1-4 scale | x | x | x | | |
| #28 | Export verified hours and sPLO scores as CSV | x | x | x | | |
| #34 | Walking skeleton: web, API, DB, CI, staging deploy | x | x | x | x | x |
| #35 | Role-based authentication and profiles | x | x | x | | |
| #36 | Spike: Scholarship System and ENGiNX schema | | x | | | |
| #40 | SD Admin manages categories and multiplier caps | x | x | x | | |
| #41 | Job Poster requests a new category; SD Admin decides | x | x | x | | |
| #42 | Discovery: incentive rules and category table | | x | x | | |
| #43 | Discovery: scholarship tier and required hours table | | x | x | | |
| #44 | Custom screening questions; edit and close posts | x | x | x | | |
| #45 | Job Poster reviews applicants, selects, notifies | x | x | x | | |

Notes:
- #36, #42 and #43 are discovery or spike items. Their results decide the export adapter in the API (#36) and configuration data and rule flags in the database (#42, #43). The incentive rule (multiplier or skill credit, or both) will be stored as independent flags so either answer can be supported.
- The export is built as an adapter in the API, so Release 2 can replace the CSV writer with an API client without touching the rest (ADR-0004).

## 3. Deployment

| Question | Answer | Status |
|---|---|---|
| **Where is staging?** | A faculty VM assigned to group SE03, running Docker Compose with four parts: web (nginx), API, PostgreSQL and the resume volume. Public address https://se03.cpecmu.com, nginx on port 6003. API and database ports are not published. Only synthetic data is used. | Running with the instructor's sample application; Ngan Tun not yet deployed |
| **Where is production (Release 2)?** | The same VM unless the faculty provides a production server (proposal assumption 4; to be confirmed with the client by Sprint 2). The same Compose files are used with a different environment file. | To be confirmed |
| **How does code get there (CI/CD)?** | GitHub Actions on every pull request: install, lint, type check, unit tests, API integration tests against a PostgreSQL service container, build. A red build blocks the merge. On `main`: build the api and web images, push them to a registry, update staging. Releases are tagged `v1.0.0` (Release 1) and `v2.0.0` (Release 2) with release notes. | `ci.yml` is still a placeholder; real pipeline in #34 |
| **How are secrets handled?** | No secrets in the repository. Runtime secrets (database passwords, session secret) live in a `.env` file on the VM that is git-ignored; only `.env.example` is committed. CI and registry credentials are GitHub Actions secrets. GitHub secret scanning with push protection and Dependabot are on. | Scanning on; app secrets to be set up in #34 |
| **How is the database backed up?** | A scheduled `pg_dump` on the VM (daily, kept for 7 days) written outside the database volume, plus a dump before every deployment that includes a migration. A restore into a scratch database is tested once before Release 1. | Planned; not yet implemented |

Open points that affect this section (see [ADR-0002](adr/0002-tech-stack.md)): how GitHub Actions reaches a VM that is only reachable from the university network, which image registry to use, and whether the repository can be private with branch protection on a free organization.

## 4. Data model and links

To be completed by the data model owner: entity-relationship diagram (Mermaid `erDiagram`), links to the database schema file, `docs/api/openapi.yaml` and the Figma file for Release 1.
