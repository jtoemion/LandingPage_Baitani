# TASK: finish the verification ledger (small, exact)

Repo: `C:\Users\jtoem\Repo\LandingPage_Baitani-100x` (this terminal's cwd). Next dev server is already running on http://localhost:3000 — do not start or stop servers.

## Do exactly this

1. `src/lib/portal/session-store.ts`
   - Read the store path from `process.env.PORTAL_SESSION_STORE_PATH`, defaulting to `data/runtime/session-versions.json`.
   - Keep the current atomic write and mtime cache.

2. `verify/checks/session.ts`
   - At the very top, before importing anything that touches the store, set
     `process.env.PORTAL_SESSION_STORE_PATH = path.join(os.tmpdir(), 'x100-session-' + process.pid + '.json')`
   - Delete that file in a `finally` at the end of the script.
   - Keep all 15 checks and their messages unchanged.

3. Run and prove:
   - `node verify/checks/session.ts` twice → both end with `all session properties held`
   - `node verify/checks/roles.ts` → passes
   - `node verify/checks/contract.ts` → passes
   - `node verify/checks/privacy.ts` → passes (it must print counts, never a real name or phone)
   - `npx tsc --noEmit` → exit 0
   - `npx eslint src` → exit 0

4. Ledger:
   - `100x verify run`
   - `100x verify sync session --note "isolated store via PORTAL_SESSION_STORE_PATH; 15 properties hold"`
   - `100x verify sync privacy --note "scan re-run on the current tree; counts only"`
   - `100x verify status` → every row `holds`

## Rules
- Change nothing else. No new dependency. No git commit. Do not touch `src/app/**`, `scripts/**`, or the dev server.
- If a check fails for a reason outside these files, report it and stop; do not paper over it.

## Finish
Print, in order: the four check tails, tsc/eslint exit codes, `100x verify run`, `100x verify status`.
