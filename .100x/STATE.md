# State

Stage: Done — 100x finish exit 0 (yellow light, verdict fine); dogfood 40/40 pass
Next: owner deploys to the real Google Sheet/Apps Script and reruns `verify/checks/contract.ts` against it; decide on tracking `data/legacy/` (still out of git, PII).

Model-attribution correction (owner-directed): rounds 1–7 were judged by separate omp processes on GPT-6.1 Terra (`openai-codex/gpt-6.1-terra`); rounds 8–9 were builder-direct by the active session model Muse Ember (`kilo/meta/muse-ember-1.1:free`) as same-model self-reviews after the omp Terra judge exhausted its Codex usage limit. Verdicts and findings unchanged.

Machine/state notes (2026-12-15, old-asus):
- Work moved to local clone `~/Repo/LandingPage_Baitani-100x-work` (branch `100x/ideal`), cloned from `~/Repo/LandingPage_Baitani-100x` commit `e6853d8`. `.100x/` and `verify/` were already committed there. `data/legacy/` was copied into the clone's working tree only (still excluded from git pending owner decision; `.100x/shots/` likewise excluded, manual-round2 screenshots live there on disk).
- 100x CLI 0.1.8 is installed on old-asus. The earlier manual F5 report counted document overflow and errors, not clipping or overlap, so its zero-broken count is not visual proof.
- `100x verify run` (2026-12-15): session/roles/contract/privacy all pass; privacy ledger row synced (`100x verify sync privacy`), status = 4/4 holds. `100x verify mutate privacy --replace-red` is blocked: the mutate copy excludes git-ignored `data/legacy/` (deliberately uncommitted — real PII, owner decision pending), so the check is red in the copy for a missing file, not a defect. Privacy red remains the hand-typed Windows run until `data/legacy/` is tracked or the property is re-scoped.
- Judge configured as `openai-codex/gpt-6.1-terra` for rounds 1–7 (separate OMP judge processes, same model as the then-builder; self-reviews, not independent). Rounds 8–9: builder-direct Muse Ember (`kilo/meta/muse-ember-1.1:free`) after that judge hit its usage limit — see correction note above.
- Round 5 found three blockers, two majors and one minor; all six were accepted. Fixes and observed synthetic runtime outcomes are in `.100x/review/round-5/triage.md` and `.100x/review/round5-runtime.json`. The real Google deployment remains untested.
- Seven synthetic role/screen combinations were captured at 15 widths and reviewed at full resolution; see `.100x/review/final-evidence/`. These captures predate the round 5 changes and do not cover the new Jemaat prayer page; refresh before claiming current complete visual coverage.
- A signed all-rotate run labeled dashboard actually remained on the login screen; its 0 broken result is login-only. The corrected authenticated all-rotate run was cancelled when round 5 changes arrived and must be repeated.
- Round 6 (3 findings: 1 blocker, 1 major, 1 minor) is triaged in `.100x/review/round-6/triage.md`: F1 fixed with fresh 120-capture/15-width evidence and full visual inspection (0 confirmed defects), F2 fixed ("Total Permohonan"), F3 rejected (project-text precedent).
- Ledger is now 6/6 holds: session, roles, contract, privacy, generated-prayer, migration. `100x verify gaps` has no NO RULE files. The generated-prayer mutation survivor is a proven equivalent defect (duplicate-END check still throws).
- Round 7 (4 blocker, 5 major, 1 minor) triaged in `.100x/review/round-7/triage.md`, fixed in `cfa3fe8cdc`: attendance edit/save integrity (upsert both backends, unique-person counts), inactive-login rejection, birthdays restricted/clamped/phone-stripped, New Year birthday age, dated guest section, real class group filter, binary-inclusive privacy scan with generic NIK pattern, one communal prayer classification. Fresh 120-capture 15-width evidence on the current build (`final-review-round7`), 343 slices inspected, 0 confirmed defects after the presensi phone-table fix.

Open risks:
- No visitation data source exists in the inspected API. Pastoral now states that visitation data is unavailable and does not use guests or roster entries as visits. Alpa counts are described as recorded entries, not consecutive missed weeks; prayer entries are not labeled counseling.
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
- Round 4's responsive evidence covered the preceding build, not the round 5 changes.

To continue: read project.md, `.100x/review/findings.md`, `.100x/review/triage.md`, this file.
