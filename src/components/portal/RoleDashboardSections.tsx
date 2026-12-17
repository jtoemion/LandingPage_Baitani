'use client';

import React from 'react';
import { usePortalData } from '@/lib/portal/usePortalData';

interface Pengumuman { id: string; judul: string; isi: string; tanggal: string; aktif?: boolean }
interface Kegiatan { id: string; judul: string; deskripsi: string; tanggal: string; lokasi: string; gambar?: string }
interface Renungan { id: string; tanggal: string; judul: string; ayat: string; isi: string }
interface Roster { id: string; tanggal_ibadah: string; waktu_ibadah: string; peran: string; nama_lengkap: string }

function todayWib(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function Card({ icon, title, subtitle, children }: { icon: string; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl p-5 shadow-sm border border-[#eae1d9]">
      <div className="flex items-center gap-2 mb-1">
        <span className="material-symbols-outlined text-[20px] text-[#785600]">{icon}</span>
        <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">{title}</h2>
      </div>
      <p className="text-[11px] text-[#807666] mb-4">{subtitle}</p>
      {children}
    </section>
  );
}

/**
 * Sections for the Guru and Jemaat dashboards. Every request here is allowed
 * for both roles by the RBAC matrix (contents + roster read); no census,
 * pastoral, prayer or birthday data is requested or shown.
 */
export default function RoleDashboardSections({ role }: { role?: string }) {
  const today = todayWib();
  const pengumuman = usePortalData<Pengumuman[]>('/api/portal/data/pengumuman');
  const kegiatan = usePortalData<Kegiatan[]>('/api/portal/data/kegiatan');
  const renungan = usePortalData<Renungan[]>('/api/portal/data/renungan');
  const roster = usePortalData<Roster[]>('/api/portal/data/roster');

  const announcements = (pengumuman.data ?? []).slice(0, 3);
  const upcoming = (kegiatan.data ?? []).filter((k) => k.tanggal >= today).sort((a, b) => a.tanggal.localeCompare(b.tanggal)).slice(0, 3);
  const todayDevotion = (renungan.data ?? []).find((r) => r.tanggal === today);
  const upcomingRoster = (roster.data ?? []).filter((r) => r.tanggal_ibadah >= today).sort((a, b) => a.tanggal_ibadah.localeCompare(b.tanggal_ibadah)).slice(0, 3);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <Card icon="campaign" title="Pengumuman" subtitle="Daftar terbaru dari Sekretariat">
        {pengumuman.isLoading ? (
          <p className="text-xs text-[#665d52]">Memuat…</p>
        ) : pengumuman.error ? (
          <p className="text-xs text-[#c0392b]">{pengumuman.error}</p>
        ) : announcements.length === 0 ? (
          <p className="text-xs text-[#665d52]">Belum ada pengumuman.</p>
        ) : (
          <ul className="space-y-3">
            {announcements.map((item) => (
              <li key={item.id} className="rounded-xl border border-[#eae1d9] bg-[#fbf9f6] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#1f1b16]">{item.judul}</span>
                  <span className="text-[10px] font-mono text-[#817563]">{item.tanggal}</span>
                </div>
                <p className="text-xs text-[#665d52] mt-1 whitespace-pre-line">{item.isi}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card icon="event" title="Kegiatan Mendatang" subtitle={`Setelah ${formatDate(today)}`}>
        {kegiatan.isLoading ? (
          <p className="text-xs text-[#665d52]">Memuat…</p>
        ) : kegiatan.error ? (
          <p className="text-xs text-[#c0392b]">{kegiatan.error}</p>
        ) : upcoming.length === 0 ? (
          <p className="text-xs text-[#665d52]">Belum ada kegiatan mendatang.</p>
        ) : (
          <ul className="space-y-3">
            {upcoming.map((item) => (
              <li key={item.id} className="rounded-xl border border-[#eae1d9] bg-[#fbf9f6] p-3 flex gap-3">
                {item.gambar ? (
                  // eslint-disable-next-line @next/next/no-img-element -- optional admin-supplied image (URL or data URL)
                  <img src={item.gambar} alt="" className="w-16 h-16 rounded-lg object-cover border border-[#eae1d9]" />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-[#f6ece4] text-[#785600] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">event</span>
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1f1b16]">{item.judul}</span>
                    <span className="text-[10px] font-mono text-[#817563] shrink-0">{item.tanggal}</span>
                  </div>
                  <p className="text-xs text-[#665d52] mt-0.5 whitespace-pre-line">{item.deskripsi}</p>
                  <p className="text-[11px] text-[#807666] mt-1 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">location_on</span>{item.lokasi}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card icon="menu_book" title="Renungan Hari Ini" subtitle={formatDate(today)}>
        {renungan.isLoading ? (
          <p className="text-xs text-[#665d52]">Memuat…</p>
        ) : renungan.error ? (
          <p className="text-xs text-[#c0392b]">{renungan.error}</p>
        ) : !todayDevotion ? (
          <p className="text-xs text-[#665d52]">Belum ada renungan untuk hari ini.</p>
        ) : (
          <article className="rounded-xl border border-[#eae1d9] bg-[#fbf9f6] p-4">
            <h3 className="text-sm font-bold text-[#1f1b16]">{todayDevotion.judul}</h3>
            <p className="text-[11px] font-mono text-[#785600] mt-0.5">{todayDevotion.ayat}</p>
            <p className="text-xs text-[#665d52] mt-2 leading-relaxed whitespace-pre-line">{todayDevotion.isi}</p>
          </article>
        )}
      </Card>

      <Card icon="assignment_ind" title="Jadwal Pelayanan Mendatang" subtitle={`Tugas ${role ?? 'Anda'} di roster pelayanan`}>
        {roster.isLoading ? (
          <p className="text-xs text-[#665d52]">Memuat…</p>
        ) : roster.error ? (
          <p className="text-xs text-[#c0392b]">{roster.error}</p>
        ) : upcomingRoster.length === 0 ? (
          <p className="text-xs text-[#665d52]">Belum ada jadwal pelayanan mendatang.</p>
        ) : (
          <ul className="space-y-2">
            {upcomingRoster.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#eae1d9] bg-[#fbf9f6] px-3 py-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1f1b16] truncate">{item.peran} · {item.nama_lengkap}</p>
                  <p className="text-[11px] text-[#807666]">{formatDate(item.tanggal_ibadah)} · {item.waktu_ibadah} WIB</p>
                </div>
                <span className="material-symbols-outlined text-[18px] text-[#785600]">chevron_right</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
