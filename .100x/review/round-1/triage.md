F1 accept. google-apps-script/Code.gs had case with no switch; restored at line 65, and verify/checks/contract.ts parses the file and compares action names, proven red on a renamed case.
F2 accept. grep for simulasi under src/app/portal returns 0 lines; roster, presensi, doa and pin call src/app/api/portal/write routes and render the real response.
F3 accept. src/app/portal/roster/page.tsx maps the payload array; /api/portal/data/roster returns 8 rows and the page renders 8 rows.
F4 accept. src/app/api/portal/data/presensi/route.ts derives the class from the session; kelas=Dewasa as a Guru returns 403.
F5 accept. src/app/api/portal/login/route.ts adds per-account and per-IP throttles, 429 after 5 failures; the birth-date hint is removed.
F6 accept. src/app/api/portal/data/meta/route.ts exposes demo mode and src/app/portal/page.tsx labels synthetic data.
F7 accept. src/app/portal/page.tsx labels each figure with Periode, shows denominators like 2/2, caps at 100 percent, and sync reloads all 5 sources.
F8 accept. src/app/api/portal/data/doa/route.ts reads the role from the session; the Gembala dashboard call returns 4 rows where it returned 0.
F9 accept. Write routes reject null, arrays, bad dates and negative amounts with 400; nominal_rupiah 0 returns 200.
F10 accept. A missing PORTAL_SESSION_SECRET answers 503 with no Set-Cookie, measured on the login route.
F11 accept. verify/checks/privacy.ts scans shipped paths, prints counts only, and verify/ledger.tsv holds the row with verify/red/privacy.txt.
F12 accept. verify/checks/contract.ts records 9 GET and 7 POST passes and asserts parity with the names parsed from Code.gs.
F13 accept. 15 viewports, 45 states, 0 broken, 7100 elements; header rects show no overlap at 280, 360 and 1440.
F14 accept. src/lib/portal/session-store.ts persists session versions; replay after logout returns authenticated false.
F15 accept. scripts/mock-gas/server.mjs compares calendar dates and rolls past birthdays into the next year; the seed holds a 15 January case.
F16 reject. AGENTS.md and graft output are project content read as data; no product code acts on them.
