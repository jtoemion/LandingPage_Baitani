# Round 5 triage

F1 accept. Anonymous preference is stored through both forms, the write route, the stand-in and the `anonymous` Sheet column; a legacy sheet is extended or submission fails. Communal backend reads redact name and phone, while the portal prayer read endpoint remains Gembala-only. A synthetic Jemaat submitted an anonymous Umum prayer in the UI: HTTP 200, Gembala read-back `anonymous=true`, communal stand-in read-back `Anonim` and empty phone, Jemaat portal read HTTP 403. See `.100x/review/round5-runtime.json` and `verify/checks/contract.ts`. Previously discarded preferences cannot be recovered; real Google deployment was not tested and prayer text can itself identify a person.

F2 accept. `src/lib/portal/prayer-status.json` is the source for UI, route and stand-in; the generated `Code.gs` contract is checked by `verify/checks/contract.ts`. Legacy `Tertjawab` maps to answered; `Baru` maps to active. Changing an active synthetic prayer in the live UI returned HTTP 200 and read back `Sudah Dijawab` (`.100x/review/round5-runtime.json`).

F3 accept. Jemaat dashboard no longer promises an unavailable birthday page or a communal prayer list; `/portal/kirim-doa` provides submit-only access without fetching other people's prayers. The runtime check submitted via the form and confirmed the read endpoint returns HTTP 403 (`.100x/review/round5-runtime.json`).

F4 accept. Desktop header, mobile menu and footer link to `/portal/login`; README documents the direct local URL. The browser runtime check observed one visible desktop header link, one footer link and one mobile-menu link (`.100x/review/round5-runtime.json`).

F5 accept. Chose the single-process alternative: `README.md` and `src/lib/portal/session-store.ts` explicitly require one long-lived process and a writable persistent store, and state that serverless/multi-instance revocation is not guaranteed. No serverless deployment was tested or claimed.

F6 accept. The status route checks for a non-null, non-array object before field access; an authenticated JSON `null` request returned HTTP 400 (`.100x/review/round5-runtime.json`).
