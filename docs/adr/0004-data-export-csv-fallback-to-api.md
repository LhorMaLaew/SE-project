# ADR-0004: Phased Data Export (UTF-8 CSV Fallback in R1 to REST API in R2) with Rubric Versioning

- Status: Accepted
- Date: 2026-12-29
- Deciders: Backend Developers, Architect / Tech Lead, Product Owner

## Context

Ngan Tun must transmit two verified datasets to external CMU Faculty of Engineering systems: (1) approved weighted work hours to the Student Development (SD) Scholarship System for stipend disbursement, and (2) evaluated competency scores (levels 1–4) mapped to the 18 sPLO V5 sub-criteria to ENGiNX (Faculty e-Portfolio).

Key forces shaping this decision:

- **External dependency risk (#36):** API availability is not confirmed yet (#36) for either the Scholarship System or ENGiNX, and their final JSON/CSV schemas remain open. Blocking Release 1 on external API readiness creates a high risk of missing the Release 1 pilot deadline.
- **Thai character and spreadsheet compatibility:** SD staff currently verify and import records in Microsoft Excel; CSV files exported without a UTF-8 BOM corrupt Thai student names and job descriptions.
- **Data privacy and access control (NFR #25, ADR-0005):** Exported records contain student identifiers, work hours, and competency evaluations. Consistent with `docs/api/openapi.yaml`, `ADR-0002`, and `ADR-0005`, export endpoints must enforce `HttpOnly` cookie session authentication (`401`) and restrict access strictly to the SD Admin role (`403 Forbidden` with no leaked record data in the body).
- **Rubric evolution:** The Faculty may revise sPLO rubrics beyond `V5` in future academic years, so historical evaluations stored in PostgreSQL (`ADR-0003`, `apps/api/src/db/schema.ts`) must remain traceable to the rubric version the job was published with.

## Decision

We will isolate external data export logic behind a dedicated **Export / Integration service** inside the Node.js / TypeScript / Express backend (`apps/api`, `ADR-0002`), querying verified records via Drizzle ORM from PostgreSQL (`ADR-0003`) using a phased adapter strategy:

1. **Release 1 (MVP — #28):** Expose standardized **UTF-8 (with BOM) CSV export** endpoints (specified in `docs/api/openapi.yaml`) restricted strictly to SD Admin sessions (`401`/`403` per NFR #25 and `ADR-0005`) for approved weighted work hours (counted by `workDate` semester rules) and sPLO scores; columns are provisional until #36 is answered.
2. **Release 2 (#37):** Add **REST API integration adapters** consuming the same canonical internal export payload once external endpoints, schemas, and credentials are confirmed via #36, while retaining CSV export as an operational fallback.
3. **Rubric versioning:** Each job keeps the rubric version it was published with (`jobs.rubric_version`, currently `V5`). Exports include this version and the official sub-criterion codes (`1.1`–`6.3`), so later rubric revisions do not change historical scores.
4. **Post-MVP resilience (#32):** Defer automated API retry queues and delivery audit logs to Later while keeping the exporter interface compatible with asynchronous queueing.

## Alternatives considered

| Option | Pros | Cons |
| --- | --- | --- |
| Phased UTF-8 (with BOM) CSV export in R1 -> REST API adapters in R2 (chosen) | Unblocks Release 1 pilot despite unconfirmed APIs (#36); Excel-compatible for Thai text; keeps CSV as fallback while reusing one canonical export payload for R2 (#37) | Requires manual CSV upload by SD staff during R1; provisional columns may need minor updates once #36 is answered; adds modest testing overhead for two output formats |
| Direct REST API integration in Release 1 only | Eliminates manual CSV upload from day one | API availability is not confirmed yet (#36); coupling Release 1 delivery to external system schedules threatens the client pilot deadline |
| Ad-hoc SQL queries or manual spreadsheet compilation | Zero endpoint development effort | Error-prone and violates the Product Goal of 100% standardized zero-format-error exports; increases risk of unauthorized PDPA data exposure (NFR #25) |
| Hardcoding `V5` sub-criteria in Express handlers without `jobs.rubric_version` | Slightly simpler initial query and export code | Future faculty rubric updates require code rewrites and risk invalidating or mislabeling historical student competency scores |

## Consequences

Good:

- Unblocks Release 1 pilot delivery on schedule, letting SD staff download verified, Excel-compatible Thai UTF-8 CSV files with zero retyping.
- Decouples Express business logic and Drizzle queries from external system formats via a single canonical export payload, minimizing rework when adding REST API adapters in Release 2 (#37).
- Preserves historical accuracy across future sPLO rubric revisions via `jobs.rubric_version` (`V5`) and enforces strict role-based PDPA access control on all export endpoints.

Bad / risks:

- SD staff must manually upload CSV files into the Scholarship System and ENGiNX during Release 1 until API availability is confirmed (#36) and REST API integration is delivered in Release 2 (#37). Mitigation: Finalize provisional column headers and data types with SD staff when #36 is answered and run a dry-run import check before Release 1 review.
- Maintaining both CSV and REST API formatters adds modest testing overhead. Mitigation: Share one canonical export-mapping service and cover CSV formatting (including UTF-8 BOM), `jobs.rubric_version` mapping, and `401`/`403` authorization checks with Vitest unit tests and Supertest API integration tests against PostgreSQL in CI.

## Related NFRs

- **#25 PDPA access control:** Only SD Admin can export. No session returns `401`, other roles get `403` with no record data.