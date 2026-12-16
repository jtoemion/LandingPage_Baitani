# UI and UX review — round 4

I would not recommend the portal yet: a member cannot find it from the church site, and the promised responsive proof does not establish that the authenticated screens work across the required sizes.

## F1 [blocker] The required portal viewport proof does not show the required screens at 15 sizes
Where: `.100x/must-not-break/screen-sizes.txt:3-6`; `.100x/shots/manual-round2/`.
Evidence: The report says it saved screenshots only at 360 and 1440 pixels, not at all 15 sizes. Its definition of broken checks horizontal overflow, error text, console errors and redirects; it does not check overlapping controls or clipped text. My live 15-size matrix could cover only the login because the allowed dev-server command started without a backend. The claimed 15-size visual proof for the authenticated screens therefore remains unestablished; this is a named acceptance requirement, not a claim that an unseen overlap exists.
Fix: Capture and visually inspect each authenticated portal screen at all 15 sizes, including long and populated states, and correct any clipping or overlapping controls.

## F2 [major] Reopened: The portal is invisible from the public site's entry points
Where: `/`, 360px mobile navigation and 1440px desktop header and footer.
Evidence: I opened the live mobile menu: all nine entries omit the member portal (`.100x/review/public-phone-menu.png`). The desktop page likewise has zero links to `/portal` (`.100x/review/public-desktop-current.png`); the footer contains no portal entry either. The rejection says hiding the link was deliberate during development, but that does not answer how members discover the finished portal. A member must already know the URL, so the central login-to-Sheet moment is absent from the ordinary first visit.
Fix: Add a clear “Portal Jemaat” entry to the public navigation, mobile menu and footer without changing the public brand.

## F3 [minor] Keyboard users encounter the same skip link twice
Where: `/portal/login`, keyboard navigation.
Evidence: The live page has two consecutive focusable links labelled “Lewati ke Konten Utama”, both pointing to `#main-content`; Tab reaches the first. Both offer the same destination and add a redundant stop to every keyboard entry.
Fix: Render one skip link for the portal layout.

## Earlier findings check
The supplied command started Next.js, but a synthetic sign-in returned `Portal backend belum dikonfigurasi.` The brief allows no second server, and the review may not create configuration or modify project data. Consequently I could not honestly mark authenticated or Google-backed fixes fixed or not fixed. Unverified means not retested, not passed.

- Round 1 F1 - fixed, `node --check < google-apps-script/Code.gs` exited 0.
- Round 1 F2 - unverified, authenticated write and read-back unavailable.
- Round 1 F3 - unverified, authenticated roster unavailable.
- Round 1 F4 - unverified, Guru session unavailable; the eight unauthenticated data endpoints returned 401.
- Round 1 F5 - unverified, throttling needs a configured backend; the birth-date PIN hint is absent on the live login.
- Round 1 F6 - unverified, no demo session was available; the login reports the unconfigured backend.
- Round 1 F7 - unverified, authenticated dashboard and sync unavailable.
- Round 1 F8 - unverified, authenticated pastoral data unavailable.
- Round 1 F9 - unverified, authenticated write validation unavailable.
- Round 1 F10 - unverified, successful backend authentication unavailable.
- Round 1 F11 - unverified, planted PII proof cannot be repeated without writing outside the permitted review output.
- Round 1 F12 - unverified, backend contract actions were not run.
- Round 1 F13 - unverified, authenticated header could not be checked live at the requested sizes; see F1.
- Round 1 F14 - unverified, copied-session replay requires an authenticated session.
- Round 1 F15 - unverified, the stand-in could not be started under the review restrictions.
- Round 2 F1 - unverified, login/logout/login requires the backend.
- Round 2 F2 - unverified, attendance save requires a session.
- Round 2 F3 - unverified, successful login response requires the backend.
- Round 2 F4 - unverified, the real Apps Script backend is not deployed here.
- Round 2 F5 - not fixed, the checked-in report admits screenshots only at two sizes and its measurement does not check overlap or clipped text; see F1.
- Round 2 F6 - unverified, backend contract proof not rerun; the current brief explicitly specifies declared GET/POST methods.
- Round 2 F7 - unverified, role-specific authenticated dashboard unavailable.
- Round 2 F8 - unverified, real Apps Script fixed-clock test not rerun.
- Round 2 F9 - unverified, the earlier finding concerned repository reviewer instructions and graft output, neither independently exercised in this review.
- Round 2 F10 - unverified, attendance edit and reload requires a session.
- Round 2 F11 - unverified, privacy mutation proof cannot be repeated within the write restrictions.
- Round 2 F12 - unverified, Jemaat login unavailable.
- Round 2 F13 - unverified, authenticated real-shape roster unavailable.
- Round 2 F14 - unverified, prayer update and read-back require a session.
- Round 3 F2 - fixed, live login no longer shows DDMMYY and directs members to obtain a PIN from the secretariat.
- Round 3 F3 - fixed, live login has no remember-device checkbox.
- Round 3 F4 - fixed, live DOM exposes one ticker announcement and hides its 12 visual repetitions from assistive technology.
- Round 3 F5 - fixed, the live action says “Hubungi sekretariat untuk bantuan PIN (WhatsApp)”.

## Scope and method
Assumption: an unconfigured local run is a valid state, not a claim that Google is deployed. I ran `npm run dev`, exercised an unauthenticated synthetic sign-in, checked eight data endpoints without a session, opened the public mobile menu and desktop homepage, and captured a 15-size login matrix. I viewed `.100x/review/current-contact.png`, then the full-size 360×640, 640×360 and 1920×1080 captures, and inspected historical authenticated phone screenshots as historical evidence only. I could not exercise authenticated controls, errors, long data, empty states or their responsive matrix. No sound was played.

Skipped: game feel and sound are not applicable; payment and live Google deployment are out of scope.

## What is good
- The unconfigured login reports the missing backend instead of showing fabricated data.
- The PIN recovery action names the WhatsApp hand-off.
- The login fields have labels, and the PIN visibility button has an accessible name and a 48px target.
- All eight checked data endpoints returned 401 without a session.
- The ticker exposes one announcement to assistive technology.

## Verdict
Ready to ship: no
Would the owner keep going: Not yet; members cannot discover the portal and the main authenticated journey remains unverified in this review.
Single most valuable change: Make the portal discoverable and prove the complete authenticated experience across the required sizes.
What I would cut first: The duplicate skip link.
