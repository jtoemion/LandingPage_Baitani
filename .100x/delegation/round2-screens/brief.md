# TASK B: screen fixes (judge round 2)

Repo: `C:\Users\jtoem\Repo\LandingPage_Baitani-100x`. Dev server on http://localhost:3000 (hot reload). Stand-in backend http://127.0.0.1:4100/exec. Logins: `081200000001` Gembala, `081200000002` Sekretariat, `081200000003` Guru, `081200000004` Jemaat — PIN `123456` for all.

Another agent is changing `src/app/api/**`, `google-apps-script/**` and `scripts/**` at the same time. Do not edit those. Call routes by the contract; if a route answers 404 because a sibling has not added it yet, note it and move on.

## F10 [blocker] Attendance controls do nothing
`src/app/portal/presensi/page.tsx:111-136,208-211,598-599`:
- `handleStatusChange` only logs; the select reverts. Keep editable state per `(jemaat_id, tanggal_ibadah)` and re-render from it.
- The initial selected class is hardcoded `KAT-02` even when the data only holds `Anak-Anak`; initialise from the first class present in the payload.
- The header shows `7/2` and `350% hadir` by counting rows across dates. Compute the percentage from one service date (`tanggal_ibadah`) with the denominator shown, never above 100.
Proof: in the browser, change a pupil to `Sakit` → the select stays on Sakit; save → real `POST /api/portal/write/presensi` → 200; reload → the stored value comes back from the API (stand-in holds it in memory).

## F7 [blocker] Dashboard invents and hides numbers
- Remove every hardcoded census figure (`Sensus Triwulan Aktif (151 Jiwa)` and any `151` in the portal chrome). Every number comes from a payload.
- A read the role may not perform shows `Tidak tersedia untuk peran ini`, never `0`.
- `Mode demo` badge stays for synthetic data and the attendance screen must stop claiming it syncs automatically to Google Sheets while demo is on.
Proof: grep for `151` under `src/app/portal` → nothing; dashboard text for a Sekretariat session shows real totals; the prayer card shows the unavailable label, not 0.

## F12 [blocker] Jemaat lands on a broken dashboard
A Jemaat session gets 403 from stats/presensi and the dashboard says `Gagal memuat data dasbor`. Give each role a landing state built only from data it may read (Jemaat: roster + birthdays + own prayer submission), and treat a 403 as "not available for this role" rather than a page-level failure.
Proof: Jemaat login → `/portal` renders content with no error banner and no 403 console error.

## F14 [blocker, screen half] Prayer status
`src/app/portal/doa/page.tsx:5-13,54-67,79-97` sends `{id,status}` to the create endpoint and reads `tanggal`/`status` while the backend uses `tanggal_submit`/`status_terjawab`. Map the real fields, and post status changes to `POST /api/portal/write/doa-status` with `{id, status_terjawab}` (sibling agent is adding it). If that route is missing, disable the control with `Belum tersedia`, do not fake it.
Proof: an existing answered prayer shows as answered; changing status sends the request and the row updates from the response.

## Rules
- No new dependency, no git commit, no server restarts, no fake success.
- Only touch `src/app/portal/**` and `src/components/**`.

## Finish
Paste per finding: command/screenshot evidence, then `npx tsc --noEmit` and `npx eslint src` exit codes and `100x shots http://localhost:3000/portal/login --label round2 --matrix standard --steps .100x/steps-login.json` totals.
