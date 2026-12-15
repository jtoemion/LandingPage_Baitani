# State

Stage: 6 Review — round 2 findings being fixed
Next: three opencode agents land (backend/GAS, screens, proofs) → re-measure → answer round 2 in `.100x/review/triage.md` → judge round 3 → finish.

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
- Round 2 findings being fixed now: attendance write + UI, login family leak, GAS auto-provisioning, birthday parity, roster schema parity, prayer status, dashboard counts, Jemaat landing, 15-size proof, contract methods, privacy bounds, project-text note.

To continue: read project.md, `.100x/review/findings.md`, `.100x/review/triage.md`, this file.
