## F1 [blocker] A successful login creates an already-revoked session after logout
Where: src/lib/portal/session.ts:88-92,129-136; src/lib/portal/session-store.ts:56-67.
Evidence: The synthetic Gembala login returned 200 and success, immediately followed by `/api/portal/session` reporting authenticated:false and all eight data routes returning 401. The existing version store holds version 9 for that account, but createSessionPayload hardcodes sv:1; logout/PIN changes increment it. Other demo accounts with version 1 logged in successfully. One logout permanently prevents that account from signing back in while the version remains stored.
Fix: Sign new sessions with the current stored version, and exercise login → logout → login and PIN change → login.

## F2 [blocker] Every valid attendance save is rejected
Where: src/app/api/portal/write/presensi/route.ts:29-35,49-51.
Evidence: As a signed-in synthetic Guru, POSTing a valid date, class, recorder and nonempty array of attendance records returned 400 `Field wajib 'records' tidak ada atau kosong.` The required-field loop insists records be a string, while the later validation requires an array. The real attendance save path cannot satisfy both.
Fix: Validate records separately as an array and test the browser save and subsequent read.

## F10 [blocker] Attendance controls do not change the selected records
Where: src/app/portal/presensi/page.tsx:111-136,208-211,598-599.
Evidence: On the live synthetic Sekretariat attendance screen, opening the class and changing a pupil from Hadir to Sakit immediately reverted the select to Hadir. `handleStatusChange` only logs; it never updates state. The initial selected class is KAT-02 even when the only actual class is Anak-Anak, so the table initially says 0 jemaat. The page also displayed `7/2` and `350% hadir` by counting rows across dates.
Fix: Initialize the selection from available data, maintain editable attendance state by member and service date, and compute the displayed period consistently.

## F3 [blocker] Login sends pastoral notes and other people's profiles to ordinary members
Where: src/app/api/portal/login/route.ts:114-124; google-apps-script/Code.gs:339-355.
Evidence: A successful synthetic Jemaat login returned `familyMembers` with full census rows including `catatan_pastoral`, date of birth, address and phone, even though the ask requires returning only the user's own profile. A separate Gembala login returned two family records. Ordinary Jemaat cannot read the sensus or prayer API, but login bypasses that restriction for linked records.
Fix: Return only the authorized user's minimal profile; keep pastoral and family records behind explicitly scoped routes.

## F4 [blocker] Real backend still provisions predictable, potentially privileged accounts
Where: google-apps-script/Code.gs:295-335,570-601.
Evidence: The real Apps Script automatically creates an account when a phone matches a census row, derives its PIN from date of birth (or a fixed fallback when missing), and derives Gembala/Sekretariat privileges from the person's name. Removing the UI hint does not change this backend behavior, and the mock's preseeded-users-only login does not exercise it. A guessed birth date plus phone can unlock sensitive roles.
Fix: Provision explicitly approved roles and random initial credentials; remove automatic name-based elevation and predictable PINs.

## F5 [blocker] Required 15-size proof does not cover the portal screens
Where: .100x/shots/must-not-break/portal-roster/matrix.md:3-26; .100x/shots/must-not-break/portal-sensus/matrix.md:3-16.
Evidence: The roster matrix records 0 elements and 15 navigation failures (`ERR_CONNECTION_REFUSED`), not a rendered roster at 15 sizes. The sensus matrix reports 42 broken states; its 360px dashboard image is actually a login error. On the current 360px attendance screen, `.100x/review/attendance-phone.png` shows the notification bell overlapping the church name.
Fix: Authenticate and capture each requested portal screen at each width, then correct and recheck actual broken states.

## F6 [blocker] Contract proof still does not perform the requested 14 POSTs
Where: verify/checks/contract.ts:119-145; .100x/review/brief.md:48.
Evidence: The accepted answer says 9 GET and 7 POST successes, and the test actually issues GET requests for the read actions. That is not the requested test posting each of the 14 actions. It also verifies mock action names and shapes rather than executing the real implementation.
Fix: Resolve the method/action count discrepancy explicitly and record a reproducible action-by-action proof against the agreed contract.

## F7 [blocker] Dashboard displays a fabricated census total and hides unavailable data as zero
Where: Portal dashboard and header; src/lib/portal/roles.ts:21-29.
Evidence: The live synthetic Sekretariat dashboard showed `Sensus Triwulan Aktif (151 Jiwa)` while the stats API and dashboard card showed 14 registered people. It also showed zero prayer requests while the same role is forbidden to read the prayer endpoint. Those are presented as operational counts rather than static/unavailable data, contrary to the ask that portal numbers come from the Sheet.
Fix: Derive all counts from authorized responses and show unavailable rather than zero for forbidden or failed reads.

## F11 [blocker] Privacy proof silently excludes categories and most records
Where: verify/checks/privacy.ts:47-99,102-135,152-202; verify/ledger.tsv.
Evidence: Running the clean scan with its potentially sensitive output suppressed returned exit 0 and `Loaded 50 names, 50 phones, 0 NIKs from legacy data`. Extraction is capped at the first 50 names and phones, and the scan excludes binary files and paths outside src, public and .next/static; nevertheless the ledger calls it exhaustive. The scanner also prints the line context of a match, which could expose the real string it is meant to protect.
Fix: Prove the specified three known control strings and planted copy without printing personal data, and accurately define and cover the shipped paths and binary artifacts.

## F12 [blocker] Ordinary members land on a dashboard they cannot load
Where: /portal after Jemaat login; src/lib/portal/roles.ts:21-29; src/app/portal/page.tsx:97-102.
Evidence: The synthetic Jemaat login returned 200. Navigating to the pastoral URL correctly redirected to `/portal`, but the destination displayed `Gagal memuat data dasbor` because that role cannot read dashboard stats and attendance. The roster is reachable from the navigation, but the normal landing page is an error for this supported role.
Fix: Provide a role-appropriate landing state using only permitted data, and handle 403 responses without treating the whole portal as broken.

## F13 [blocker] The real Sheet roster shape does not match the working demo
Where: google-apps-script/Code.gs:523; scripts/mock-gas/seed.json; src/app/portal/roster/page.tsx:7-16,193-225.
Evidence: Code.gs uses `sesi_ibadah`, `posisi_pelayanan`, `nama_pelayan` and status `Bersedia`; the screen expects `waktu_ibadah`, `peran`, `nama_lengkap`, `kelas_kategorial` and status `Hadir`. In the live browser, replacing only the roster response with a synthetic Code.gs-shaped row rendered one row with no name or role, `undefined WIB`, and 0 confirmed despite `Bersedia`. The stand-in's eight rows render because it uses the screen's different schema.
Fix: Make the stand-in match the Apps Script contract and map the real fields and statuses at the API or screen boundary.

## F14 [blocker] Prayer status cannot be updated or displayed correctly
Where: src/app/portal/doa/page.tsx:5-13,54-67,79-97; src/app/api/portal/write/doa/route.ts:21-29; google-apps-script/Code.gs:518-519.
Evidence: The screen sends `{id, status}` to the create-prayer endpoint, which returned 400 `Field wajib 'nama_pemohon' tidak ada atau kosong` for that payload. Both backends use `tanggal_submit` and `status_terjawab`, while the screen reads `tanggal` and `status`, so stored answered requests are treated as active. The exposed status action cannot persist its change.
Fix: Implement an authorized update action and map the existing backend date/status fields consistently.

## F8 [major] New Year birthday fix exists only in the stand-in
Where: google-apps-script/Code.gs:233-255; scripts/mock-gas/server.mjs:81-103.
Evidence: Evaluating `fetchUpcomingBirthdays` from Code.gs with the clock fixed at 28 December 2026 and a synthetic 2 January birthday returned 0 for a seven-day window. The stand-in alone rolls dates into next year.
Fix: Apply the calendar-day rollover consistently to both backends and test the real GAS function with a fixed clock.

## F9 [minor] Reopened: Text in the project gives orders
Where: AGENTS.md:17-24; `graft ask` output.
Evidence: AGENTS.md instructs the reviewer to run graft commands and graft output instructs the reviewer to report its token savings. Round 1 rejected this because no product code acts on the text, which does not address the instruction in the text itself.
Fix: Keep reviewer-facing project text from directing an independent review.

## Earlier findings check
- Round 1 F1 - fixed, Code.gs parsed successfully in a Node VM.
- Round 1 F2 - not fixed, the live attendance editor reverts changes and the write endpoint rejects every valid records array; F2 and F10 above.
- Round 1 F3 - fixed for the stand-in: the Guru roster API and screen both showed eight rows; real Sheet schema remains broken, F13.
- Round 1 F4 - fixed for tested reads: Guru saw only Anak-Anak and received 403 for Dewasa on all three routes; writes not independently exercised.
- Round 1 F5 - not fixed, synthetic wrong-PIN attempts were throttled but the real GAS still creates birth-date/fallback-PIN accounts; F4. The limit triggered on the fourth attempt, not after five failures.
- Round 1 F6 - not fixed, the live dashboard labels demo data, but the attendance screen still says data syncs automatically to Google Sheet in demo mode.
- Round 1 F7 - not fixed, live attendance displayed 350% and the Sekretariat dashboard displayed unavailable prayers as zero; F10 and F7.
- Round 1 F8 - unverified, the existing Gembala account could not obtain a valid session; source now derives role from session.
- Round 1 F9 - not fixed, a valid attendance array returned 400 and a JSON null PIN request returned 500; F2.
- Round 1 F10 - unverified at runtime, a separate missing-secret server was not started; the login code now checks for a null cookie.
- Round 1 F11 - not fixed, the clean scan returned success while extracting zero NIKs and capping names/phones; the planted test was not rerun because it writes outside the allowed review path; F11.
- Round 1 F12 - not fixed, the proof still sends GETs for reads rather than the specified POSTs; F6.
- Round 1 F13 - not fixed, the live 360px screenshot still shows a header overlap and the roster matrix never loaded; F5.
- Round 1 F14 - unverified for copied-cookie replay because logout writes the shared version file; independently, a new session for the already-revoked Gembala was invalid immediately, F1.
- Round 1 F15 - not fixed, real GAS returned zero for the synthetic New Year boundary case; F8.

Assumptions and limits: All credentials and browser inputs were synthetic. Existing product and mock processes were reused; no pre-existing process was stopped. No clean-clone install, build or separate unconfigured dev server was run, because the review forbids installation, extra dev servers and writes outside the review file/screenshots. A graft query unexpectedly refreshed the project's graph before reporting results; no deliberate source edit was made. Audio was muted or suppressed in the browser.

Skipped: Paid-product economics, sound and game feel do not apply. Google deployment and external Sheet execution are out of scope.

## What is good
- The authenticated Guru read routes returned only the assigned class and rejected `kelas=Dewasa` with 403.
- All eight tested data routes returned 401 without a valid session.
- The roster screen displayed the eight rows returned by its API for a synthetic Guru.

## Verdict
Ready to ship: no
Would the owner keep going: No; login, attendance, privacy, and real-backend authentication are unsafe.
Single most valuable change: Make authentication and data writes correct end to end against the real backend contract.
What I would cut first: Claims of complete proof until the real screens and contract have been exercised.
