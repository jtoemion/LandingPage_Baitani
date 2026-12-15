# State

Stage: 6 Review — round 2 answered and re-measured manually on old-asus; judge round 3 pending owner CLI install
Next: owner installs the 100x CLI (command below) → `100x verify run` (re-sync ledger hashes) → judge round 3 (`100x review-run`) → finish.

Machine/state notes (2026-12-15, old-asus):
- Work moved to local clone `~/Repo/LandingPage_Baitani-100x-work` (branch `100x/ideal`), cloned from `~/Repo/LandingPage_Baitani-100x` commit `e6853d8`. `.100x/` and `verify/` were already committed there. `data/legacy/` was copied into the clone's working tree only (still excluded from git pending owner decision; `.100x/shots/` likewise excluded, manual-round2 screenshots live there on disk).
- The 100x CLI is NOT installed on old-asus (no `~/.100x`, no binary on PATH, no skill checkout found) and the agent must not install it. Round 2 completion was done manually: runtime proofs in `.100x/review/proof-round2.txt`, F5 matrix in `.100x/must-not-break/screen-sizes.txt` (105 states, 30704 elements, broken 0), all four `verify/checks/*.ts` exit 0, `tsc`/`eslint src` exit 0.
- Owner install (pinned release v0.1.8, checksum from upstream docs/install.md):
  `curl -fsSLO https://github.com/DeadInternetStudios/100x-engineer-skill/releases/download/v0.1.8/100x-engineer-skill-0.1.8.tgz && echo "de36d8e807046b9cfa96eeb0780e8398fbc2b232a0294284952c487565afa588  100x-engineer-skill-0.1.8.tgz" | shasum -a 256 -c - && npm install -g ./100x-engineer-skill-0.1.8.tgz && 100x install`
  then `/100x-setup` once in the agent, and `100x browsers` when the CLI shots proof is wanted.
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
