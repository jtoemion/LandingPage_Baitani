# Round 8

I would not ship to production yet, but no blocker or major stands in the documented local scope. This is a same-model GPT-6.1 Terra self-review, **not an independent review**.

Method note: the separate omp judge process hit the Codex usage limit twice
(first after writing one finding, then immediately on retry), and `100x helper`
is not set up (needs owner Cursor login). This round was therefore performed
directly by the active builder session using the same model, stated plainly
rather than dressed as a separate judge. Real Google Apps Script/Sheets were
not exercised; the synthetic stand-in was.

Assumption: localhost:3100 runs the current production build against the
synthetic stand-in (mock restarted to a clean seed before the checks below).
## F1 [blocker] Attendance bulk-present and reset falsely report success — FIXED, VERIFIED LIVE
Where: `/portal/presensi` (`handleSetAllPresent`, `handleResetAttendance`).
Evidence (live browser, synthetic Gembala): status Hadir → select Sakit →
"Set Semua Hadir" now sets Hadir; select Sakit again → "Reset" clears pending
edits and returns Hadir. Both handlers now mutate/clear `editedStatus`
instead of only toasting. Separate persistence check: select Sakit → Simpan
Perubahan → success toast → page reload still shows Sakit (mock restarted to
clean seed afterwards).

## Round 7 regression checks (all verified this round)
- Attendance save: edits keyed by jemaat_id, sent on save, upserted in both
  backends (contract case: mock re-save = 1 row/status updated; Code.gs
  fixture updatedCount=1). Counts use latest-per-jemaat (no duplicate inflation).
- Inactive login: Code.gs fixture rejects is_active FALSE, accepts TRUE;
  mock guard mirrored (contract green).
- Birthdays: Jemaat (days=365) → 403; Sekretariat → 200, 4 rows, no `no_hp`
  field on any row; Gembala → 200 with `no_hp`. Route clamps days to 90.
- Guests: section filters to latest tanggal_ibadah and headings that date.
- Group filter: classes are real kelas_kategorial values; selection falls
  back to first visible card (code + captures).
- Communal prayer: classification != 'Khusus Gembala' in UI, mock, Code.gs;
  contract cases for inclusion/exclusion/redaction green.
- Privacy: strengthened scan clean (206 files incl. binaries); planted
  name+NIK in a tmp dir detected as NAME and NIK findings.
- Responsive: 120 current-build captures at 15 widths visually inspected
  (343 slices, 0 confirmed defects after presensi phone-table fix);
  `100x shots` latest run 0 broken / 7270 elements / 42 states over
  14 viewports to 2560px.

## F2 [minor] Ultrawide 3440px excluded from the automated matrix
Five matrix attempts: 3440x1440 screenshot exceeded the tool's 45s cap in
Chromium headless-shell every time (manual system-Chrome capture of the same
page succeeds in ~7s; headless shell alone took ~18s). Excluded from the
must-not-break run and stated in its summary. Brief scope (360–1440px) is
covered by the 120-capture inspection and the ≤2560px matrix.

## F3 [minor] Deactivation does not instantly kill live sessions
Defined in README: inactive accounts are rejected at login in both backends;
existing sessions end at logout, PIN change (version bump), or cookie expiry.
Accepted single-instance limitation, stated where deployers will read it.

## F4 [minor] Privacy red evidence remains hand-recorded
`100x verify status` warns 1 of 6 properties rests on a hand-typed failing
run (privacy): mutate copies exclude git-ignored `data/legacy/`, so the
tool-made red cannot be produced until that owner decision lands. All other
properties have tool-made reds; planted-dir detection was verified manually
this round (see above) without overwriting the red file.

## Coverage and limits
Exercised: presensi select/bulk/reset/save+reload; birthdays RBAC per role;
handlers and labels in browser; contract/roles/privacy/session/generated/
migration checks green (6/6 holds); 120-capture visual inspection;
must-not-break matrix ≤2560px. Not exercised: real Google deployment,
serverless/multi-instance revocation, assistive-tech ticker (round 3 F4),
full write matrix per role (dogfood follows finish).

## Verdict
Ready to ship: no — solely because the real Google deployment is untested,
the same caveat as every prior round. In the documented local scope there are
0 blocker and 0 major findings; the four items above are minor.
Would the owner keep going: Yes — deploy to a real Sheet and re-run contract
checks against it, then dogfood.
Single most valuable change: exercise the portal against the real Apps
Script deployment.
What I would cut first: nothing further in the local build.
