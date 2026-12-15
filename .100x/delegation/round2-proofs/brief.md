# TASK C: proofs (judge round 2)

Repo: `C:\Users\jtoem\Repo\LandingPage_Baitani-100x`. Dev server on http://localhost:3000. Stand-in http://127.0.0.1:4100/exec. Logins: `081200000001` Gembala, `081200000003` Guru, `081200000004` Jemaat, PIN `123456`.

Sibling agents are editing `src/app/**`, `google-apps-script/**` and `scripts/**`. Do not edit those. You own `verify/**` and `.100x/must-not-break/**`.

## F5 [blocker] The 15-size proof does not cover the portal screens
`.100x/shots/must-not-break/portal-roster/` recorded 0 elements and 15 `ERR_CONNECTION_REFUSED`; `.100x/shots/must-not-break/portal-sensus/` recorded 42 broken states and its 360px dashboard image was a login error. Produce one authenticated run that visits every portal screen and reports real numbers:
- screens `/portal`, `/portal/sensus`, `/portal/presensi`, `/portal/doa`, `/portal/pastoral`, `/portal/roster`, each after a real login as the role allowed to see it.
- widths 280, 320, 360, 390, 430, 480, 600, 640, 768, 820, 1024, 1180, 1280, 1440, 1920.
- Use Playwright from `~/.100x/node_modules` (version 1.65.1) or `100x shots` with a `--steps` file per screen; whichever you choose, log in for real and reuse the cookie.
- Write `.100x/must-not-break/screen-sizes.txt` with the command, the date, one line per screen (`screen, viewports, elements, broken, weak`) and the total. Delete the broken earlier runs from `.100x/shots/must-not-break/` so the record is not misleading.
- Report any real broken finding; do not hide it.

## F6 [blocker] Contract proof must match the declared methods
`verify/checks/contract.ts`: the ask now reads "exercise each of the 14 actions using the method `Code.gs` declares — GET for the 9 read actions, POST for the 7 write and auth actions — and record the per-action success count plus parity between the action names in `Code.gs` and the stand-in" (`.100x/project.md`). A sibling agent is adding a 15th action (`updateDoaStatus`), so make the set derived from the parsed `Code.gs` rather than a literal list where possible, and print `GET n/n`, `POST n/n`, plus the parsed action names. Prove parity fails when one case is renamed in a copy.

## F11 [blocker] Privacy proof overstates itself
`verify/checks/privacy.ts`: it caps extraction at 50 names and 0 NIKs, prints line context of a match (which can expose the string), and the ledger calls the level `exhaustive` while the scan skips binaries and paths outside `src`, `public`, `.next/static`.
- Take a clearly stated sample: all distinct full names (dedupe), all phone numbers, and NIKs if the file has them — say the counts in the output, never the values.
- On a hit print only the file path and a category (`name`/`phone`/`nik`), never surrounding text.
- Scan `src`, `public`, `app`, `components`, `data/legacy` (to prove the data lives there), and `.next/static` when a build exists; state which paths were skipped and why.
- Set the ledger level to `bounded` via `100x verify amend privacy --level bounded --evidence "..."` and say in the property text what the bound is.
- Prove the planted case again and keep the failing output in `verify/red/privacy.txt` via `100x verify mutate privacy --replace-red`.

## Finish
Paste: the screen-matrix file, the contract check tail with counts, the privacy check output (counts only), and `100x verify status`.
