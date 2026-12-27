# AI usage log

| Date | Who | Tool | Task | What was wrong | How I checked |
|------|-----|------|------|----------------|---------------|
| 2026-12-27 | Kamin | Claude Code | Walking skeleton (api, web, shared) and CI (PR #52) | The integration step also ran the unit tests, so tests were counted twice; the health check log hid the real error; both fixed | Read `app.ts` and `ci.yml`; ran the app locally and the page loaded. AI ran lint, type check, tests and build, and confirmed that a failing test and a lint error stop the commands |
| 2026-12-27 | Kamin | Claude Code | Draft ADR-0002, update ADR-0001 and the ADR template (PR #49) | Recommended Prisma, the team uses Drizzle instead; used the trial deploy as a reason for the stack, removed; the claim that Prisma needs an engine binary was outdated, corrected | Read ADR-0002 and compared the stack table with what was agreed |
| 2026-12-27 | Kamin | Claude Code | Draft `docs/architecture.md` sections 1-3 (PR #50) | First draft left out #31; C4 diagrams had text over shapes and were cut off on GitHub, so they were redrawn with shorter labels | Opened the diagrams on GitHub and found the overlapping text; viewed the new diagrams and compared a sample of issue numbers with the board. AI also checked with a script that all 21 Release 1 issues are in the table |
