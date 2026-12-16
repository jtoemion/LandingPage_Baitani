This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.
## Menjalankan portal secara lokal

Untuk pengembangan lokal tanpa dependensi Google Cloud:

```bash
npm install
```

Buat file `.env.local` di root project:

```text
PORTAL_API_URL=http://127.0.0.1:4100/exec
PORTAL_API_KEY=local-dev-key
PORTAL_SESSION_SECRET=<32 byte random base64 atau hex>
PORTAL_DEMO=1
```

Jalankan mock server GAS di terminal pertama:

```bash
npm run mock:gas
```

Jalankan Next.js dev server di terminal kedua:

```bash
npm run dev
```

Akses Portal Jemaat langsung di `http://localhost:3000/portal/login`. Gunakan kredensial demo berikut:

| Role | No. WhatsApp | PIN Demo |
|------|--------------|----------|
| Gembala | 081200000001 | 123456 |
| Sekretariat | 081200000002 | 123456 |
| Guru | 081200000003 | 123456 |
| Jemaat | 081200000004 | 123456 |

Data di balik akun demo itu sintetis (12 jemaat, 3 kelas). Jangan pernah mengisi
`scripts/mock-gas/seed.json` dengan data jemaat nyata.

### Konten landing page

Akun **Sekretariat** membuka `/portal/konten` untuk mengubah teks, tautan, dan gambar landing page (hero, marquee, navbar, footer, events, highlights, lokasi/jadwal, persembahan, gembala, identitas, KOI, koneksi, kampus, acara). Gambar bisa berupa URL/path atau unggahan file (disimpan sebagai data URL, maksimal ~512 KB) dengan pratinjau.

Konten tersimpan sebagai override per key di sheet `SiteContent` (`key`, `value` JSON) melalui action `getSiteContent`/`updateSiteContent`; key yang belum pernah diubah memakai nilai awal yang sama dengan tampilan landing saat fitur ini ditambahkan (`src/lib/site-content/registry.ts`). Halaman publik membacanya lewat `/api/site-content` tanpa autentikasi (fallback ke nilai awal bila backend kosong/mati) dan tidak pernah menerima data jemaat.

### Yang belum dideploy

- Google Spreadsheet (backend database)
- Google Apps Script deployment (`/exec` URL)
- Variabel lingkungan Netlify (`PORTAL_API_URL`, `PORTAL_API_KEY`, `PORTAL_SESSION_SECRET`)
- Gateway OTP (belum ada integrasi SMS/WhatsApp nyata)

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Batas deployment dan sesi

Revokasi sesi saat logout hanya didukung pada **satu proses server yang terus berjalan** dengan filesystem persisten dan dapat ditulis untuk penyimpanan versi sesi (`data/runtime` secara default). Jangan menjalankan beberapa proses atau instance terhadap store ini: cache dan penulisan file tidak dikoordinasikan. Filesystem sementara atau read-only juga tidak memenuhi syarat.

Deployment serverless, termasuk Vercel atau Netlify Functions, dan deployment multi-instance belum didukung untuk jaminan revokasi. Pada lingkungan tersebut salinan cookie dapat tetap berlaku setelah logout atau penulisan sesi dapat gagal. Sebelum menggunakannya, implementasikan dan verifikasi store revokasi bersama yang durable dan atomik. Tidak ada deployment produksi yang dilakukan dalam run ini.

- **Akun nonaktif:** kedua backend (stand-in dan Apps Script) menolak login untuk akun dengan `is_active` nonaktif. Sesi yang sudah berjalan tidak langsung mati saat akun dinonaktifkan; sesi berakhir pada logout, perubahan PIN (versi sesi naik), atau kedaluwarsa cookie. Nonaktifkan juga dengan mencabut sesi lewat mekanisme versi bila penonaktifan harus seketika.
- **Klasifikasi doa:** doa komunal adalah semua kategori kecuali `Khusus Gembala`; hanya `Khusus Gembala` yang privat untuk Gembala. Pembacaan komunal di backend menyembunyikan nama/no. HP pemohon anonim dan tidak pernah mengembalikan catatan pastoral. Portal saat ini hanya memberi akses baca doa kepada Gembala (peran pengirim doa hanya menulis), jadi kontrak komunal backend siap dipakai bila peran tim doa ditambahkan.
- **Ulang tahun:** daftar ulang tahun hanya untuk Gembala dan Sekretariat, maksimal 90 hari ke depan; nomor HP hanya dikembalikan untuk Gembala.
