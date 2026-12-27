## Summary

<!-- Describe what this PR changes and why. -->

- **Related Issue:** Closes #<!-- issue number -->
- **Role Label:** <!-- e.g., role:qa, role:sm, role:arch, role:po, role:ux, role:devops -->

## Definition of Done Checklist

*(Synchronized 1-to-1 with `docs/definition-of-done.md` — check every item before requesting merge to `main`)*

- [ ] **1. Acceptance criteria verified:** All Given/When/Then acceptance criteria (including failure/edge cases) on the linked issue are met and verified.
- [ ] **2. Peer-reviewed Pull Request:** Opened from a short-lived branch targeting `main` and ready for ≥ 1 teammate approving review (no direct pushes to `main`).
- [ ] **3. CI pipeline passes (Build, Lint & Tests):** GitHub Actions CI passes build, TypeScript/linter checks, and automated tests (`Vitest` + `Supertest`) across the `pnpm` workspace.
- [ ] **4. Automated tests & RTM updated:** New or changed behavior includes automated tests (`Vitest`, `Supertest`, or `Playwright`), and the issue's `Tests` field on the GitHub Projects board links to the test file(s).
- [ ] **5. Security & secret scanning clean (`#23`):** Zero unresolved critical/high Dependabot alerts, zero exposed secrets, and no `.env`, credentials, or mock API keys committed.
- [ ] **6. PDPA access control & synthetic data enforced (`#25`):** Resume/evaluation endpoints enforce RBAC (`HTTP 200` authorized / `HTTP 403 Forbidden` unauthorized with zero leaked data), and only synthetic/anonymized data is used.
- [ ] **7. Staging smoke-test, docs & AI disclosure updated:** Changes are ready for staging smoke-testing; affected docs (`README.md`, OpenAPI, architecture/ADRs, or test plan) and AI disclosure below are updated.

## AI Tool Disclosure

<!-- Required per Syllabus Section 10.2 only when AI generated significant code/text in this PR. Autocomplete/grammar fixes do not need declaring. -->
- `AI: [tool name] generated [what it produced]; changed: [what you modified, or "no changes"]` *(or write `N/A` if no significant AI generation was used)*

## Verification Evidence (Optional)

<!-- Add test command output, Staging URL check, or screenshots for UI changes (using synthetic data only). -->