F1 reject. Public portal links were deliberately hidden during portal development, as recorded in `.memory/SESSIONS.md`; `.100x/project.md` excludes changes to public brand and the portal is not deployed to Google. Exposing it before launch requires a deliberate product decision.
F2 accept. Removed the DDMMYY hint and added guidance in `src/app/portal/login/page.tsx`; rendered page checked at localhost:3121.
F3 accept. Removed the nonfunctional remember-device checkbox and state in `src/app/portal/login/page.tsx`; browser found zero checkboxes.
F4 accept. `src/components/sections/MarqueeTicker.tsx` exposes one announcement and marks the repeating visual track aria-hidden; verified in the rendered DOM.
F5 accept. Login recovery now says it contacts the secretariat via WhatsApp, and the message no longer promises a self-service PIN change, in `src/app/portal/login/page.tsx`.
