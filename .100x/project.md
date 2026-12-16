# LandingPage_Baitani — portal di atas Google Sheets yang benar-benar jalan

## Brief
```
C:\Users\jtoem\Repo\LandingPage_Baitani inside this there is a web app, can you please use 100x and finish it?
saya berikan wewenang untuk membuat seideal mungkin aplikasi ini
```
Mode: grind. Scope pilihan owner: polish + wire the planned Sheets/Apps Script backend.

## Goal
Make the GBI Baitani site a working jemaat portal: browsers talk only to Next.js route handlers, every portal number comes from the church's Google Sheet through Google Apps Script, and no congregation personal data ships in the client bundle. "Working" means a login with a registered WhatsApp number and a 6-digit PIN creates an HttpOnly session cookie, and the screens after it read their data from the server, not from bundled arrays. It is not a redesign of the public landing page, and it is not a new database: the storage stays the single Google Sheet workbook of ADR-0001/0002. It is also not a claim that Google is deployed: the repo carries a contract-faithful local Apps Script stand-in so the whole path runs here today.

## Read first
- `README.md` and `CONTEXT.md`, the domain vocabulary (Presensi Triwulanan, Kelas Kategorial, Wali Jemaat) and the stated redline: portal auth was demo-grade and the real jemaat data sat in `src/data`.
- `docs/adr/0001-storage-google-sheets.md`, `docs/adr/0002-schema-and-auth-model.md`, 7 tabs, WA + PIN auth, PIN hashed SHA-256 in tab `Users`.
- `google-apps-script/Code.gs`, the real contract: `doGet` with `?action=`, `doPost` with `{apiKey, action, data}`, 14 actions.
- `src/app/api/portal/login/route.ts`, the only server route that existed, already proxying `authLogin`.
- `src/context/PortalAuthContext.tsx`, the old demo auth in `localStorage`.
- `src/data/jemaatData.ts` (2283 lines) and `src/data/usersData.ts` (1283 lines), the PII that had to leave `src/`; both now live in `data/legacy/`.
- `.env.example`, the server-only variables, and `netlify.toml`, the deploy target.
- Next.js 16 route handler and `cookies()` docs. Taken: `cookies()` is async, handlers need `runtime = 'nodejs'`.

## Rules
- The secret never reaches the browser. `PORTAL_API_KEY` and `PORTAL_SESSION_SECRET` are read only in `src/app/api/**` and `src/lib/portal/**`. The limit is the stand-in, which reads its key from its own env.
- One gate for every read. A portal route that returns jemaat data first verifies the signed session cookie and the role it carries. The limit is `/api/portal/login`, `/api/portal/session` and health.
- The contract is Apps Script's, not a new one. Every server call uses the shapes already in `Code.gs`. The limit is the stand-in, which implements the same 14 actions.
- Demo without PII. `scripts/mock-gas/seed.json` holds synthetic jemaat only. The limit is the seed script, which may learn column shape and must copy nothing from real records.
- No new runtime dependency. Node's `crypto` signs the cookie. The limit is a test-only tool.
- Public pages keep their structure: fix what is broken, clipped or wrong, not the brand. The limit is the portal chrome.

## Riskiest unknown
Whether the portal screens could read from the server without a rewrite of their data plumbing. Answered in the core stage, but the questions were: did the seven pages take data as props from one loader, or import arrays directly in a dozen places? Did the Apps Script response shape match the fields the components already render? If the pages are welded to bundled arrays, the slice becomes an adapter layer plus one vertical slice (login, session, sensus) and the rest follow the same seam. That is what happened.

## Asks
- [x] 1. Login is a real session: `POST /api/portal/login` verifies WA + PIN against the backend, sets an HttpOnly, SameSite=Lax cookie signed with `PORTAL_SESSION_SECRET`, and returns only the user's own profile. A wrong PIN sets no cookie and answers one generic message. (evidence: `.100x/review/proof-round2.txt`)
- [x] 2. `GET /api/portal/session` returns the profile from the cookie alone, and `POST /api/portal/logout` clears it. No portal screen trusts `localStorage` for identity. (evidence: `.100x/review/proof-round2.txt`)
- [x] 3. Server read routes for sensus, presensi, tamu, persembahan, pokok doa, roster, birthdays and summary stats, each role-scoped from the session, each proxying the Apps Script action. (evidence: `verify/checks/roles.ts`)
- [x] 4. Server write routes for presensi, tamu, persembahan, pokok doa, update PIN and roster confirm, each validating input and requiring a role allowed to write it. (evidence: `verify/checks/roles.ts`)
- [x] 5. No congregation PII in the client bundle or in `src/`: a scan finds zero of three known real strings, and the real data files sit in `data/legacy/`. (evidence: `verify/checks/privacy.ts`)
- [x] 6. Demo mode is explicit and synthetic: the stand-in serves fabricated jemaat, and an unconfigured deployment says so in plain Indonesian instead of faking data. (evidence: `scripts/mock-gas/seed.json`)
- [x] 7. `google-apps-script/Code.gs` takes `API_SECRET` from `PropertiesService`, compares it in constant time, keeps `ping` open and requires the key everywhere else, and no longer contains a hardcoded secret. (evidence: `google-apps-script/Code.gs`)
- [x] 8. Proof, planted case: a known-good PIN logs in, the same PIN altered by one digit does not; recorded in one test run. (evidence: `.100x/review/proof-round2.txt`)
- [x] 9. Proof, control + planted PII: the shipped tree contains no real congregation string, and the scan fails on a copy where one is pasted in. (evidence: `verify/red/privacy.txt`; manually recorded red run)
- [x] 10. Proof, contract: a test exercises each of the 14 actions using the method `Code.gs` declares and records the per-action success count plus parity between the action names in `Code.gs` and the stand-in. (evidence: `verify/checks/contract.ts`)
- [x] 11. Public site polish: screenshots at 15 viewport sizes from 360 to 1440 with no clipped text or overlapping controls on the portal screens. Refreshed after round 5: 120 authenticated populated font-ready captures (8 screens × 15 widths, incl. member prayer) in `.100x/shots/final-review-round6-fixed/`; all 342 overlapping slices visually inspected with 0 confirmed clipping/overlap defects; keyboard traversal 120/120 states (360px dashboard retested loaded 16/16). (evidence: `.100x/review/round-6/triage.md`)
- [x] 12. One command runs it: `npm run dev` plus `npm run mock:gas` documented in the README with the env block, and the README says plainly what is not deployed. Verified in README (run block + env + not-deployed notes); this run executed the equivalent prod path (`next start` + stand-in) end to end. (evidence: `README.md`)

## Scope
In: Next.js 16 App Router route handlers under `src/app/api/portal/**`, the session module under `src/lib/portal/**`, the seven portal pages' data plumbing, `google-apps-script/Code.gs`, a Node stand-in server for Apps Script, synthetic fixtures, `.env.example`, README run instructions. Out: deploying to Google or Netlify, changing the public brand or copy voice, new paid services, a real database, i18n. Sizes: portal from 360 to 1440 wide, touch first.

## Test material
- `data/legacy/jemaatData.ts` and `data/legacy/usersData.ts` may be read to learn column shape and must never be copied into a file that ships.
- The stand-in's seed: `scripts/mock-gas/seed.json`, 13 synthetic jemaat, 4 users across 4 roles, PIN `123456` for the demo accounts.
- Raw command output stays under `.100x/`.

## Do not
- Do not write, commit or print a real PIN, WA number or NIK anywhere, including logs and screenshots.
- Do not touch the main checkout `C:\Users\jtoem\Repo\LandingPage_Baitani`; all work happens in this worktree.
- Do not run `git push`, force or rewrite history.
- Do not keep the hardcoded `API_SECRET` in `Code.gs`, even as a fallback.
- Do not delete `data/legacy/`; nothing in `src/` may import it.

## Assumptions
- Google cannot be deployed from here, so the Apps Script stand-in ships with the repo and the deploy steps live in the README.
- The session cookie carries the role, signed, and the roles are the four already in the app: Gembala, Sekretariat, Guru, Jemaat.
- PIN reset stays a WhatsApp hand-off to the secretariat, because no OTP gateway exists and ADR-0002 rejects paid gateways.
- Portal pages keep their visual language; only data plumbing, states and measured defects change.

## Must not break
Kind auth-and-data-integrity, then screen-sizes. A request with no valid signed session never returns any jemaat record, and the tree never contains a real congregation string in a shipped path. Checked by the planted-cookie test, the PII scan and screenshots at every size.

## Properties
- State: a session is `{uid, role, iat, exp}` inside one signed cookie; a request is `{cookie?, action, params}`; the backend holds rows per tab.
- Transitions: login succeeds, login fails, session expires, logout, role-scoped read, role-scoped write.
- Preconditions: login needs a registered WA and a PIN whose SHA-256 matches; a read needs a valid, unexpired signature; a write needs a role in that action's allow list.
- Postconditions: a failed login leaves no cookie and one generic message; a successful login sets exactly one cookie with `HttpOnly` and `SameSite=Lax`.
- Invariants: no portal route answers another user's PII without a valid session; the cookie signature never verifies with a different secret; `API_SECRET` is absent from the tree.
- Liveness: from any valid session, a read returns within the 15s upstream timeout or answers a typed error, never hangs.

## Moment
The owner opens `/portal` on a phone, logs in with a real WA + PIN, and the sensus table that used to be baked into JavaScript now shows the row the church actually edited in the Sheet an hour ago.

## Judge focus
- Does the login screen set an HttpOnly cookie on a good PIN and none on a bad one, verified in the browser?
- Does any portal route answer jemaat data without a session cookie?
- Does the repository contain any real name, NIK or WA number in a path that ships?
- Does every portal screen still render on a 360 px phone with nothing clipped?
- Can a Gembala reach the pastoral tab while a Jemaat cannot, from the same build?
- Does the README run instruction work from a clean clone with only the documented env?
