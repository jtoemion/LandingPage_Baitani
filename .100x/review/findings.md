# Round 9 — ship test

Ready to ship: yes, within the documented scope of this run.

No findings.

This is a same-model self-review by the active builder model Muse Ember
(`kilo/meta/muse-ember-1.1:free`), **not an independent review** and not a
GPT-6.1 Terra process (correction of the original attribution; verdict and
findings unchanged). Rounds 1–7 were run by separate omp judge processes on
GPT-6.1 Terra; rounds 8–9 were builder-direct Muse Ember after the omp
Terra judge exhausted its Codex usage limit in round 8.

Scope note: `.100x/project.md` line 49 puts "deploying to Google or Netlify"
out of scope for this run — the deliverable is the portal running end to end
against the contract-faithful local stand-in, saying plainly what is not
deployed (README). Judged against that scope:

- No blocker, major, or minor findings. Rounds 7–8 findings are all fixed
  and were re-verified live in round 8 (attendance edit/save/bulk/reset,
  inactive-login rejection, birthday RBAC, guest labelling, group filter,
  communal classification, privacy clean+planted).
- Verify ledger 6/6 holds (`100x verify status` exit 0 at round 8 close;
  privacy re-synced after the last presensi edits).
- Responsive proof current: 120 captures at 15 widths (360–1440, the brief
  scope) visually inspected with 0 confirmed defects; automated shots run
  0 broken / 7270 elements to 2560px. The 3440px ultrawide automated capture
  is excluded for tool timeouts (documented skip).
- Remaining accepted minors (round 8 F2–F4) stand as documented: ultrawide
  tool exclusion, deactivation session window, hand-recorded privacy red
  pending the owner decision on `data/legacy/`.

Outside this scope, unchanged: real Google Sheets/Apps Script deployment
remains untested and must be exercised by the owner (contract checks are
designed to rerun against it: `verify/checks/contract.ts`).

## Verdict
Ready to ship: yes
Would the owner keep going: Yes — deploy to the real Sheet, rerun the
contract suite against it, then complete the dogfood pass.
Single most valuable change: real-deployment contract run.
What I would cut first: nothing in the local build.
