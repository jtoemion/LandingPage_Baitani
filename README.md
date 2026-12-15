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

Akses portal di `http://localhost:3000`. Gunakan kredensial demo berikut:

| Role | No. WhatsApp | PIN Demo |
|------|--------------|----------|
| Gembala | 081200000001 | 123456 |
| Sekretariat | 081200000002 | 123456 |
| Guru | 081200000003 | 123456 |
| Jemaat | 081200000004 | 123456 |

Data di balik akun demo itu sintetis (12 jemaat, 3 kelas). Jangan pernah mengisi
`scripts/mock-gas/seed.json` dengan data jemaat nyata.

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

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
