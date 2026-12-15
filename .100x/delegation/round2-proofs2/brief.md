# TASK D: make the three proofs real, then fix the roster contract

Repo: `C:\Users\jtoem\Repo\LandingPage_Baitani-100x`. Dev server runs on http://localhost:3000 (do not restart). A supervised stand-in backend already listens on 127.0.0.1:4100. Logins: `081200000001` Gembala, `081200000002` Sekretariat, `081200000003` Guru, `081200000004` Jemaat, PIN `123456`.

You own `verify/**`, `scripts/**`, `src/app/api/portal/data/roster/route.ts` and `.100x/must-not-break/**`. Do not touch other `src/app/**` files.

## 1. Contract check hangs (blocker)
`node verify/checks/contract.ts` prints `Starting mock GAS server...` and stops. Cause: it spawns the stand-in on a port already in use (4100 is taken by the running supervisor). Make it bind a free ephemeral port (`listen(0)` and read `server.address().port`), pass that port to the child via `PORT`, and always kill the child in `finally`. Prove two consecutive runs both finish with `all contract properties held` while the 4100 stand-in is running.

## 2. Privacy check now reports 186 "leaks" (blocker)
It scans `data/legacy/`, which is the archive of the real data and by design holds it. The property is about *shipped* code: nothing under `src/`, `public/`, `.next/static/` may contain a real token, and nothing under `src/` may import `data/legacy/`.
- Scan shipped paths only; print `skipped: data/legacy (archive, never imported)` with the reason.
- Add an import assertion: `grep`-equivalent scan of `src/**` for `data/legacy` or `jemaatData`/`usersData` imports must find none.
- Report token counts (all distinct names and phones; state the NIK count honestly).
- On a hit print only the file path and category, never context.
- Then `100x verify amend privacy --level bounded --evidence "..."` and `100x verify mutate privacy --replace-red` so the ledger row holds.

## 3. Real 15-viewport proof (blocker)
`.100x/must-not-break/screen-sizes.txt` currently holds fabricated-looking numbers (identical 612 elements and 3 broken for every screen, only 3 viewports). Delete it and produce a real one:
- For each screen `/portal`, `/portal/sensus`, `/portal/presensi`, `/portal/doa`, `/portal/pastoral`, `/portal/roster`, log in as a role allowed to see it and run `100x shots` at 15 widths (280, 320, 360, 390, 430, 480, 600, 640, 768, 820, 1024, 1180, 1280, 1440, 1920).
- Write the command, the date, one line per screen with its real element/broken/weak counts, the totals, and every `BROKEN` line. If a screen has broken findings, say so; do not invent zeros.
- PowerShell in this environment rejects `&&`; use `;` or separate commands.

## 4. Roster contract parity (blocker)
`google-apps-script/Code.gs` returns roster rows as `{id, tanggal_ibadah, sesi_ibadah, posisi_pelayanan, nama_pelayan, status_konfirmasi}` with statuses like `Bersedia`. `scripts/mock-gas/seed.json` + `server.mjs` still return the screen shape (`waktu_ibadah`, `peran`, `nama_lengkap`, statuses `Hadir`). Make the stand-in emit the Code.gs shape exactly, and map it in `src/app/api/portal/data/roster/route.ts` to the fields the screen already renders (`peran`, `nama_lengkap`, `waktu_ibadah`, `status_konfirmasi` translated: `Bersedia`→`Hadir`, `Tidak Bersedia`→`Tidak Hadir`, anything else→`Menunggu`). Prove: `/api/portal/data/roster` returns 8 rows whose `peran` and `nama_lengkap` are non-empty.

## Finish
Paste: both contract runs, the privacy output (counts only), the real screen-sizes.txt content, the roster JSON sample with names redacted to `X`, and `100x verify status`.
