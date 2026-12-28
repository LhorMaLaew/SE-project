## Summary

<!-- Describe what this PR changes and why. -->

- **Related Issue:** Closes #<!-- issue number (use "Relates to #" for docs-only PRs) -->
- **Role Label:** <!-- e.g., role:qa, role:sm, role:arch, role:po, role:ux, role:devops -->

## Definition of Done Checklist

*(Synchronized 1-to-1 with `docs/definition-of-done.md`)*

### Before Merge (Required on PR)
- [ ] **1. Acceptance criteria verified:** All Given/When/Then acceptance criteria (including failure/edge cases) on the linked issue are met and verified.
- [ ] **2. Peer-reviewed Pull Request:** Opened from a short-lived branch targeting `main` and ready for ≥ 1 teammate approving review (no direct pushes to `main`).
- [ ] **3. CI pipeline passes (Build, Lint & Tests):** GitHub Actions CI passes build, TypeScript/linter checks, and automated tests (`Vitest` + `Supertest`) across the `pnpm` workspace.
- [ ] **4. Automated tests & RTM updated:** New or changed behavior includes automated tests (`Vitest`, `Supertest`, or `Playwright`), and the issue's `Tests` field on the GitHub Projects board links to the corresponding test file(s).
- [ ] **5. Security & secret scanning clean (`#23`):** Zero unresolved critical/high Dependabot alerts, zero exposed secrets, and no `.env`, credentials, or mock API keys committed.
- [ ] **6. PDPA access control & synthetic data enforced (`#25`):** Resume/evaluation endpoints enforce RBAC (`HTTP 200` authorized / `HTTP 403 Forbidden` unauthorized with zero leaked data), and only synthetic/anonymized data is used.
- [ ] **7. Docs & AI disclosure updated:** Affected docs (`README.md`, OpenAPI, architecture/ADRs, or test plan) are updated; ถ้าใช้ AI ช่วย: บันทึกใน `docs/ai-log.md` และอธิบายโค้ดทุกบรรทัดได้ พร้อมระบุบรรทัด `AI:` ด้านล่าง

### After Merge (Before Closing Issue)
- [ ] **8. Staging smoke test passed:** Merged changes deploy cleanly to staging and pass a smoke test before closing the linked issue *(mark N/A for docs-only PRs)*.

## AI Tool Disclosure

<!-- Required per Syllabus Section 10.2 only when AI generated significant code/text in this PR. Autocomplete/grammar fixes do not need declaring. -->
`AI: [tool name] generated [what it produced]; changed: [what you modified, or "no changes"]`

## Verification Evidence (Optional)

<!-- Add test command output, Staging URL check, or screenshots for UI changes (using synthetic data only). -->