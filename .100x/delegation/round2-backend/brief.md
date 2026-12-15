# TASK A: backend contract + security fixes (judge round 2)

Repo: `C:\Users\jtoem\Repo\LandingPage_Baitani-100x`. Dev server runs on http://localhost:3000; stand-in backend on http://127.0.0.1:4100/exec (key `local-dev-key`). Do not restart either. Login `081200000001` / `123456`; Guru `081200000003`; Jemaat `081200000004`.

Fix exactly these, then prove each.

## F2 [blocker] Attendance save always rejected
`src/app/api/portal/write/presensi/route.ts:29-35,49-51`: the required-field loop treats `records` as a string while later validation requires an array. Validate `records` only as a non-empty array of objects; keep the other required strings (`tanggal_ibadah`, `kelas_kategorial`, `guru_pencatat`). Proof: valid body → 200; `records: []` → 400; `records: "x"` → 400.

## F3 [blocker] Login leaks family/pastoral data
`src/app/api/portal/login/route.ts:114-124` returns `familyMembers` with full census rows (pastoral notes, birth dates, address, phone) to any role. Return only `{ id, nama, no_whatsapp, role, kelas_asuhan, title }` for the signed-in user; drop `familyMembers` from the login response entirely (family data stays behind the role-scoped read routes). Also make `handleAuthLogin` in `google-apps-script/Code.gs:339-355` stop returning `familyMembers`. Proof: Jemaat login body has no `familyMembers` key and no `catatan_pastoral`.

## F4 [blocker] GAS provisions predictable, privileged accounts
`google-apps-script/Code.gs:295-335,570-601`: it auto-creates an account when a phone matches a census row, derives the PIN from date of birth (fixed fallback when missing) and derives Gembala/Sekretariat from the person's name. Change:
- Remove auto-provisioning: a login for a phone with no `Users` row returns `success:false, error:'Akun belum diaktifkan. Hubungi Sekretariat.'`.
- Remove name-based role derivation (`determineRole`): the role comes from the `Users` row only.
- Remove DOB-derived and fallback PIN creation; PINs are set by the Secretariat (`updatePin` already exists).
- Keep the response shapes otherwise. Add a header comment: accounts are provisioned by the Secretariat with an initial PIN, never automatically.
Proof: in the stand-in add the same rule (login for an unknown phone → `success:false`), and show a `node --check`-style parse of Code.gs plus the two behaviour tests.

## F8 [major] Birthday rollover only in the stand-in
Port the calendar-date rollover from `scripts/mock-gas/server.mjs` into `fetchUpcomingBirthdays` in `google-apps-script/Code.gs:233-255`: compare `YYYY-MM-DD` dates, roll a past birthday into next year, keep `sisa_hari` in calendar days. Proof: evaluating the function with a fixed clock at 28 December 2026 and a 2 January birthday returns 1 row for a 7-day window (run it with a small harness under `/tmp`).

## F13 [blocker] Real Sheet roster shape vs the screen
`Code.gs:523` writes roster rows as `{sesi_ibadah, posisi_pelayanan, nama_pelayan, status_konfirmasi: 'Bersedia'|...}`; the seed and screen use `{id, tanggal_ibadah, waktu_ibadah, peran, nama_lengkap, kelas_kategorial, status_konfirmasi:'Hadir'}`. Make the stand-in (`scripts/mock-gas/server.mjs` + `seed.json`) emit exactly the Code.gs shape, and keep the API route returning it unchanged. The screen is another agent's file — do not edit `src/app/**`.

## F14 [blocker, backend half] Prayer status update
There is no authorized update action: the screen posts `{id, status}` to the create endpoint. Add `updateDoaStatus` to `Code.gs` doPost (`{apiKey, action:'updateDoaStatus', data:{id, status_terjawab}}`, Gembala/Sekretariat only is the route's job) and to the stand-in, and add `POST /api/portal/write/doa-status` in `src/app/api/portal/write/doa-status/route.ts` requiring a session, validating `id` and `status_terjawab ∈ {'Dalam Doa','Sudah Dijawab','Ditunda'}`, role Gembala or Sekretariat. Update `verify/checks/contract.ts`'s expected POST set to 8 actions and `src/lib/portal/roles.ts` `WRITE_ROLES` accordingly (new key `doaStatus`). The screen is another agent's file.

## Rules
- No new dependency. No git commit. Do not restart servers. Never print real congregation data.
- If a change touches `src/app/portal/**`, skip it and note it: another agent owns those files.

## Finish
Paste, per finding: the command and its output. End with `npx tsc --noEmit` and `npx eslint src` exit codes and `100x verify run`.
