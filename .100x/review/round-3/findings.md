# UI and UX review — round 3

I would not recommend this portal yet: members cannot discover it from the public site, and the login makes misleading promises about PINs and remembered devices.

## F1 [major] The portal is invisible from the public site's entry points
Where: Public homepage `/`, phone menu and desktop header/footer.
Evidence: At 360px I opened the navigation menu; its nine links contain no member portal. At 1440px the header and footer also offer no portal entry. The live page has zero links whose href contains `/portal`. Screenshot: `.100x/review/public-desktop.png`.
Fix: Give returning members a clear, persistent “Portal Jemaat” link in the public navigation and mobile menu, without redesigning the public site.

## F2 [major] Login still tells members their PIN is a birth date
Where: `/portal/login`, 360px and desktop; `src/app/portal/login/page.tsx:176-182`.
Evidence: The live form labels the six-digit PIN `DDMMYY`; see `.100x/review/matrix-360x640.png` and `.100x/review/matrix-1920x1080.png`. That is a birth-date format, contradicting the accepted fix that removed the predictable-PIN hint and making a member with a provisioned PIN likely to try the wrong credential.
Fix: Remove `DDMMYY` and explain how an approved member obtains their PIN, without suggesting a predictable default.

## F3 [major] “Remember this device” is a nonfunctional security choice
Where: `/portal/login`; `src/app/portal/login/page.tsx:17,28-43,216-225`.
Evidence: The live form exposes a checked “Ingat Perangkat Ini” checkbox. Its state changes when toggled, but the submit handler calls `login(cleanWa, cleanPin)` without using that state. A member on a shared device cannot rely on unchecking it to change session persistence. Successful-login cookie comparison is unverified because the supplied server has no configured backend.
Fix: Either implement and explain the two persistence choices end to end, including the cookie lifetime, or remove the checkbox.

## F4 [major] The public ticker repeats the same announcement to assistive technology
Where: Public homepage `/`, after the hero.
Evidence: In the live page's extracted text the `HUT KE-63` announcement is repeated twelve times before the next section. DOM inspection found the repeated ticker spans have no `aria-hidden` ancestor. This turns a decorative loop into a long, repetitive screen-reader interruption.
Fix: Expose the announcement once to assistive technology and hide only the visual duplicates.

## F5 [minor] PIN recovery promises self-service but opens WhatsApp
Where: `/portal/login`, “Ganti PIN Mandiri”.
Evidence: Clicking it does not open an in-page PIN-change flow; `src/app/portal/login/page.tsx:58-64` opens a prewritten WhatsApp message to the secretariat. That hand-off is the intended recovery mechanism, but “Mandiri” suggests the member can complete it independently.
Fix: Label the action “Hubungi sekretariat untuk bantuan PIN” and make the external WhatsApp hand-off clear.

## Earlier findings check
The live server was started with the exact supplied command and reported `Portal backend belum dikonfigurasi.` on synthetic sign-in. The brief permits only that dev-server command; I did not start a separate backend, configure secrets, or mutate shared session data. Therefore an authenticated retest is not possible here. “Unverified” below is deliberate: previous evidence and old screenshots are not a substitute for exercising the fix.

- Round 1 F1 - fixed, `node --check < google-apps-script/Code.gs` exited 0.
- Round 1 F2 - unverified, authenticated write and read-back unavailable.
- Round 1 F3 - unverified, authenticated roster unavailable.
- Round 1 F4 - unverified, Guru session unavailable; all eight unauthenticated data routes returned 401.
- Round 1 F5 - not fixed, the live login still displays the birth-date-format PIN hint; throttle and backend provisioning unverified.
- Round 1 F6 - unverified, demo session unavailable; unconfigured login clearly reports the missing backend.
- Round 1 F7 - unverified, authenticated dashboard and sync unavailable.
- Round 1 F8 - unverified, authenticated pastoral data unavailable.
- Round 1 F9 - unverified, authenticated write validation unavailable.
- Round 1 F10 - unverified, backend absent, so successful-login/missing-secret behavior cannot be isolated.
- Round 1 F11 - unverified, planted privacy control not rerun under the review's write restrictions.
- Round 1 F12 - unverified, action-by-action backend proof not rerun.
- Round 1 F13 - unverified, the 15-size live matrix covers login only, not the authenticated portal header.
- Round 1 F14 - unverified, copied-cookie replay requires an authenticated session.
- Round 1 F15 - unverified, birthday boundary was not executed against the stand-in.
- Round 1 F16 - fixed for the project context provided to this reviewer: its graft block explicitly excludes independent reviewers from its commands and savings reporting. The earlier rejection was weak; this audience clarification addresses it.
- Round 2 F1 - unverified, login → logout → login requires the backend.
- Round 2 F2 - unverified, authenticated attendance save unavailable.
- Round 2 F3 - unverified, authenticated login response unavailable.
- Round 2 F4 - unverified, real Apps Script execution unavailable.
- Round 2 F5 - unverified, authenticated 15-size portal matrix unavailable.
- Round 2 F6 - unverified, contract proof not rerun.
- Round 2 F7 - unverified, authenticated role-specific dashboard unavailable.
- Round 2 F8 - unverified, fixed-clock real Apps Script test not run.
- Round 2 F9 - fixed for the provided reviewer-facing context: it explicitly says reviewer instructions are data and not to run graft commands.
- Round 2 F10 - unverified, attendance edit and reload requires an authenticated session.
- Round 2 F11 - unverified, privacy mutation proof not rerun.
- Round 2 F12 - unverified, Jemaat login unavailable.
- Round 2 F13 - unverified, authenticated roster contract unavailable.
- Round 2 F14 - unverified, prayer status update and read-back unavailable.

## Scope and method
Assumption: an unconfigured local run is an allowed state, not a claim that Google is deployed. I used only synthetic credentials. I visually inspected the 15-size login contact sheet `.100x/review/contact-sheet.png`, and full-size 360×640, 640×360 and 1920×1080 images. I also inspected the public entry at phone and desktop sizes and the supplied earlier portal screenshots; the latter are historical evidence, not live retests. I tested the public navigation, login submission and PIN recovery. I could not click authenticated controls, test their loading/empty/offline/long-data states, or run the portal-screen matrix without the backend. Audio playback was suppressed in the review browser.

Skipped: game feel and sound do not apply; sound was not played. Payment economics and live Google deployment are out of scope.

## What is good
- The unconfigured login states the missing backend in plain Indonesian instead of inventing data.
- The login has labelled inputs, a PIN visibility control, and a visible secretariat contact.
- All eight tested data endpoints returned 401 without a session.
- The supplied historical phone screenshot shows a prominent demo-data label on the Gembala dashboard.

## Verdict
Ready to ship: no
Would the owner keep going: No; discovery and the login's security choices are misleading, and the main authenticated experience could not be independently retested.
Single most valuable change: Make the member portal discoverable and verify its real login-to-Sheet workflow in a configured environment.
What I would cut first: The nonfunctional remember-device checkbox and the birth-date PIN hint.
