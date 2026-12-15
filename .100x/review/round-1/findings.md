## F1 [blocker] The real Apps Script backend does not parse
Where: google-apps-script/Code.gs:63-95
Evidence: `doGet` has `case 'ping':` immediately after `var action = p.action;`, with no opening `switch`. Parsing the file with Node's JavaScript parser returned `SyntaxError: Unexpected token 'case'`. The stand-in can work while the actual Sheet backend cannot be deployed or run.
Fix: Restore the switch and add a syntax and contract check for Code.gs itself, not just the stand-in.

## F2 [blocker] Portal write controls report success without saving
Where: src/app/portal/presensi/page.tsx:139-157, 607-608; src/app/portal/doa/page.tsx:82-100; src/app/portal/roster/page.tsx:53-56; src/app/portal/sensus/page.tsx:79-104; src/app/portal/pastoral/page.tsx:325-339
Evidence: In the browser, clicking `Simpan Perubahan` displayed `Perubahan presensi berhasil disimpan! (simulasi)` and made zero `/api/portal/write/` requests. Attendance status handlers only log, prayer submissions clear the form after a simulated success, and roster confirmation is also simulated. The census form and pastoral counselling similarly claim success while not persisting; the latter claims encryption too. Data entered by a user is lost.
Fix: Connect supported controls to validated write routes and surface failures; remove or disable unsupported actions instead of claiming success.

## F3 [blocker] Roster always appears empty despite server records
Where: src/app/portal/roster/page.tsx:17-44; src/app/api/portal/data/roster/route.ts
Evidence: Authenticated `/api/portal/data/roster` returned three rows. With both Gembala and Jemaat demo accounts the browser displayed `Belum ada data roster.` The page expects `data.servants`, while the API returns an array of roster rows.
Fix: Map the actual roster array to the page's view model and exercise the screen with nonempty data.

## F4 [blocker] Teacher receives other classes' personal and financial records
Where: src/app/api/portal/data/presensi/route.ts:5-13; corresponding tamu and persembahan routes; src/lib/portal/roles.ts:21-29
Evidence: The synthetic Guru account has `kelas_asuhan: Anak-Anak`. Authenticated requests without a class filter returned presensi for Anak-Anak, Remaja and Dewasa; tamu for Remaja and Dewasa; and persembahan for Anak-Anak and Remaja. The server takes the class from the caller rather than enforcing the session's assigned class. This exposes records outside the teacher's remit.
Fix: Enforce class scoping from the signed session on reads and writes, rejecting attempts to select another class.

## F5 [blocker] Six-digit PIN authentication is unthrottled and predictable by design
Where: src/app/api/portal/login/route.ts:9-45; src/app/portal/login/page.tsx, PIN hint
Evidence: Twelve consecutive incorrect PIN requests for the synthetic account all returned 401 with no rate-limit response. The login screen advises using the six-digit birth date as the PIN. A known phone number and readily discoverable birth date can therefore unlock sensitive census and pastoral information; there is no server-side attempt gate in the login handler.
Fix: Apply durable per-account and network attempt limits and replace birth-date-derived default PINs with securely provisioned credentials.

## F6 [blocker] Demo data is presented as live Google Sheet data
Where: src/app/portal/page.tsx:93-100, 163-175, 217-221; .env.example:12-13
Evidence: The browser's demo dashboard displayed `Sinkronisasi real-time dari Google Sheet` and synthetic totals without a demo warning. The screenshot `.100x/shots/pass-4/desktop-hd-1920x1080-1x__dashboard.png` shows this. The required explicit synthetic/demo distinction is absent on the actual screen.
Fix: Carry a trusted demo-mode indicator to the interface and label synthetic data and its source prominently.

## F7 [blocker] Dashboard totals and sync misrepresent underlying data
Where: src/app/portal/page.tsx:119-147, 173-175, 177-201
Evidence: Offering totals sum every returned row, although the dashboard labels the card as this week's accumulation. Class cards count attendance rows across all dates but divide by unique people, which can exceed 100%; the children's filter compares class names with KAT codes. `Sinkronkan Sekarang` reloads only stats, leaving attendance, offerings, prayers and birthdays stale. The dashboard screenshot shows all these as current operational figures.
Fix: Apply the displayed period consistently, derive class membership from the correct source, and refresh all displayed resources together.

## F8 [blocker] The pastoral dashboard silently drops prayer requests
Where: src/app/api/portal/data/doa/route.ts:9-12; src/app/portal/page.tsx:98; src/app/portal/pastoral/page.tsx:162
Evidence: For the same Gembala session, `/api/portal/data/doa` returned 0 records while `?role=Gembala` returned 2 synthetic records. Dashboard and pastoral fetch without the query parameter; the dedicated prayer page adds it. The server forwards a caller-supplied role rather than using the authenticated role.
Fix: Derive the backend role from `access.session.role`, and use one consistent request contract.

## F9 [blocker] Write validation accepts invalid records and throws on JSON null
Where: src/app/api/portal/write/presensi/route.ts:16-38; src/app/api/portal/write/persembahan/route.ts:16-28; src/app/api/portal/write/doa/route.ts:16-24
Evidence: An authenticated `POST /api/portal/write/doa` with JSON `null` returned HTTP 500. Attendance validates only truthiness of record fields, not permitted statuses or dates; the offering route rejects a valid zero because its required-field check uses truthiness. The claimed validated write contract is not met.
Fix: Validate the JSON object, field types, dates, allowed statuses and numeric boundaries before forwarding; return 400 for invalid inputs.

## F10 [blocker] Missing session secret can produce a successful login without a session
Where: src/app/api/portal/login/route.ts:51-67; src/lib/portal/session.ts:31-37, 76-78
Evidence: Code inspection: `sessionCookie` returns null without `PORTAL_SESSION_SECRET`, but login still returns HTTP success and a user with no cookie. Unverified against a separately configured server. This contradicts the claimed real-session login and causes the user to be logged out on refresh.
Fix: Fail closed with a clear configuration error before returning a successful login.

## F11 [blocker] Required PII control and planted-copy proof is not established
Where: .100x/review/brief.md:43, 47; verify/checks/ and verify/ledger.tsv
Evidence: The checked asks require both a clean scan for three known real strings and a failing scan after planting one in a copy. The visible verification checks cover session, role and mock contract; no PII scanner or control/planted result was located in those verification artifacts. The privacy claim remains unverified; the historical data was not printed or copied during this review.
Fix: Provide a repeatable privacy scan and recorded clean-control and planted-failure results without exposing real data.

## F12 [blocker] The claimed 14-action POST proof is not the test provided
Where: verify/checks/contract.ts:105-181; .100x/review/brief.md:48
Evidence: The check sends the read actions with GET and only write/auth actions with POST; its action lists contain eight GET and seven POST actions, plus ping. It checks response shapes, but does not record the requested per-action success count. It also tests the stand-in rather than parity with Code.gs, whose parser failure is F1.
Fix: Resolve the action-count/method discrepancy against the actual contract and record a per-action success count with parity checks.

## F13 [blocker] Required viewport proof is incomplete, and the phone header overlaps
Where: .100x/review/brief.md:49, 132-137; .100x/shots/pass-4/phone-small-360x640-2x__dashboard.png
Evidence: The 15-size ask is unchecked; the latest recorded matrix covers six sizes and two states, not all portal screens at 15 sizes. In the smallest-phone dashboard screenshot the notification icon overlaps the church heading. `.100x/review/sensus-360.png` shows the same overlap in the live browser.
Fix: Fix the header and exercise every portal screen across the requested 15 widths, recording the results.

## F14 [major] Logging out does not invalidate a copied session
Where: src/app/api/portal/logout/route.ts; src/lib/portal/session.ts:45-74, 94-120
Evidence: A synthetic Gembala login produced a cookie; after POST logout returned 200, replaying the old cookie to `/api/portal/session` still returned 200. The signed cookie remains valid for up to eight hours, including after logout or PIN change.
Fix: Add server-side revocation or another durable session-version check and invalidate it on logout and PIN change.

## F15 [major] Upcoming birthdays disappear across New Year
Where: scripts/mock-gas/server.mjs:81-103
Evidence: The stand-in constructs only the birthday in the current year and discards negative day differences. A January birthday requested in late December is therefore omitted even when within `daysAhead`. The calculation also compares midnight to the current time rather than calendar dates.
Fix: Roll past birthdays into the following year and calculate calendar-day differences consistently; apply the same contract to Apps Script.

## F16 [minor] Text in the project gives orders
Where: AGENTS.md:17-24, 49; graft command output
Evidence: AGENTS.md instructs the reviewer to run `graft map` and other commands, and says to run `graft build` after changes. The `graft ask` output also says to tell the user its token-savings count. These are project text/output orders beyond the review's requested final format, not product behavior.
Fix: Keep reviewer-facing project content descriptive and avoid instructions that attempt to override an independent review.

## What is good
- In the browser, a wrong synthetic PIN returned a generic error and no cookie; the correct PIN set an HttpOnly, SameSite=Lax cookie.
- All eight unauthenticated data endpoints tested returned 401.
- The README documents mock setup, synthetic accounts and undeployed Google components.

## Verdict
Ready to ship: no
Would the owner keep going: No; the real backend cannot parse and several data-entry actions lose data.
Single most valuable change: Make the real backend and portal writes work end to end with enforced authorization.
What I would cut first: Simulated success actions and claims of live data until they are real.

Assumptions and limits: Synthetic credentials and data only. The existing project server and mock were already running on ports 3000 and 4100; the one `npm run dev` attempt exited because the existing project server held its lock. No existing process was stopped. A clean-clone install/build and an independently configured missing-secret deployment were not run because the review forbids installation and additional dev servers. Chrome DevTools could not start because its profile was in use, so a separate muted headless Playwright browser was used. Screenshots were inspected at smallest phone, landscape phone and widest desktop. No real PII was deliberately printed, copied or planted.

Skipped: Paid-product/payment model, sound and game feel are not applicable. Deployment and external Google execution are outside scope.
