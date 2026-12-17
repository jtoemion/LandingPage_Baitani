# Dogfood — portal Baitani terhadap app yang berjalan

Hasil akhir: **40/40 pass** (2026-12-16T03:31:18.868Z), terhadap production build lokal `http://localhost:3100` + stand-in sintetis `127.0.0.1:4100`. Mock di-restart ke seed bersih sebelum run final.

Putaran perbaikan (maks 3):

- Round 1: 21/41 — bug script dogfood (regex nama cookie `portal_session` vs `gbi_portal_session`); bukan bug app.
- Round 2: 39/40 — ekspektasi script salah (Gembala adalah pembaca berhak untuk doa anonim; redaksi berlaku untuk pembaca komunal).
- Round 3: 40/40 — payload dogfood disamakan dengan UI (`anonymous`, bukan `is_anonymous`).

Tidak ditemukan bug app pada dogfood. Bukti browser tambahan dari sesi yang sama (bukan bagian skrip): handler presensi Set Semua Hadir/Reset bekerja pada state terlihat; Simpan Perubahan persist setelah reload; label jujur terverifikasi (Hadir <tanggal>, Ringkasan Semua Permohonan, tanpa "Pdt. Dummy"); traversal keyboard 120/120 state; inspeksi visual 343 slices 0 defect.

| # | Fitur | Hasil | Bukti teramati |
|---|---|---|---|
| 1 | login gembala | PASS | `HTTP 200 cookie=yes httpOnly=true` |
| 2 | login sekretariat | PASS | `HTTP 200 cookie=yes httpOnly=true` |
| 3 | login guru | PASS | `HTTP 200 cookie=yes httpOnly=true` |
| 4 | login jemaat | PASS | `HTTP 200 cookie=yes httpOnly=true` |
| 5 | wrong PIN rejected, no cookie | PASS | `HTTP 401 cookie=none` |
| 6 | session check gembala authenticated | PASS | `HTTP 200 {"success":true,"authenticated":true,"user":{"uid":"USR-00000001","nama":"Pdt. Budi Santoso","role":"Gembala","no_whatsa` |
| 7 | unauthenticated /data/sensus 401 | PASS | `HTTP 401` |
| 8 | unauthenticated /data/presensi 401 | PASS | `HTTP 401` |
| 9 | unauthenticated /data/doa 401 | PASS | `HTTP 401` |
| 10 | unauthenticated /data/roster 401 | PASS | `HTTP 401` |
| 11 | unauthenticated /data/stats 401 | PASS | `HTTP 401` |
| 12 | unauthenticated /data/birthdays 401 | PASS | `HTTP 401` |
| 13 | unauthenticated /data/tamu 401 | PASS | `HTTP 401` |
| 14 | logout then replay old cookie rejected | PASS | `logout HTTP 200, replay HTTP 401` |
| 15 | relogin after logout works | PASS | `login HTTP 200, data HTTP 200` |
| 16 | Jemaat sensus 403 (no leak) | PASS | `HTTP 403` |
| 17 | Jemaat pastoral API absent (404, no route) | PASS | `HTTP 404` |
| 18 | Jemaat doa read 403 | PASS | `HTTP 403` |
| 19 | Jemaat birthdays 403 (directory restricted) | PASS | `HTTP 403` |
| 20 | Sekretariat birthdays 200, no phone leaked, days clamped | PASS | `HTTP 200 rows=4 phonePresent=false` |
| 21 | Gembala birthdays 200 with phone | PASS | `HTTP 200 rows=4 firstKeys=nama_lengkap,kelas_kategorial,tanggal_lahir,ulang_tahun_ke,sisa_hari,no_hp` |
| 22 | Jemaat roster allowed | PASS | `HTTP 200` |
| 23 | Guru sensus 403 | PASS | `HTTP 403` |
| 24 | Guru presensi other-class scoped | PASS | `HTTP 403 {"success":false,"message":"Guru hanya boleh mengakses kelas asuhannya sendiri."}` |
| 25 | presensi write persists | PASS | `write HTTP 200 {"success":true,"data":{"success":true,"insertedCount":1,"updatedCount":0,"message":"Presensi kelas berhasil disimpan"}} | read HTTP 200` |
| 26 | anonymous prayer: hidden from communal reader, visible to Gembala | PASS | `write HTTP 200 id=DOA-6J0REM9E communalNameVisible=false gembalaSees=DogfoodAnonimNama` |
| 27 | doa-status POST null -> 400 validation | PASS | `HTTP 400 {"success":false,"message":"Body JSON tidak valid."}` |
| 28 | doa status Aktif->Sudah Dijawab persists | PASS | `HTTP 200 readback=Sudah Dijawab` |
| 29 | legacy Tertjawab rejected at route | PASS | `HTTP 400 {"success":false,"message":"status_terjawab tidak valid. Harus salah satu: Dalam Doa, Sudah Dijawab, Ditunda."}` |
| 30 | roster rows returned | PASS | `HTTP 200 rows=8` |
| 31 | stats total_jemaat_terdata = seed 14 | PASS | `HTTP 200 {"total_jemaat_terdata":14,"kategorial_breakdown":{"Dewasa":7,"Anak-Anak":4,"Remaja":3},"last_updated":"2026-12-16T03:31:18.758Z"}` |
| 32 | sensus gembala rows, no catatan_pastoral leak to non-gembala check | PASS | `HTTP 200 rows=14` |
| 33 | sensus jemaat has no familyMembers/catatan leak | PASS | `HTTP 403` |
| 34 | pastoral-adjacent doa read gembala | PASS | `HTTP 200 rows=5` |
| 35 | GAS ping keyless success | PASS | `HTTP 200` |
| 36 | GAS action without key 401 | PASS | `HTTP 401` |
| 37 | GAS getSummaryStats with key | PASS | `HTTP 200 total=14` |
| 38 | public home links to portal login | PASS | `HTTP 200 link=true` |
| 39 | member prayer page loads for Jemaat | PASS | `HTTP 200` |
| 40 | member prayer page redirects unauthenticated | PASS | `HTTP 200 loc=` |

## Per layer

- **DAL (route handlers):** semua `/api/portal/data/*` 401 tanpa sesi; guard peran jalan (403 yang benar per role di tabel).
- **Hooks/UI:** login browser (cookie HttpOnly SameSite=Lax), presensi select/bulk/reset/save+reload, label dan navigasi peran terverifikasi di browser pada sesi yang sama.
- **Services (stand-in/Code.gs):** ping tanpa key, action tanpa key 401, getSummaryStats total=14; paritas lengkap 14 action ada di `verify/checks/contract.ts` (verify 6/6 holds).

Batas: deployment Google nyata tidak diuji (di luar scope run); sesi live setelah penonaktifan akun berakhir pada logout/perubahan PIN/kedaluwarsa (README).
