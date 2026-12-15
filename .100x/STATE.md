# State

Stage: 6 Review — round 4 findings open; round 3 self-review triaged and fixes applied
Next: complete round 4 F1 with authenticated 15-size captures that wait for actual data and fonts, inspect clipped text and overlapping controls including long and populated states, fix defects and recheck. Then triage round 4, continue reviews and finish.

Machine/state notes (2026-12-15, old-asus):
- Work moved to local clone `~/Repo/LandingPage_Baitani-100x-work` (branch `100x/ideal`), cloned from `~/Repo/LandingPage_Baitani-100x` commit `e6853d8`. `.100x/` and `verify/` were already committed there. `data/legacy/` was copied into the clone's working tree only (still excluded from git pending owner decision; `.100x/shots/` likewise excluded, manual-round2 screenshots live there on disk).
- 100x CLI 0.1.8 installed on old-asus (owner, 2026-12-15; `~/.local/bin/100x` → `~/.100x/bin/100x`). Note: `~/.local/bin` and `~/.opencode/bin` may be absent from non-login shells — prefix `PATH="$HOME/.local/bin:$HOME/.opencode/bin:$PATH"` when `100x`/`opencode` is not found. Round 2 completion was done manually before the install: runtime proofs in `.100x/review/proof-round2.txt`, F5 matrix in `.100x/must-not-break/screen-sizes.txt` (105 states, 30704 elements, broken 0), all four `verify/checks/*.ts` exit 0, `tsc`/`eslint src` exit 0.
- `100x verify run` (2026-12-15): session/roles/contract/privacy all pass; privacy ledger row synced (`100x verify sync privacy`), status = 4/4 holds. `100x verify mutate privacy --replace-red` is blocked: the mutate copy excludes git-ignored `data/legacy/` (deliberately uncommitted — real PII, owner decision pending), so the check is red in the copy for a missing file, not a defect. Privacy red remains the hand-typed Windows run until `data/legacy/` is tracked or the property is re-scoped.
- Judge configured as `openai-codex/gpt-6.1-terra`. A separate OMP process successfully ran rounds 3 and 4 using that model. Because the builder uses the same model, these are self-reviews, not independent second-model reviews.
- Round 3 found five issues: four fixed and one public-navigation finding rejected because the portal was intentionally hidden during development. Round 4 reopened the navigation finding and identified incomplete responsive proof and a duplicate skip link.
- Round 4 skip-link duplication was fixed. Viewport proof remains open: a new capture produced 105 screenshots, but some show loading states or unloaded fonts and the images have not all been visually inspected. A clipped pastoral heading was observed and changed to wrap. Do not treat the automated zero-overflow count as proof of no clipping or overlap.
- `.100x/run.json` screen-sizes summary (7100 elements) is the older Windows claim, superseded by the manual F5 proof above; let the CLI re-record it.

Open risks:
- `100x review-run` uses `openai-codex/gpt-6.1-terra`; `openai/*` has no key, so the configured model id must keep the `openai-codex` provider.
- Preview deploy impossible (no Netlify/GAS credentials); the report says so.
- The stand-in and `Code.gs` drift apart easily; F13 was exactly that. Parity checks live in `verify/checks/contract.ts`.
- Session revocation and the PIN throttle are per machine / per process; both are documented in code.

Done:
- Server half, hardened Apps Script, portal pages on the API, real data out of `src/`.
- Ledger: session, roles, contract, privacy — all hold, each failed on a seeded defect.
- Round 1: 16 findings → 15 accepted and fixed, 1 rejected (project text), triaged.
- Round 2 measured: login/logout/login fixed (session survives, replay refused), Guru class scoping holds, roster renders 8 rows.
- Round 2: all 14 findings accepted and fixed (F9 now accepted with an audience note in AGENTS.md); one extra defect found and fixed while re-measuring — `write/doa-status` returned success without calling the backend, now proxies `updateDoaStatus`. Answers in `.100x/review/triage.md`.
- F5 first manual run found real overflow (presensi@280, pastoral@360 header collision, roster@280); fixed via `min-w-0` flex/grid shrink + `overflow-x-clip` root guard; re-run 0 broken.

To continue: read project.md, `.100x/review/findings.md`, `.100x/review/triage.md`, this file.
