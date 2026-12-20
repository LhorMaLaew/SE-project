# Product Requirements Document (PRD) — Ngan Tun

## 1. Product Goal
Faculty of Engineering staff, job posters, and work-study scholarship students at Chiang Mai University manage the full work-study lifecycle—from job posting, student selection, weighted hour logging, and sPLO V5 rubric evaluation to export-ready reporting for the Scholarship System and ENGiNX—within one centralized web platform by the end of Release 2.

## 2. Success Metrics

| Metric | Baseline (Today) | Target (by Release 2) | How and When Measured |
| :--- | :--- | :--- | :--- |
| Time for staff/job posters to post a job and approve logged work hours | Manual coordination via chat/forms and spreadsheet calculation (estimated 20–30+ mins per cycle) | ≤ 10 minutes per posting & approval cycle | System timestamps & timed usability test with SD staff/posters during Release 2 review (8–10 Mar 2027) |
| Accuracy & completeness of exportable approved hours and sPLO V5 data | Manual Excel compilation; no standardized sPLO export to ENGiNX | 100% of approved weighted hours and sPLO scores accurately calculated and exportable (CSV/API payload) | Automated test suite + verification of 20 simulated test cases against SD rules at Release 2 tag (`v2.0.0`, 7 Mar 2027) |
| High-Skill job match rate (posted jobs filled by qualified students) | Fragmented announcements with unmeasured fill rates | ≥ 80% of posted High-Skill jobs successfully matched in pilot/UAT run | Ratio of matched jobs to total posted jobs recorded in system dashboard at Release 2 review (8–10 Mar 2027) |
| Stakeholder usability & satisfaction score (SD staff, posters, students) | No centralized platform (N/A) | Average score ≥ 4.0 / 5.0 | Post-session feedback survey signed/submitted by client and pilot users at Release 2 review (8–10 Mar 2027) |

## 3. Scope & Release Boundary
- **Release 1 (MVP — Tag `v1.0.0` by Sun 7 Feb 2027):** High-Skill job categories and multiplier rules (1.0x–2.0x), High-Skill job posting with sPLO V5 sub-criteria (18 items), student resume application and selection, daily work-hour logging, hour verification with multiplier calculation, 1–4 sPLO rubric evaluation, and CSV export fallback for the Scholarship System and ENGiNX.
- **Release 2 (Full Release — Tag `v2.0.0` by Sun 7 Mar 2027):** General/administrative jobs (1.0x) with skill development deliverable submission, co-evaluator support, SD Admin semester summary dashboard, enhanced student profile features, and API integration (subject to external system readiness).
- **Out of Scope:** Financial disbursement and scholarship stipend payroll (handled by the Student Development Unit's existing Scholarship System).