# Kontrak — RBAC write integrity (presensi), dipakai ketiga slice

Repo: `C:/Users/jtoem/Repo/LandingPage_Baitani-100x`. Jangan mengubah file milik slice lain.

## Baris Presensi (bentuk baca, `getPresensi`)
```
{ id, tanggal_ibadah, kelas_kategorial, jemaat_id, nama_jemaat, status_kehadiran,
  guru_pencatat, waktu_submit,
  updated_by, updated_by_nama, updated_at, row_version,
  status_verifikasi: 'Draft' | 'Terverifikasi', approved_by, approved_at }
```
Baris lama tanpa kolom baru dibaca dengan default: `row_version=1`, `status_verifikasi='Draft'`,
`updated_by=null`, `updated_at=waktu_submit`.

## POST `submitPresensi` (GAS + stand-in, bentuk identik)
```
{ tanggal_ibadah, kelas_kategorial, guru_pencatat, actor_uid, actor_role,
  records: [{ jemaat_id, nama_jemaat, status_kehadiran, if_updated_at }] }
```
- Kunci upsert: `(tanggal_ibadah, kelas_kategorial, jemaat_id)`. Tidak boleh menambah baris ganda.
- `if_updated_at` kosong/null = harapan "belum ada baris".
- Konflik bila `existing.updated_at !== if_updated_at` → alasan `stale`.
- Konflik bila `existing.status_verifikasi === 'Terverifikasi'` dan `actor_role !== 'Gembala'` → alasan `terverifikasi`.
- Baris berkonflik **tidak ditulis**; sisanya tetap diproses.
- Penulisan: `status_kehadiran`, `guru_pencatat`, `updated_by=actor_uid`, `updated_by_nama=guru_pencatat`,
  `updated_at=ISO now`, `row_version=(existing.row_version||1)+1`,
  `status_verifikasi`: `'Terverifikasi'` bila `actor_role==='Gembala'` dan baris sudah terverifikasi, selain itu `'Draft'`.
- Balasan: `{ success:true, created, updated, conflicts:[{jemaat_id, alasan, updated_by_nama, updated_at}] }`

## POST `approvePresensi` (aksi POST baru)
```
{ tanggal_ibadah, kelas_kategorial, jemaat_ids: [...], actor_uid, actor_role }
```
- `actor_role !== 'Gembala'` → `{ success:false, error:'Hanya Gembala yang boleh menyetujui.' }`
- Set `status_verifikasi='Terverifikasi'`, `approved_by=actor_uid`, `approved_at=ISO`, `row_version+1`.
- Balasan `{ success:true, approved }`.

## Next route `/api/portal/write/presensi`
- `guru_pencatat` dari klien **diabaikan**; diisi `session.nama`. Tambahkan `actor_uid`, `actor_role` dari sesi.
- `if_updated_at` diteruskan per record.
- Balasan upstream berisi konflik → HTTP **409** `{ success:false, message, conflicts:[...] }`; sukses → 200 apa adanya.
- Route baru `/api/portal/write/presensi/approve`, gated `requireWriteAccess('presensiApprove')`.

## roles.ts
Tambah `presensiApprove: ['Gembala']` ke `WRITE_ROLES` dan `WriteName`.

## Konten landing page (`siteContent`)
GET `getSiteContent` (GAS + stand-in, tanpa parameter)
```
balasan data: { "<key>": <value>, ... }
```
- `<key>` adalah path field registry bersama (`src/lib/site-content/registry.ts`, mis. `hero.slides`, `marquee.theme`); `<value>` string, array string, atau array objek berfield string.
- Di Apps Script disimpan di sheet `SiteContent` kolom `[key, value(JSON)]`; key tidak ada = aplikasi memakai seed default. Di stand-in disimpan di objek seed sebagai override.

POST `updateSiteContent` (GAS + stand-in, bentuk identik)
```
{ content: { "<key>": <value>, ... } }
```
- `content` bukan objek → `{ success:false, error:'Field content harus berupa objek.' }`.
- Key yang sudah ada diperbarui di baris yang sama, key baru ditambahkan; tidak pernah duplikat.
- Balasan `{ success:true, updatedCount, message }`.

## Next route `/api/portal/write/site-content`
- Gated `requireWriteAccess('siteContent')` (Sekretariat saja); validasi key/value dengan registry bersama sebelum memanggil GAS (key tak dikenal atau nilai salah bentuk → 400).
- Route baca `/api/portal/data/site-content` gated `requireReadAccess('siteContent')`; route publik tanpa auth `/api/site-content` hanya mengembalikan konten situs gabungan dengan seed, tidak pernah data jemaat.

## roles.ts (konten)
`READ_ROLES.siteContent = ['Sekretariat']`, `WRITE_ROLES.siteContent = ['Sekretariat']`.

## Konten jemaat: Pengumuman, Kegiatan, Renungan
GET `getPengumuman`, `getKegiatan`, `getRenungan`
```
balasan data: [ { id, ...field } ]  // diurutkan tanggal terbaru dulu
```
- Pengumuman: `judul, isi, tanggal, aktif`; Kegiatan: `judul, deskripsi, tanggal, lokasi, gambar`; Renungan: `tanggal, judul, ayat, isi`.
- Di Apps Script disimpan di sheet `Pengumuman` / `Kegiatan` / `Renungan` dengan header persis seperti field di atas (plus `id`).

POST `savePengumuman` / `saveKegiatan` / `saveRenungan`
```
{ id?, ...field }
```
- Tanpa `id` = buat baris baru (`{ success:true, id, inserted:true }`); dengan `id` = perbarui baris itu di tempat (`{ success:true, id, updated:true }`), tidak menambah baris.
- `tanggal` wajib `YYYY-MM-DD`; field wajib per entitas divalidasi di route (400 bila kosong/salah).

POST `deletePengumuman` / `deleteKegiatan` / `deleteRenungan`
```
{ id }
```
- `{ success:true, deleted:1 }`, atau `{ success:false, error:'Data tidak ditemukan.' }`.

## Next route `/api/portal/write/{pengumuman,kegiatan,renungan}`
- POST = simpan (create/update), DELETE `?id=` = hapus; keduanya gated `requireWriteAccess('<nama>')` (Sekretariat saja).
- Route baca `/api/portal/data/<nama>` gated `requireReadAccess('<nama>')` (semua 4 role). Pengumuman nonaktif hanya dikembalikan ke Sekretariat; role lain menerima pengumuman aktif saja.

## roles.ts (konten jemaat)
`READ_ROLES.pengumuman|kegiatan|renungan = ['Gembala','Sekretariat','Guru','Jemaat']`;
`WRITE_ROLES.pengumuman|kegiatan|renungan = ['Sekretariat']`.
