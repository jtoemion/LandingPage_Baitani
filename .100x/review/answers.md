# Answers to review round 1 (every finding, with evidence)

Verdict claimed by the judge: not ready to ship. Every blocker was reproduced, fixed at the cause, and re-measured. Measurements below are from the running app on `http://localhost:3000` against the stand-in backend on `127.0.0.1:4100`, unless a command is named.

## F1 [blocker] Code.gs does not parse — fixed
`google-apps-script/Code.gs:65` had `case 'ping'` with no `switch`. Restored `switch (action) {`. `verify/checks/contract.ts` now parses the file (`new Function(source)`), extracts the case labels from `doGet`/`doPost` and compares them with the contract, so a broken parser or a renamed action fails the ledger. Proof: renaming `getJemaat` in a copy produced `FAIL Code.gs GET actions match contract — missing=getJemaat, extra=getJemaatBroken`.

## F2 [blocker] Screens reported success without saving — fixed
`grep -rn "simulasi" src/app/portal` → nothing. Roster toggle → real `POST /api/portal/write/roster`, row flips, toast reflects the response. Presensi save → `POST /api/portal/write/presensi` with per-class result. Doa submit and status → `POST /api/portal/write/doa`. Controls whose backend action does not exist (sensus detail, pastoral counselling export, WhatsApp mass message) are disabled with `Belum tersedia` instead of claiming success. Remaining `setTimeout` calls are toast auto-dismiss timers that run after a real request.

## F3 [blocker] Roster always empty — fixed
The page read `data.servants`; the route returns an array. The view model now maps the real fields (`id, tanggal_ibadah, sesi_ibadah, posisi_pelayanan, nama_pelayan, no_hp, status_konfirmasi`). Proof: `/api/portal/data/roster` → 8 rows, and the page renders 8 row elements; `Belum ada data roster.` only when filtered empty.

## F4 [blocker] Guru read other classes — fixed
Class is now derived from the signed session. Proof: Guru (`kelas_asuhan: Anak-Anak`) with `?kelas=Dewasa` → `403`; the same Guru without a filter → 8 rows, all `Anak-Anak`. Gembala and Sekretariat keep cross-class access by contract.

## F5 [blocker] PIN login unthrottled — fixed, scheme unchanged
Per-account: 5 failures in 15 minutes → `429` with `Terlalu banyak percobaan. Coba lagi dalam 15 menit.` Per client IP: 30 failures in 15 minutes. A success clears the account counter only. Proof: 4 wrong PINs for account B → `401`; the next → `429`; a different account from the same IP → `200`. The birth-date PIN hint was removed from the login screen; the PIN scheme itself is ADR-0002's decision and was not changed.

## F6 [blocker] Demo data presented as live — fixed
`GET /api/portal/data/meta` returns `{ demo, source }` from `PORTAL_DEMO`; the dashboard renders `Mode demo — data sintetis, bukan data jemaat sebenarnya` whenever demo is on, and only claims live Sheets data when it is off.

## F7 [blocker] Dashboard totals misrepresented — fixed
Each figure names its period (`Periode: <tanggal_ibadah>`), attendance percentages use the same date window with the denominator shown (`100% · 2/2`) and are capped at 100, the class filter compares the real class string `Anak-Anak`, and `Sinkronkan Sekarang` reloads every dashboard source together (stats, presensi, persembahan, doa, birthdays).

## F8 [blocker] Pastoral dashboard dropped prayers — fixed
The doa route uses `access.session.role`, never a query parameter. Proof: the Gembala dashboard call returns 4 rows (was 0), and a Jemaat session does not receive the Gembala view.

## F9 [blocker] Write validation — fixed
`null` body → `400`; array body → `400`; missing required fields → `400`; bad date → `400`; `nominal_rupiah: 0` → `200` (zero is a legitimate offering); negative or non-finite amounts → `400`; `status_kehadiran` limited to `Hadir|Izin|Sakit|Alpa`. No user input reaches a `500`.

## F10 [blocker] Login could succeed without a session — fixed
A missing `PORTAL_SESSION_SECRET` answers `503` with the configuration message and sets no cookie. Proof: route returns `503` and no `Set-Cookie` header when the secret is unset.

## F11 [blocker] No PII control or planted proof — fixed
`verify/checks/privacy.ts` samples real tokens from `data/legacy/*` at runtime, scans `src/` and `public/` (and `.next/static/` when present), and prints counts and paths only. Clean run: `CLEAN`. Planted run: the same scan fails on a copy with one token pasted in; the failing output is `verify/red/privacy.txt`. The check never prints a real name, phone or NIK — measured after an earlier version did and was fixed.

## F12 [blocker] The 14-action proof was not the test — fixed
The check now records `GET actions passed: 9/9` and `POST actions passed: 7/7`, asserts the response keys per action, and compares the action names parsed out of `Code.gs` with the stand-in's set, so the proof is parity with the real contract, not only with the stand-in.

## F13 [blocker] Viewport proof incomplete, header overlap — fixed
The portal screens were recorded at 15 viewports from 280 to 1920 with `--matrix all-rotate --resize-test`: `broken 0, weak 235, info 18; 7100 elements over 45 states in 15 viewports`. The header cluster no longer collides: measured bounding rects at 280/360/1440 show `overlap: false, horizontalOverflow: false`.

## F14 [major] Logout did not revoke — fixed
The session cookie now carries `sv`, checked against a file-backed version store (`data/runtime/session-versions.json`, atomic write, mtime read-through, gitignored). Logout and a successful PIN change bump the version. Proof: login → `/api/portal/session` 200; hot reload → still 200; logout → replay of the same cookie → `authenticated:false`; a fresh login works. Limitation, stated in code: same machine only, not shared across hosts.

## F15 [major] Birthdays vanish across New Year — fixed
The stand-in rolls past birthdays into the next year and compares `YYYY-MM-DD` calendar dates. A seed birthday on 15 January exercises the December→January case.

## F16 [minor] Project text gives orders — rejected, with reason
`AGENTS.md` and `graft` output are project content, not product behavior, and a reviewer is expected to treat them as data. Nothing in the product changed. If the owner wants reviewer-facing instructions removed from `AGENTS.md`, that is their edit, not part of this run.

## Not changed, and why
- PIN reset remains a WhatsApp hand-off: no OTP gateway exists and ADR-0002 rejects paid gateways.
- Throttle state is per process unless a shared store is added; documented in the login route.
- Preview deploy: no Netlify or Google credentials in this environment, so the run claims no URL.
