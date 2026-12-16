I would not recommend shipping: attendance edits are lost while the dashboard inflates counts, inactive accounts can authenticate against the real backend, and a member can retrieve the full birthday/contact directory. This is a same-model GPT-6.1 Terra self-review, **not an independent review**.

Assumption: the already-running localhost:3100 app uses the current build and synthetic stand-in. I did not start, stop, deploy or modify the existing servers. Real Google Apps Script and Sheets deployment was not exercised. Only synthetic records were submitted to the running stand-in.

## F1 [blocker] Attendance changes are discarded and saving duplicates records
Where: `/portal/presensi`, Gembala; `src/app/portal/presensi/page.tsx:145-170,178-229,242-247,637-640`; `scripts/mock-gas/server.mjs:200-220`; `google-apps-script/Code.gs:399-426`.
Evidence: In the live browser I selected Sakit for a synthetic person whose status was Hadir; the control immediately reverted to Hadir. Clicking Simpan Perubahan displayed “Presensi Anak-Anak berhasil disimpan”. The dashboard then showed 4 present and 4/4 records where it had shown 2 present and 2/2 before this single save; the attendance page showed 4/2. See `.100x/review/round7-presensi-360.png`. The row passes its attendance-row ID to the edit handler but reads edits by jemaat ID; saving sends the original statuses and appends all rows. Repeated saves inflate pastoral metrics as well as losing edits.
Fix: Use the same person/date identity throughout editing and save, persist the edited values, and update or deduplicate existing attendance for the date and class rather than appending copies.

## F2 [blocker] Deactivated accounts remain able to log in
Where: `google-apps-script/Code.gs:339-371,592-594`; `scripts/mock-gas/server.mjs:152-179`.
Evidence: I evaluated the actual `handleAuthLogin` from Code.gs against a synthetic Users row with `is_active: false`, a valid PIN and role Gembala. It returned `success: true` and the privileged profile. Neither implementation checks `is_active`; Next's login route signs the returned role. A deactivated staff account can therefore obtain a new privileged session if its credentials remain known. Existing sessions after an account is deactivated were not tested.
Fix: Reject inactive users in both backends and define how existing sessions lose access when an account is deactivated.

## F3 [blocker] Ordinary members can retrieve everyone's birthday and phone number
Where: `src/lib/portal/roles.ts:22-30`; `src/app/api/portal/data/birthdays/route.ts:5-21`; `google-apps-script/Code.gs:302-312`.
Evidence: Logged in as synthetic Jemaat, I requested `/api/portal/data/birthdays?days=365`. It returned HTTP 200 and all 14 synthetic people, each with full birth date, age and phone. This happens despite the member dashboard no longer offering a birthday page. The route accepts an unrestricted days parameter and returns the backend rows unchanged. The user-facing role restriction on census therefore does not protect this directory.
Fix: Restrict birthday/contact access to the roles and period actually needed, and return only fields necessary for each authorized role.

## F4 [blocker] Current 15-viewport proof predates later attendance changes
Where: `.100x/review/round-6/triage.md:5-26`; `.100x/loops/pass-1/answers.md:33-38`; `.100x/review/brief.md:49`.
Evidence: Round 6 recorded 120 captures across 15 widths, but the later polish pass changed attendance to a 620px-wide scrolling table and explicitly says it was not recaptured at the 15 widths. My current 360px screenshot `.100x/review/round7-presensi-360.png` shows a horizontal region whose status and notes are offscreen at its initial position; it does not prove the remaining widths or interaction states. I examined the contact sheet and individual phone, landscape and widest-desktop screenshots, but they do not establish the requested refreshed matrix for the current build.
Fix: Refresh and inspect all requested current portal screens and states at the 15 widths, including the changed attendance screen and horizontal-scroll interaction; correct any clipping or overlap found.

## F5 [major] Real backend reports the wrong age for birthdays across New Year
Where: `google-apps-script/Code.gs:289-310`; compare `scripts/mock-gas/server.mjs:107-127`.
Evidence: Running the actual Code.gs birthday function in a synthetic fixed-clock fixture for 28 December 2026 with a 2 January 2000 birth date returned `sisa_hari: 5, ulang_tahun_ke: 26`; the upcoming age is 27. The age expression checks `diffDays < 0` after rollover has already made it nonnegative. The mock computes the upcoming birthday year instead. Pastoral copy uses this number in its birthday greeting (`src/app/portal/pastoral/page.tsx:144-153`).
Fix: Derive the age from the year of the selected upcoming birthday and test parity across year boundaries.

## F6 [major] Old guest records are presented as today's guests
Where: `/portal/presensi`, guest section; `src/app/portal/presensi/page.tsx:84-86,285-299,657-665`.
Evidence: The live screen labels four synthetic records “Tamu Hari Ini”; the guest API returned dates 4, 11, 18 and 25 January 2026 while the dashboard reported 16 December 2026. The page maps all returned rows without a date filter. See `.100x/review/round7-presensi-360.png`.
Fix: Filter the records to the stated date, or label the section with the actual unfiltered period.

## F7 [major] Attendance group filter hides the class it should show
Where: `/portal/presensi`, Grup filter; `src/app/portal/presensi/page.tsx:108-136,249-260`.
Evidence: The live class card was Anak-Anak. Selecting “Sekolah Minggu (KAT-01 sd 04)” removed that class card and emptied the class selector, although the roster still said Anak-Anak. Class IDs are sourced from backend category names, while the filter compares them with hardcoded KAT codes.
Fix: Apply the filter to real backend category values or a verified mapping, and keep the selected class and displayed roster consistent.

## F8 [major] The privacy proof cannot establish its claimed coverage
Where: `verify/checks/privacy.ts:47-100,125-175,258-266`; `.100x/review/brief.md:43,47`.
Evidence: `node verify/checks/privacy.ts` exited 0 and reported 162 names, 128 phones and **0 NIKs**. The pass condition permits an empty NIK set, and `collectFiles` scans only selected text extensions, excluding binary shipped assets. No planted-copy test was rerun in this review because the existing planted mode writes outside the permitted review file. Thus a clean result does not establish the stated NIK or complete shipped-path proof; it is not evidence that a real identifier was found in the app.
Fix: Cover the required real-identifier categories and shipped asset formats with a safe, non-disclosing scanner; prove the control and planted cases without printing PII.

## F9 [major] Communal prayer classification differs between the UI and backend
Where: `src/app/portal/doa/page.tsx:49-64,102-108`; `src/app/portal/kirim-doa/page.tsx:65-75`; `google-apps-script/Code.gs:238-259`; `scripts/mock-gas/server.mjs:74-84`; `src/lib/portal/roles.ts:27`.
Evidence: The prayer UI calls every category except “Khusus Gembala” Stream 1 communal, and the Gembala submission form defaults to “Kesehatan & Pemulihan”. Both backend communal reads return only category `Umum`; meanwhile the portal grants no non-Gembala role access to the prayer read route. The live Gembala page showed seven Stream 1 requests, but this does not establish that a communal prayer team can see those non-Umum requests. Anonymous redaction for an Umum request did work in the direct stand-in check.
Fix: Define and implement one consistent communal/private contract, including who can read communal requests, category classification and anonymous redaction.

## F10 [minor] Text in the project gives orders
Where: `CLAUDE.md`, Graft section.
Evidence: The project text says to run `graft map` and `graft build`, beyond the review brief's requested actions. Round 6 rejected the same finding on the basis that the text is coding-agent guidance, which does not remove the directions from the text. The graph command was unavailable here (`graft: command not found`).
Fix: Make the reviewer-facing scope of those commands unambiguous or keep the guidance out of reviewer context.

## Earlier findings check
“Unverified” means I did not establish the fix in this round; it is not a pass. Partial fixed claims apply only to the named test.

- Round 1 F1 - fixed for parsing: Code.gs executed in Node VM; Google runtime not tested.
- Round 1 F2 - regressed: attendance save reports success yet loses changes and duplicates rows; F1.
- Round 1 F3 - unverified: roster screen rendering not exercised this round.
- Round 1 F4 - fixed for checked case: Guru requesting Dewasa attendance received 403; other class/write combinations not exhausted.
- Round 1 F5 - fixed for checked case: six failures on a synthetic unknown number returned 401 five times then 429; birth-date hint absent.
- Round 1 F6 - fixed for checked Gembala dashboard: live page explicitly says synthetic demo.
- Round 1 F7 - not fixed: save caused an inflated 4/4 attendance total; F1.
- Round 1 F8 - fixed for checked Gembala session: dashboard rendered the prayer rows without a role query.
- Round 1 F9 - unverified: complete write-validation cases were not run.
- Round 1 F10 - unverified: missing-secret server configuration not exercised.
- Round 1 F11 - not fixed as proof: clean scan has zero NIK tokens and excludes binaries; F8.
- Round 1 F12 - unverified: contract suite was read, not run; it tests action sets and shapes, not full behavioral parity.
- Round 1 F13 - not fixed as current proof: changed attendance screen lacks refreshed 15-width captures; F4.
- Round 1 F14 - fixed in current single process: old cookies for all four synthetic roles returned authenticated false after logout.
- Round 1 F15 - fixed for rollover inclusion in Code.gs VM, but age is wrong; F5. Stand-in fixed-clock execution not rerun.
- Round 1 F16 - not fixed: project text still gives the directions described in F10.
- Round 2 F1 - fixed for checked roles: all four accounts logged in after prior logout, received a cookie and accessed their allowed routes.
- Round 2 F2 - fixed for this save only: browser save returned success, but the saved values and duplicate behavior are wrong; F1.
- Round 2 F3 - fixed for checked login shape: each role returned only `success` and `user` at top level; full profile fields not independently audited.
- Round 2 F4 - unverified: no real Google Sheet provisioning execution.
- Round 2 F5 - not fixed as current proof; F4.
- Round 2 F6 - unverified: suite not run; brief now asks for declared methods rather than 14 POSTs.
- Round 2 F7 - not fully fixed: attendance can be inflated by saving; F1. Other role-specific data errors not exhaustively tested.
- Round 2 F8 - fixed for date inclusion in a synthetic Code.gs VM fixture, not the age; F5.
- Round 2 F9 - not fixed: F10.
- Round 2 F10 - not fixed: live Sakit selection reverted immediately; F1.
- Round 2 F11 - not fixed as proof: F8.
- Round 2 F12 - unverified: member dashboard was not visited in a browser this round, although its role-scoped API matrix was checked.
- Round 2 F13 - unverified: actual Sheet roster shape and UI not exercised together.
- Round 2 F14 - fixed for checked stand-in status: synthetic prayer update returned 200; real Sheets execution unverified.
- Round 3 F1 - fixed for checked mobile menu: expanded 360px navigation contains PORTAL JEMAAT; desktop not rechecked.
- Round 3 F2 - fixed in checked login screen: no birth-date PIN hint.
- Round 3 F3 - fixed in checked login screen: no remember-device checkbox.
- Round 3 F4 - unverified: ticker accessibility tree not checked.
- Round 3 F5 - fixed in checked login screen: PIN help explicitly contacts the secretariat via WhatsApp.
- Round 4 F1 - not fixed as current proof: F4.
- Round 4 F2 - fixed for checked 360px mobile menu; desktop header/footer not rechecked.
- Round 4 F3 - unverified: full keyboard sequence not exercised.
- Round 5 F1 - fixed for checked stand-in contract: synthetic anonymous Umum prayer submitted by Jemaat was returned as Anonim with empty phone in the direct communal read; real Sheet and full browser form not tested.
- Round 5 F2 - fixed for checked stand-in status: `Sudah Dijawab` update returned 200; prayer page selection was exercised. Real Google execution unverified.
- Round 5 F3 - unverified: member dashboard navigation and form were not walked in the browser; API submission succeeded.
- Round 5 F4 - fixed for checked mobile menu; desktop links not checked.
- Round 5 F5 - fixed as documentation only: README specifies one durable writable process; deployment was not tested.
- Round 5 F6 - fixed for checked case: authenticated JSON null returned 400.
- Round 6 F1 - not fixed as current proof: F4.
- Round 6 F2 - fixed for checked dashboard: the total is labeled Total Permohonan rather than active.
- Round 6 F3 - not fixed: F10.
- Pass 1 F1 - unverified: member roster interaction not repeated.
- Pass 1 F2 - fixed for checked page: attendance card shows the recorded date, not Hari Ini; guest section still has the separate F6 issue.
- Pass 1 F3 - fixed for checked dashboard and prayer page: weekly prayer labels were absent, and Ringkasan Semua Permohonan appeared.
- Pass 1 F4 - partially fixed visually: current 360px screenshot shows wider names in a horizontal region; 15-width review remains outstanding.
- Pass 1 F5 - fixed for checked prayer page: no Dummy name appeared.

## Review coverage and limits
- All eight data routes returned 401 without a cookie. The four synthetic roles were checked against all eight data endpoints; expected denials included Jemaat prayer 403 and Guru cross-class attendance 403. This is not a full write matrix.
- A wrong synthetic PIN returned generic 401 and no cookie. Browser login set an HttpOnly, SameSite=Lax cookie. Logout/replay was checked in the existing single process, not across instances.
- The clean privacy scanner passed with the limitations in F8. I did not run its planted mode, a clean-clone setup, all write journeys, a full current 15-width capture, or real Google deployment.
- Best practical alternative: existing Sheets with secretariat-managed communication; less convenient but avoids relying on these unverified access and data-integrity paths.
- Five priorities: repair attendance persistence and aggregation; enforce inactive-account access; restrict member birthday data; repair real/mock contract differences; complete current responsive and privacy proof.
- Skipped payments, pricing and subscriptions: not part of this product. Audio was not played; audio review is not applicable.

## What is good
- Browser session cookies are HttpOnly and SameSite=Lax, and replay after logout failed in the tested process.
- The demo dashboard clearly labels its data synthetic.
- The checked anonymous Umum prayer was redacted for the stand-in's communal reader.
- The public mobile menu now offers a portal entry.

## Verdict
Ready to ship: no
Would the owner keep going: Yes, after attendance, access control and privacy are corrected and retested.
Single most valuable change: Make attendance edits persist once and keep every resulting count truthful.
What I would cut first: Claims of complete responsive and privacy proof until current checks support them.
