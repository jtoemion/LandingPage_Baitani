# State

Stage: 6 Review — round 4 findings open; round 3 self-review triaged and fixes applied
Next: fix the pastoral data integrity defects below and settle the actual visitation data source, then complete round 4 F1, the remaining 100x preflight requirements, review and finish. Do not present roster records or visitor counts as visitations.

Machine/state notes (2026-12-15, old-asus):
- Work moved to local clone `~/Repo/LandingPage_Baitani-100x-work` (branch `100x/ideal`), cloned from `~/Repo/LandingPage_Baitani-100x` commit `e6853d8`. `.100x/` and `verify/` were already committed there. `data/legacy/` was copied into the clone's working tree only (still excluded from git pending owner decision; `.100x/shots/` likewise excluded, manual-round2 screenshots live there on disk).
- 100x CLI 0.1.8 is installed on old-asus. The earlier manual F5 report counted document overflow and errors, not clipping or overlap, so its zero-broken count is not visual proof.
- `100x verify run` (2026-12-15): session/roles/contract/privacy all pass; privacy ledger row synced (`100x verify sync privacy`), status = 4/4 holds. `100x verify mutate privacy --replace-red` is blocked: the mutate copy excludes git-ignored `data/legacy/` (deliberately uncommitted — real PII, owner decision pending), so the check is red in the copy for a missing file, not a defect. Privacy red remains the hand-typed Windows run until `data/legacy/` is tracked or the property is re-scoped.
- Judge configured as `openai-codex/gpt-6.1-terra`. A separate OMP process successfully ran rounds 3 and 4 using that model. Because the builder uses the same model, these are self-reviews, not independent second-model reviews.
- Round 3 found five issues: four fixed and one public-navigation finding rejected because the portal was intentionally hidden during development. Round 4 reopened the navigation finding and identified incomplete responsive proof and a duplicate skip link.
- Round 4 skip-link duplication was fixed. A production-mode run with synthetic mock data captured 105 screen/role/width combinations after network idle, fonts, and images were ready. The same model visually inspected full-resolution slices; the screenshots, contact sheets, capture log and per-width observations are under `.100x/review/final-evidence/`. Visible ellipses and partial content in scroll containers remain; screenshot review did not establish keyboard reachability or absence of every clipped text. F1 and ask 11 remain open.
- `100x finish --check` failed: final report fields, recorded resolution matrices, four verify coverage gaps, evidence references for closed asks, a polish pass and review completion are missing. The subsequently recorded check output is `.100x/must-not-break/properties.txt`; do not treat manual captures as CLI all-rotate proof.

Open risks:
- Pastoral integrity blocker: `src/app/portal/pastoral/page.tsx` counts `tamuRows.length` as `lawatanBulanIni` and maps service roster rows into a visitation log. No visitation data source was found in the portal API. The same file counts every `Alpa` record as consecutive absence and calls an absence date the last attendance. Real visitation data/contract and correct absence semantics are required before this feature can be represented as complete.
- `100x review-run` uses `openai-codex/gpt-6.1-terra`; `openai/*` has no key, so the configured model id must keep the `openai-codex` provider.
- Preview deploy impossible (no Netlify/GAS credentials); the report says so.
- The stand-in and `Code.gs` drift apart easily; F13 was exactly that. Parity checks live in `verify/checks/contract.ts`.
- Session revocation and the PIN throttle are per machine / per process; both are documented in code.

Done:
- Server half, hardened Apps Script, portal pages on the API, real data out of `src/`.
- Ledger: session, roles, contract and privacy hold. The privacy red evidence is still hand-recorded, as noted above.
- Round 1: 16 findings → 15 accepted and fixed, 1 rejected (project text), triaged.
- Round 2 measured: login/logout/login fixed (session survives, replay refused), Guru class scoping holds, roster renders 8 rows.
- Round 2: all 14 findings accepted and fixed (F9 now accepted with an audience note in AGENTS.md); one extra defect found and fixed while re-measuring — `write/doa-status` returned success without calling the backend, now proxies `updateDoaStatus`. Answers in `.100x/review/triage.md`.
- Earlier F5 overflow measurements did not establish absence of clipped text or overlapping controls; see the newer visual evidence and the open F1.

To continue: read project.md, `.100x/review/findings.md`, `.100x/review/triage.md`, this file.
