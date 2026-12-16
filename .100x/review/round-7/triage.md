# Round 7 triage (same-model GPT-6.1 Terra self-review; findings in round-7/findings.md)

Verdict "Ready to ship: no" — 4 blocker, 5 major, 1 minor. All accepted (F10 accepted in part, see below).

## F1 [blocker] Attendance edits lost; saves duplicate — ACCEPTED, FIXED
Root causes: status `<select>` wrote edits keyed by attendance-row id while
the roster read them by `jemaat_id` (selection reverted on render); the save
payload sent the original `status_kehadiran` instead of the edited value; and
both backends appended a fresh row per record on every save.
Fix: edits keyed by `jemaatId` end-to-end (PupilAttendance.jemaatId, select
handler, save payload applies `editedStatus[jemaat_id]`, callback deps fixed);
mock `handleSubmitPresensi` and Code.gs `handleSubmitPresensi` now upsert per
(tanggal_ibadah, kelas_kategorial, jemaat_id) and report updatedCount.
Counts also fixed during recapture: class cards and header stats now count
the latest row per jemaat_id (duplicated legacy rows no longer inflate
"hadir" beyond registered count).
Evidence: new contract cases — mock re-save → 1 row, status Sakit; Code.gs
fixture re-save → updatedCount 1, row status updated in place.

## F2 [blocker] Inactive accounts can log in — ACCEPTED, FIXED
Both backends reject `is_active` false/0/'false' at login (mock server.mjs,
Code.gs handleAuthLogin). Existing sessions: documented in README — they end
at logout, PIN change (session-version bump), or cookie expiry; deactivation
does not instantly kill a live session (single-instance limit already stated).
Evidence: Code.gs fixture — inactive Gembala rejected, active Guru accepted.

## F3 [blocker] Members can pull the full birthday/phone directory — ACCEPTED, FIXED
`birthdays` read restricted to Gembala+Sekretariat (roles.ts, verify matrix,
roles property amended with evidence); route clamps `days` to 1..90 and
strips `no_hp` for non-Gembala (only Gembala receives phone numbers).
Evidence: roles check passes with new matrix; route code inspected. Jemaat
now receives 403 from requireReadAccess before any GAS call.

## F4 [blocker] 15-width proof predates attendance changes — ACCEPTED, FIXED
Rebuilt, restarted, and recaptured all 120 screens (8 screens × 15 widths,
authenticated, populated, fonts ready) into `.100x/shots/final-review-round7/`.
All 343 overlapping slices visually inspected (dashboard 49, member 15,
member-prayer 15, sensus 85, presensi 35+35 after fix, doa 47, pastoral 53,
roster 44): 0 confirmed defects after one fix — the first presensi pass found
status controls offscreen at 360–640px caused by an interim table min-width;
fixed by restoring full-width table and hiding the Catatan column below md,
then recaptured presensi (15) and re-inspected: 0 defects.

## F5 [major] Code.gs birthday age wrong across New Year — ACCEPTED, FIXED
Age now derives from the selected upcoming birthday's year (`upcomingYear`),
matching the mock. Evidence: fixed-clock 2026-12-28 fixture, born 2000-01-02
→ ulang_tahun_ke 27, sisa_hari 5.

## F6 [major] Old guests labeled "Tamu Hari Ini" — ACCEPTED, FIXED
Guest section now filters to the latest tanggal_ibadah present in the data
and headings it with that date ("Tamu 2026-01-25" on synthetic data).

## F7 [major] Group filter hid the shown class — ACCEPTED, FIXED
Group map now keys on real kelas_kategorial values (Anak-Anak, Remaja,
Dewasa, and the full Sheet labels incl. Senior 1/2); option labels drop the
fictitious KAT codes; selecting a group that hides the current class falls
back to the first visible class card so selector and roster stay consistent.

## F8 [major] Privacy proof could not establish NIK/binary coverage — ACCEPTED, FIXED
Legacy data carries no NIK field (0 NIK keys, 0 16-digit sequences), so the
scan now also flags generic standalone 16-digit sequences (alphanumeric-
flanked excluded; the public `9007199254740991` MAX_SAFE_INTEGER polyfill
constant allowlisted) and scans every shipped file including binaries under
public/ and .next/static (latin1). Extraction checks 16-digit before phone,
and the check fails if name/phone token sets are empty.
Evidence: clean run exit 0 over 206 files (162 names, 128 phones);
planted-dir run (legacy name + synthetic 16-digit in /tmp) detected both
NAME and NIK findings, exit 1. Privacy property amended with this wording.

## F9 [major] Communal prayer classification inconsistent — ACCEPTED, FIXED
One contract everywhere (README + both backends + UI): communal = every
category except `Khusus Gembala`; communal reads redact anonymous name/phone
and never return pastoral notes. Portal still grants doa read to Gembala
only (documented decision; classification contract ready for a future
prayer-team role). Evidence: contract cases on mock and Code.gs — Kesehatan
included communally, Khusus Gembala excluded, anonymous Umum redacted.

## F10 [minor] Project text gives orders — ACCEPTED IN PART
AGENTS.md line 18 already states reviewers are not asked to run its
commands; the `graft build` line now also carries the reviewer note inline
("coding agents refresh… Reviewers: not asked to run this"). No command
removed; scope is now unambiguous at the point of the direction.

## Still unverified
Real Google Apps Script/Sheet execution; Netlify preview (no credentials);
serverless/multi-instance session revocation (documented single-instance
limit); assistive-technology ticker check (round 3 F4, still open).
