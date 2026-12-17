I would not recommend this portal yet: its prayer controls fail, its anonymity promise is not implemented, and members cannot reach features offered on their dashboard. A simple church-managed spreadsheet plus a private communication channel is a safer alternative until these workflows are trustworthy.

## F1 [blocker] Prayer anonymity is silently discarded
Where: `/portal/doa` anonymous checkbox; `src/app/portal/doa/page.tsx:113-125`; `scripts/mock-gas/server.mjs:245-257`; `google-apps-script/Code.gs:529-530`.
Evidence: On the synthetic Gembala account, I checked “Ajukan secara anonim (nama disembunyikan dari pendoa umum)” and submitted a synthetic request. The request succeeded, but the subsequent prayer API returned its full submitted name and no anonymity field. The mock discards `anonymous`, and the Sheet schema has no anonymity column. The only current reader is Gembala, so exposure to ordinary prayer participants is unverified, but the promised preference is irretrievably lost.
Fix: Persist the anonymity preference and enforce it whenever prayer requests are shown to communal readers, or remove the promise until supported.

## F2 [blocker] Prayer status updates always fail
Where: `/portal/doa`; `src/app/portal/doa/page.tsx:54-57,79-91`; `src/app/api/portal/write/doa-status/route.ts:5,27-32`.
Evidence: Signed in as synthetic Gembala at localhost:3100, I changed the first prayer from Aktif to Terkabul. The page reported `Gagal: status_terjawab tidak valid. Harus salah satu: Dalam Doa, Sudah Dijawab, Ditunda.` The UI sends `Baru`, `Diajabat`, or `Konseling`, none accepted by the route. It also displays the existing `Tertjawab` record as active.
Fix: Use one shared status contract across UI, route and backends, including existing Sheet values.

## F3 [blocker] Member dashboard offers two destinations that redirect straight back
Where: `/portal`, synthetic Jemaat account, 1365px.
Evidence: The dashboard offers “Ulang Tahun” and “Pokok Doa — Ajukan dan lihat pokok doa”. Clicking either returned to the same dashboard. The birthday API returned 200 but the prayer read API returned 403 for the same account. A member cannot use the promised prayer submission or birthday screen.
Fix: Provide role-appropriate birthday and prayer screens, with privacy-filtered data and working submission, or accurately remove the unavailable promises.

## F4 [major] Reopened: The portal is invisible from the public site's entry points
Where: `/` desktop header/footer and 360px mobile navigation; README.md:51.
Evidence: At localhost:3100 the public page contains zero links with `/portal` in the href. I opened the 360px menu: its nine links omit the member portal. The README directs users to the root URL. The rejection says hiding navigation was deliberate during development, but this does not solve discoverability when shipping to members.
Fix: Provide a visible portal entry and document its direct login URL.

## F5 [major] Logout revocation depends on a local writable server filesystem
Where: `src/lib/portal/session-store.ts:4-8,23-36,47-67`.
Evidence: Session versions live in a local JSON file with a process-local cache and no cross-instance coordination. On serverless/multiple instances a copied cookie can remain valid on another instance after logout; a read-only deployment can fail writes. Deployment behavior is unverified.
Fix: Use durable shared revocation compatible with deployment, or explicitly constrain deployment and session guarantees.

## F6 [minor] Malformed prayer-status requests produce a server error
Where: `src/app/api/portal/write/doa-status/route.ts:20-24`.
Evidence: As synthetic Gembala, POSTing JSON `null` to `/api/portal/write/doa-status` returned HTTP 500 with an empty body instead of a validation response.
Fix: Validate the body is a non-null object before reading its fields.

## Earlier findings check
Round 1 F1 - unverified, real Apps Script was not deployed.
Round 1 F2 - not fixed, prayer status save fails (F2); other write controls not individually tested.
Round 1 F3 - fixed, authenticated roster rendered eight rows.
Round 1 F4 - unverified, teacher class isolation not exercised.
Round 1 F5 - unverified, throttle not exercised.
Round 1 F6 - fixed, Gembala dashboard visibly labels synthetic demo data.
Round 1 F7 - unverified, dashboard calculation not independently reconciled.
Round 1 F8 - fixed, Gembala prayer API returned records without a role query.
Round 1 F9 - not fixed for the later prayer-status route, which returns 500 on null (F6); other routes not individually tested.
Round 1 F10 - unverified, separate missing-secret server not started.
Round 1 F11 - unverified, privacy mutation proof not rerun.
Round 1 F12 - unverified, action contract proof not rerun.
Round 1 F13 - unverified as complete proof, static inspection acknowledges limited states.
Round 1 F14 - not fixed for multi-instance deployments (F5); same-instance replay unverified.
Round 1 F15 - unverified, fixed-clock boundary not run.
Round 2 F1 - fixed for the synthetic Gembala, who logged in and reached the dashboard after a prior session.
Round 2 F2 - unverified, attendance save not exercised.
Round 2 F10 - unverified, attendance selector not exercised.
Round 2 F3 - unverified, login response body not inspected.
Round 2 F4 - unverified, actual Sheet account provisioning not exercised.
Round 2 F5 - unverified as complete proof, static inspection acknowledges limited states.
Round 2 F6 - unverified, contract test not rerun.
Round 2 F7 - unverified, dashboard values not independently reconciled.
Round 2 F11 - unverified, privacy mutation proof not rerun.
Round 2 F12 - fixed, synthetic Jemaat reached a role-specific dashboard without a loading error; its links have separate failures (F3).
Round 2 F13 - unverified, real Sheet roster not available.
Round 2 F14 - not fixed, changing prayer status fails and answered status is misclassified (F2).
Round 2 F8 - unverified, real Sheet birthday boundary not exercised.
Round 2 F9 - unverified, the cited historical output was not examined.
Round 3 F2 - fixed, live login no longer shows a birth-date PIN hint.
Round 3 F3 - fixed, live login has no remember-device checkbox.
Round 3 F4 - unverified, assistive-technology tree not inspected.
Round 3 F5 - fixed, login says to contact the secretariat for PIN help via WhatsApp.
Round 4 F1 - unverified as a complete interaction proof; builder's inspection is static and acknowledges limited states.
Round 4 F3 - fixed on login, one skip link observed; portal shell target not independently checked.

## What is good
- Demo dashboard clearly identifies its synthetic data.
- The browser receives an HttpOnly, SameSite=Lax session cookie.
- Unconfigured startup reports the backend is not configured.
- Logged-out census and prayer routes returned 401; member-sensitive routes returned 403.

## Scope and assumptions
Assumption: localhost:3100 was the pre-existing configured synthetic demo; the single server I started from the prescribed command used port 3000 and had no backend configured. I did not start a mock server. Existing contact sheet and smallest-phone, landscape-phone and widest-desktop screenshots were viewed, as were 360px dashboard and attendance captures. Live browser and API checks used only synthetic data. Google deployment, clean-clone installation, real Sheet execution, full privacy scan, and all screen states remain unverified. No payment or signup flow applies; audio was not evaluated or played. No deployment or installation was attempted.

## Verdict
Ready to ship: no
Would the owner keep going: No; privacy promises and core member workflows need repair first.
Single most valuable change: Make prayer privacy and status handling truthful end to end.
What I would cut first: Unsupported pastoral quick actions.
