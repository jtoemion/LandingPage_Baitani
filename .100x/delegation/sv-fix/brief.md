# TASK: login must sign the session's current version (one bug, exact)

Repo: `C:\Users\jtoem\Repo\LandingPage_Baitani-100x`. Dev server already running on http://localhost:3000; mock backend on http://127.0.0.1:4100/exec (key `local-dev-key`). Do not restart either.

## The bug
`data/runtime/session-versions.json` holds `{"USR-00000001": 9}` because logout and PIN change bump the version. `POST /api/portal/login` signs a cookie with `sv: 1` (from `createSessionPayload`), so the server rejects every fresh login for that account: `login → 200`, then `GET /api/portal/session` → `authenticated:false`. Any user who has ever logged out can never log in again.

## Fix
In `src/lib/portal/session.ts` (`createSessionPayload`) or in the login route, sign `sv` with the **current stored version** for that uid (`getStoredVersion(uid)`), never a hardcoded 1. A first-time user with no stored entry stays at 1.

## Proof required (paste output)
1. `curl -c /tmp/a.txt -X POST http://localhost:3000/api/portal/login -H 'Content-Type: application/json' -d '{"no_whatsapp":"081200000001","pin":"123456"}' -w '%{http_code}'` → 200, then `curl -b /tmp/a.txt http://localhost:3000/api/portal/session` → `"authenticated":true`.
2. The same for `081200000003`.
3. Logout, then replay the old cookie → `authenticated:false` (revocation still works).
4. `npx tsc --noEmit` exit 0, `npx eslint src` exit 0.
5. `100x verify run` still passes.

## Rules
- Change only `src/lib/portal/**` and the login route. No new dependency, no git commit, no server restarts.
- Do not print any real congregation data.
