# Pass 1 — portal structure

Self-review requested using GPT-6.1 Terra, the same model as the builder; this is not an independent second-model review.

Moment: a signed-in member opens the role-appropriate portal and can read and navigate it on a phone or desktop. Scope is the portal; preserve the public brand. Rules: no congregation PII in client bundles, server-only secrets, authorization on portal data, synthetic demo fixtures only. Do not deploy, push, copy real records, or expose secrets.

Local synthetic demo: start `npm run mock:gas` and `npm run dev` with the server-only environment documented in README. Current production preview is `http://localhost:3100/portal/login`; synthetic accounts and PIN are in the fixture. Walk the dashboard, census, attendance, prayer, pastoral, and roster screens with permitted roles. Inspect the screenshots and keyboard behavior.

Before: `.100x/shots/manual-round4-loaded/` (older full-screen captures; not a signed polish-before run). After: `.100x/shots/pass-1/contact-sheet.png` and `.100x/review/final-evidence/inspection.md` with the complete 105-screen evidence. Changed: wrapped navigation, responsive census rows, unclipped lists, visible keyboard focus, honest unavailable pastoral visitation data, and truthful prayer labels.

Review with eyes; identify actual blocker/major/minor findings with locations and evidence. Write findings to the file requested by the review-call, and clearly identify the review as same-model self-review. Static captures do not prove other data, dialogs, zoom levels, or all interactions.
