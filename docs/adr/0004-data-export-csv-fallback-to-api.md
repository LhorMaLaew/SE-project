# ADR-0004: Phased Data Export (UTF-8 CSV Fallback in R1 to REST API in R2) with Rubric Versioning

Status: Accepted
Date: 2026-12-28
Deciders: Backend Developers, Architect / Tech Lead, Product Owner
Related items: #28, #32, #36, #37, NFR #25

## Context

Ngan Tun must transmit two verified datasets to external CMU Faculty of Engineering systems: (1) approved weighted work hours to the Student Development (SD) Scholarship System for stipend disbursement, and (2) evaluated competency scores (levels 1–4) mapped to the 18 sPLO V5 sub-criteria to ENGiNX (Faculty e-Portfolio).

Key forces shaping this decision:

- **External dependency risk (#36):** Neither the Scholarship System nor ENGiNX currently provides a live REST API endpoint or finalized JSON contract. Blocking Release 1 on external API readiness creates a high risk of missing the Release 1 pilot deadline.
- **Thai character and spreadsheet compatibility:** SD staff currently verify and import records in Microsoft Excel; CSV files exported without a UTF-8 BOM corrupt Thai student names and job descriptions.
- **Data privacy and access control (NFR #25, ADR-0005):** Exported records contain student identifiers, work hours, and competency evaluations. Consistent with `docs/api/openapi.yaml`, `ADR-0002`, and `ADR-0005`, export endpoints must enforce `HttpOnly` cookie session authentication (`401`) and restrict access strictly to the SD Admin role (`403 Forbidden` with no leaked record data in the body).
- **Rubric evolution:** The Faculty may revise sPLO rubrics beyond V5 in future academic years, so historical evaluations stored in PostgreSQL (`ADR-0003`, `apps/api/src/db/schema.ts`) must remain traceable to the rubric version active at evaluation time.

## Decision

We will isolate external data export logic behind a dedicated **Export / Integration service** inside the Node.js / TypeScript / Express backend (`apps/api`, `ADR-0002`), querying verified records via Drizzle ORM from PostgreSQL (`ADR-0003`) using a phased adapter strategy:

1. **Release 1 (MVP — #28):** Expose standardized **UTF-8 (with BOM) CSV export** endpoints (specified in `docs/api/openapi.yaml`) restricted strictly to SD Admin sessions (`401`/`403` per NFR #25 and `ADR-0005`) for approved weighted work hours (counted by `workDate` semester rules) and sPLO V5 scores, aligned with schemas confirmed in Spike #36.
2. **Release 2 (#37):** Add **REST API integration adapters** consuming the same canonical internal export payload once external endpoints and credentials are available, while retaining CSV export as an operational fallback.
3. **Rubric versioning:** Persist an explicit rubric version identifier (defaulting to `sPLO-V5`) and official sub-criterion codes (`1.1`–`6.3`) alongside evaluation records and export payloads so future rubric revisions do not corrupt historical records or break ENGiNX mapping.
4. **Post-MVP resilience (#32):** Defer automated API retry queues and delivery audit logs to Later while keeping the exporter interface compatible with asynchronous queueing.

## Alternatives considered

- **Direct REST API integration in Release 1 only:** Rejected because Scholarship System and ENGiNX APIs are not yet available (#36); coupling Release 1 delivery to external schedules threatens the client pilot.
- **Ad-hoc SQL queries or manual spreadsheet compilation:** Rejected because it is error-prone, violates the Product Goal of 100% standardized zero-format-error exports, and increases the risk of unauthorized PDPA data exposure (NFR #25).
- **Hardcoding sPLO V5 sub-criteria in Express handlers without versioning:** Rejected because future faculty rubric updates would require code rewrites and risk invalidating historical student competency evaluations.

## Consequences

Good:

- Unblocks Release 1 pilot delivery on schedule, letting SD staff download verified, Excel-compatible Thai UTF-8 CSV files with zero retyping.
- Decouples Express business logic and Drizzle queries from external system formats via a single canonical export payload, minimizing rework when adding REST API adapters in Release 2.
- Preserves historical accuracy across future sPLO rubric revisions and enforces strict role-based PDPA access control on all export endpoints.

Bad / risks:

- SD staff must manually upload CSV files into the Scholarship System and ENGiNX during Release 1 until REST API endpoints are ready in Release 2. Mitigation: Confirm column headers and data types with SD staff during Spike #36 and run a dry-run import check before Release 1 review.
- Maintaining both CSV and REST API formatters adds modest testing overhead. Mitigation: Share one canonical export-mapping service and cover CSV formatting, rubric version mapping, and `401`/`403` authorization checks with Vitest unit tests and Supertest API integration tests against PostgreSQL in CI.