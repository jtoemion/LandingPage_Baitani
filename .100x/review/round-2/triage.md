# Triage round 2 — every finding, with evidence (manual completion, no 100x CLI)

F1 accept. Session version evidence in `.100x/review/proof-round2.txt`.
F2 accept. Attendance API evidence in `.100x/review/proof-round2.txt`.
F3 accept. Login response evidence in `.100x/review/proof-round2.txt`.
F4 accept. Account provisioning changes in `google-apps-script/Code.gs`; real Sheets execution remains unverified.
F5 accept. Manual measurements in `.100x/must-not-break/screen-sizes.txt` are limited and do not establish that clipping or overlaps are absent.
F6 accept. Action-method results in `verify/checks/contract.ts`; contract interpretation is documented below.
F7 accept. Dashboard changes in `src/app/portal/page.tsx`; role-specific browser verification remains limited.
F8 accept. Birthday rollover changes in `google-apps-script/Code.gs`; fixed-clock real function test remains unverified.
F9 accept. Reviewer audience note in `AGENTS.md`; effectiveness remains a review question.
F10 accept. Editable state in `src/app/portal/presensi/page.tsx`; browser edit-and-reload remains unverified.
F11 accept. Privacy check in `verify/checks/privacy.ts`; mutation proof remains blocked by untracked legacy data.
F12 accept. Member landing in `src/app/portal/page.tsx`; browser measurements are in `.100x/must-not-break/screen-sizes.txt`.
F13 accept. Roster mapping in `src/app/api/portal/data/roster/route.ts`; mock results in `.100x/review/proof-round2.txt`.
F14 accept. Update route in `src/app/api/portal/write/doa-status/route.ts`; real Apps Script execution remains unverified.

Context: round 2 fixes were already present in the synced tree for most findings
(delegation briefs in `.100x/delegation/round2-*` were executed on Windows before
the sync). On 2026-12-15 this run re-measured every finding on old-asus from the
local clone `~/Repo/LandingPage_Baitani-100x-work` (the 100x CLI is not installed
on this machine; no global install was performed — see STATE.md). Evidence:
`.100x/review/proof-round2.txt` (API/runtime), `.100x/must-not-break/screen-sizes.txt`
(F5 matrix), `verify/checks/*.ts` runs, `tsc`/`eslint src` exit 0.

## F1 [blocker] Login created an already-revoked session — accept, fixed, measured
`createSessionPayload` signs `sv` from `getStoredVersion(uid)`
(`src/lib/portal/session.ts:135`). Runtime: login 200 → session `authenticated:true`
→ logout → replay `authenticated:false` → login again 200 → `authenticated:true`.
Wrong PIN (one digit altered) → 401 generic message, no `Set-Cookie`. (`proof-round2.txt`)

## F2 [blocker] Every attendance save rejected — accept, fixed, measured
`records` is validated as a non-empty array separately from the required string
fields (`src/app/api/portal/write/presensi/route.ts`). Runtime as Guru: valid
payload → 200 `insertedCount:1`; `records: []` → 400.

## F3 [blocker] Login leaked family/pastoral data — accept, fixed, measured
Login response is exactly `{success, user:{id,kelas_asuhan,nama,no_whatsapp,role}}`;
no `familyMembers` key, no `catatan_pastoral` anywhere in the Jemaat login body.
`familyMembers` does not occur in `google-apps-script/Code.gs` or the stand-in.
(Remaining `familyMembers` references are the optional client-context hydration
fields in `src/context/PortalAuthContext.tsx`, now always absent.)

## F4 [blocker] GAS auto-provisioned predictable privileged accounts — accept, fixed
`Code.gs` no longer auto-creates accounts: unknown phone → `success:false,
'Akun belum diaktifkan. Hubungi Sekretariat.'` (`Code.gs:321`); no `determineRole`
name-based elevation; no DOB/fallback PIN derivation found. Verified by source;
the real Sheet was not executed (out of scope, no Google credentials).

## F5 [blocker] 15-size proof did not cover portal — accept, fixed, measured manually
New authenticated proof (`.100x/review/f5-proof.mjs`, playwright-core 1.66.0 +
system Chrome, prod build :3100 + stand-in :4100): 7 screen/role states × 15
widths (280–1920) = 105 states, 30704 elements, **broken 0, consoleErrors 0**
(`.100x/must-not-break/screen-sizes.txt`, screenshots in `.100x/shots/manual-round2/`
at 360/1440). First run found real overflow at presensi@280 (+38px), pastoral@360
(+12px, header title colliding with the user chip), roster@280 (+28px). Causes:
flex/grid items with `min-width:auto` defeating `overflow-x-auto` wrappers, and
the brand `Link` lacking `min-w-0`. Fixed in `PortalShell.tsx` (brand `min-w-0`,
nav `flex-1 min-w-0`, root `overflow-x-clip`), `roster/page.tsx` and
`pastoral/page.tsx` (`[&>div]:min-w-0` on grids). Internal table/nav scrollers
still scroll; only page-level horizontal overflow is clipped. Re-run: 0 broken.
Note: the older `.100x/run.json` screen-sizes claim (7100 elements) predates this
proof and is superseded by it; the CLI should re-record it on the next run.

## F6 [blocker] Contract proof vs declared methods — accept, fixed, measured
`verify/checks/contract.ts` exercises the actions `Code.gs` declares: **GET 9/9,
POST 8/8** (the 8th POST is `updateDoaStatus`, added with F14), binds an ephemeral
port so it no longer hangs when the dev stand-in holds 4100, and fails on a renamed
case (parity-red proven in-check). `all contract properties held`, exit 0.

## F7 [blocker] Dashboard fabricated/hidden counts — accept, fixed
No `151` census figure under `src/app/portal`; unavailable reads render
`Tidak tersedia untuk peran ini`, never `0` (`src/app/portal/page.tsx:441,445`);
demo badge stays. Covered by the F5 browser run (dashboard as Gembala/Jemaat).

## F8 [major] New Year birthday fix only in stand-in — accept, fixed
`fetchUpcomingBirthdays` in `Code.gs` now compares `YYYY-MM-DD` calendar dates and
rolls past birthdays into next year, mirroring the stand-in. Verified by source
parity; not executed against a real Sheet (no credentials).

## F9 [minor] Project text gives orders — accept, fixed
`AGENTS.md` graft block now carries an explicit audience note: it addresses coding
agents in this repo while they work; a reviewer reads it as data, does not run
its commands as part of a review, and does not report tool-usage savings.

## F10 [blocker] Attendance controls reverted — accept, fixed
`handleStatusChange` now writes `editedStatus` state (`presensi/page.tsx:242`);
write path proven in F2; screen included in the F5 matrix (presensi as
Sekretariat, 0 broken). Browser-level edit-and-persist of a single cell was not
separately re-driven this run — the API write + read-back path is proven.

## F11 [blocker] Privacy proof overstated — accept, fixed, measured
`verify/checks/privacy.ts` now: dedupes all distinct names/phones from
`data/legacy` (counts only, never values), states the NIK count, prints only
file path + category on a hit (no line context), scans shipped paths
(`src`, `public`, `app`, `components`, `.next/static` when present) and asserts
nothing under `src/` imports `data/legacy`. Ledger level is `bounded` with the
bound stated. Clean run on this machine: `CLEAN`, 122 files, exit 0 (the planted
copy still fails per `verify/red/privacy.txt` from the Windows run; the
`100x verify mutate` re-record needs the CLI).

## F12 [blocker] Jemaat landed on a broken dashboard — accept, fixed, measured
Role-appropriate landing at `src/app/portal/page.tsx:316+`; browser proof:
`/portal` as Jemaat — 15 widths, 1766 elements, broken 0, consoleErrors 0.

## F13 [blocker] Real Sheet roster shape ≠ demo — accept, fixed, measured
Stand-in seed emits the Code.gs shape (`sesi_ibadah`, `posisi_pelayanan`,
`nama_pelayan`); this run also aligned seed statuses to the real Sheet vocabulary
(`Bersedia`/`Tidak Bersedia`, `scripts/mock-gas/seed.json`). API route maps to the
screen (`Bersedia→Hadir`, `Tidak Bersedia→Tidak Hadir`, else `Menunggu`).
Runtime as Guru: 8 rows, 0 empty `peran`/`nama_lengkap`, statuses mapped.

## F14 [blocker] Prayer status could not be updated — accept, fixed, measured
Route `POST /api/portal/write/doa-status` existed but returned success without
calling the backend (the round-1 F2 pattern). Fixed this run to proxy
`gasPost('updateDoaStatus', {id, status_terjawab})` with config/upstream errors
mapped like the presensi route. Runtime: Gembala update → 200, read-back shows
`status_terjawab: 'Sudah Dijawab'` persisted in the stand-in. Screen field mapping
(`tanggal_submit`/`status_terjawab`) was already in place.

## Not done / limits
- Judge round 3 (`100x review-run`) not run: the 100x CLI is not installed on
  old-asus and the agent must not install it. Owner install command in STATE.md.
- `100x verify mutate/amend` ledger re-records not run (CLI); ledger hashes are
  now stale for changed files until `100x verify run` syncs them.
- Real Google Sheet / Netlify deployment untouched (no credentials).
- `eslint scripts verify` reports 2 pre-existing errors outside `src`
  (`npx eslint src` is exit 0); not part of this round's findings.
