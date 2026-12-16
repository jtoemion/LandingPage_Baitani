# Answers to polish pass-1 judge (same-model GPT-6.1 Terra self-review)

Judge verdict: not ready to ship — 3 major, 2 minor, 0 blocker. All five answered below.

## F1 [major] Roster invites Jemaat to confirm but rejects — ACCEPTED, FIXED
Policy (roles property): roster write excludes Jemaat, so Jemaat must not be
offered confirmation. In `src/app/portal/roster/page.tsx` the status of a
Jemaat viewer now renders as a non-interactive span (same badge styling, no
button, no hover affordance) and the subtitle reads "Jadwal pelayanan per
tanggal ibadah."; Guru/Gembala keep the working button. The Jemaat dashboard
card in `src/app/portal/page.tsx` now says "Jadwal pelayanan" for Jemaat
("Jadwal dan konfirmasi tugas" only for Guru).
Evidence: rebuilt app, signed in as synthetic Jemaat — roster page exposes no
status buttons (only notifications/refresh remain) and shows the honest
subtitle. Server authorization was already correct (403) and is unchanged.

## F2 [major] Historical attendance labeled "today" — ACCEPTED, FIXED
`src/app/portal/presensi/page.tsx`: the card formerly "Hadir Hari Ini" now
reads `Hadir <latestDate>` (e.g. "Hadir 2026-01-25") or "Hadir (belum ada
data)". Evidence: live Gembala session shows the dated label; "Hadir Hari Ini"
no longer present.

## F3 [major] All-time prayer records presented as this week — ACCEPTED, FIXED
- Dashboard heading "Pokok Doa Syafaat Minggu Ini" → "Pokok Doa Syafaat"
  (its period caption already states the full stored range); empty state no
  longer claims "minggu ini".
- Prayer page: stream-1 card count now labeled "Pokok Doa Stream 1 Aktif"
  (same stream-1 active filter, no week claim); "Ringkasan Pekan Ini" →
  "Ringkasan Semua Permohonan".
Evidence: live Gembala prayer page contains "Ringkasan Semua Permohonan" and
"Pokok Doa Stream 1 Aktif"; "Pekan Ini" absent.

## F4 [minor] Mobile attendance rows hard to scan — ACCEPTED, FIXED (round 7)
An interim `min-w-[620px]` table pushed the status controls offscreen on
phones (found by the round-7 recapture inspection) and was reverted. The
attendance table is full-width again and the Catatan column is hidden below
md, so name and status controls stay in the initial view at 360px. Presensi
was recaptured at all 15 widths on the current build and re-inspected:
0 layout defects.

## F5 [minor] "Pdt. Dummy, M.Th." placeholder — ACCEPTED, FIXED
Stream-2 card now reads "Otoritas Eksklusif: Gembala yang bertugas" — no
invented person named. Evidence: live page contains no "Dummy".

All fixes verified on the rebuilt production build against the synthetic
stand-in (eslint + `next build` green; browser checks above).
