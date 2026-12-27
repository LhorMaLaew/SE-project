# Architecture: Ngan Tun

- Status: draft (sections 1-3 by Tech Lead; section 4 by the data model owner)
- Scope: Release 1 (tag `v1.0.0`) with notes on Release 2
- Related: [PRD](prd.md), [ADR-0001](adr/0001-generate-migrations-before-image-build.md), [ADR-0002](adr/0002-tech-stack.md)

Diagrams follow the C4 model and are written as Mermaid flowcharts so they render on GitHub. Dashed arrows are planned for Release 2 or not confirmed yet. R2 means Release 2. Each diagram shows names only; the table below it gives the details.

## 1. System context (C4 level 1)

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 260, "nodeSpacing": 30, "rankSpacing": 45}}}%%
flowchart TB
    student(["<b>Student</b><br/>[Person]"])
    poster(["<b>Job Poster</b><br/>[Person]"])
    admin(["<b>SD Admin</b><br/>[Person]"])
    coeval(["<b>Co-evaluator</b><br/>[Person, R2]"])

    ngantun["<b>Ngan Tun</b><br/>[Software System]<br/>Work-study job platform"]

    scholarship["<b>Scholarship System</b><br/>[External System]"]
    enginx["<b>ENGiNX e-Portfolio</b><br/>[External System]"]
    email["<b>Email service</b><br/>[External System]"]
    sso["<b>CMU sign-in</b><br/>[External System]"]

    student -->|"Applies,<br/>logs hours<br/>[HTTPS]"| ngantun
    poster -->|"Posts jobs,<br/>evaluates<br/>[HTTPS]"| ngantun
    admin -->|"Sets rules,<br/>exports data<br/>[HTTPS]"| ngantun
    coeval -.->|"Confirms<br/>hours<br/>[HTTPS]"| ngantun
    ngantun -->|"Weighted hours<br/>[CSV, R2: REST]"| scholarship
    ngantun -->|"sPLO scores<br/>[CSV, R2: REST]"| enginx
    ngantun -.->|"Notices<br/>[SMTP]"| email
    ngantun -.->|"Sign-in<br/>[OAuth 2.0]"| sso

    classDef person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef system fill:#1168bd,stroke:#0b4884,color:#ffffff
    classDef container fill:#2f74b5,stroke:#1f5587,color:#ffffff
    classDef external fill:#6b6b6b,stroke:#4a4a4a,color:#ffffff
    class student,poster,admin,coeval person
    class ngantun system
    class scholarship,enginx,email,sso external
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
| Email service | External, optional | Would deliver e-mail notices. Release 1 notifies students of application results inside the app (#45); e-mail is not decided | To be confirmed |
| CMU sign-in | External, optional | University login. Not used in Release 1, which signs users in with email and password on synthetic accounts (ADR-0002); may be added later | After R1, to be confirmed |

Out of scope (see PRD): payment and stipend calculation, automatic eligibility checks against scholarship tiers, native mobile apps.

## 2. Containers (C4 level 2)

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 260, "nodeSpacing": 30, "rankSpacing": 45}}}%%
flowchart TB
    user(["<b>Student, Job Poster, SD Admin</b><br/>[Person]"])

    subgraph ngantun["<b>Ngan Tun</b>"]
        web["<b>Web app</b><br/>[Container: React, nginx]"]
        api["<b>API</b><br/>[Container: Node.js, Express]"]
        db[("<b>Database</b><br/>[Container: PostgreSQL]")]
        files[("<b>Resume storage</b><br/>[Container: Docker volume]")]
    end

    scholarship["<b>Scholarship System</b><br/>[External System]"]
    enginx["<b>ENGiNX e-Portfolio</b><br/>[External System]"]

    user -->|"Uses [HTTPS]"| web
    web -->|"Calls [JSON over HTTP]"| api
    api -->|"Reads, writes<br/>[TCP 5432]"| db
    api -->|"PDF resumes<br/>[File system]"| files
    api -->|"Weighted hours<br/>[CSV, R2: REST]"| scholarship
    api -->|"sPLO scores<br/>[CSV, R2: REST]"| enginx

    classDef person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef system fill:#1168bd,stroke:#0b4884,color:#ffffff
    classDef container fill:#2f74b5,stroke:#1f5587,color:#ffffff
    classDef external fill:#6b6b6b,stroke:#4a4a4a,color:#ffffff
    class user person
    class web,api,db,files container
    class scholarship,enginx external
    style ngantun fill:none,stroke:#1168bd,stroke-dasharray:5 5
```

In Release 1 the CSV files are downloaded by SD Admin and imported into the external systems by staff; there is no direct connection yet.

**Table 2: containers**

| Container | Technology | Responsibility and Release 1 items (issue #) | Reached through |
|---|---|---|---|
| Web app | React, Vite, TypeScript, Tailwind, TanStack Query, React Hook Form; static files served by nginx | Screens for all roles and form validation; menus follow the role but are never the only access check. **Sign-in and profile:** #35. **Categories and requests:** #40, #41. **Job posts and screening questions:** #15, #44. **Search and apply:** #16, #17. **Applicant review and in-app notices:** #45. **Hours:** #20, #21, #22. **sPLO evaluation:** #27. **Export page:** #28. **Quality:** #23, #26, #34 | HTTPS from the browser (nginx, port 6003 on staging) |
| API | Node.js, Express, TypeScript, zod; contract in `docs/api/openapi.yaml` | Business rules, session and role checks, weighted-hour calculation, CSV export. **Authentication and access control:** #35, #25. **Categories and requests:** #40, #41. **Jobs and applications:** #15, #16, #17, #44, #45. **Hours and evaluation:** #20, #21, #22, #27. **Export adapter:** #28, #36. **Rules from discovery:** #31, #42, #43. **Quality:** #23, #26, #34 | JSON over HTTP from nginx (`/api`); no public port |
| Database | PostgreSQL; Drizzle schema and migrations in the repository (ADR-0001, ADR-0003) | Single source of truth for users, categories, jobs, applications, work logs and evaluations. **Stored data:** #15, #16, #17, #20, #21, #22, #27, #28, #35, #40, #41, #44, #45. **Rule flags and reference tables from discovery:** #31, #42, #43. **Quality:** #25, #26, #34 | PostgreSQL protocol (TCP 5432) from the API only |
| Resume storage | Docker volume mounted into the API container | Keeps uploaded PDF resumes; every download passes an API permission check. **Resume files:** #17. **Access control:** #25 | File system, from the API only |

A shared TypeScript package (`packages/shared`) holds zod schemas used by both the web app and the API. It is a build-time library, not a running container.

Notes on coverage (all 21 Release 1 items: 20 Must and 1 Should):
- **Discovery and spike items** have no feature of their own, so each is listed with the container that uses its result: #31 (co-evaluator scope and general job rules) shapes role checks in the API and assignment data in the database; #36 fixes the CSV columns of the export adapter; #42 (incentive rules, category table, sub-criteria limit) and #43 (scholarship tiers and required hours) become rule flags and reference tables, so an answer can change without a code change.
- **#23** (CI security and secret scanning) runs in GitHub Actions on the web app and API code. **#34** (walking skeleton) crosses the web app, the API and the database and includes the pipeline in section 3.
- The export is an adapter inside the API, so Release 2 can add an API client next to the CSV writer (ADR-0004).

## 3. Deployment

| Question | Answer | Status |
|---|---|---|
| **Where is staging?** | A faculty VM assigned to group SE03, running Docker Compose with web (nginx), API and PostgreSQL. The resume volume is added with the resume upload (#17). Public address https://se03.cpecmu.com, nginx on port 6003. API and database ports are not published. Only synthetic data is used. | Running with the instructor's sample application; Ngan Tun not yet deployed |
| **Where is production (Release 2)?** | The same VM unless the faculty provides a production server (proposal assumption 4; to be confirmed with the client by Sprint 2). The same Compose files are used with a different environment file. | To be confirmed |
| **How does code get there (CI/CD)?** | GitHub Actions on every pull request: install, lint, type check, unit tests, API integration tests against a PostgreSQL service container, build. A red build blocks the merge. On `main`: build the api and web images, push them to a registry, update staging. Releases are tagged `v1.0.0` (Release 1) and `v2.0.0` (Release 2) with release notes. | `ci.yml` is still a placeholder; real pipeline in #34 |
| **How are secrets handled?** | No secrets in the repository. Runtime secrets (database passwords, session secret) live in a `.env` file on the VM that is git-ignored; only `.env.example` is committed. CI and registry credentials are GitHub Actions secrets. GitHub secret scanning with push protection and Dependabot are on. | Scanning on; app secrets to be set up in #34 |
| **How is the database backed up?** | A scheduled `pg_dump` on the VM (daily, kept for 7 days) written outside the database volume, plus a dump before every deployment that includes a migration. A restore into a scratch database is tested once before Release 1. | Planned; not yet implemented |

Open points that affect this section (see [ADR-0002](adr/0002-tech-stack.md)): how GitHub Actions reaches a VM that is only reachable from the university network, which image registry to use, and whether the repository can be private with branch protection on a free organization.

## 4. Data model

To be completed by the data model owner: entity-relationship diagram (Mermaid `erDiagram`).

- Schema file: to be added
- API: [docs/api/openapi.yaml](api/openapi.yaml)
- Wireframes: to be added (Figma link or `docs/ux/`)
