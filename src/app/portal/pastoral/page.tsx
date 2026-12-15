'use client';

import React, { useMemo } from 'react';
import { usePortalData } from '@/lib/portal/usePortalData';

// Actual backend payload: Array<{ id, tanggal_ibadah, kelas_kategorial, nama_tamu, no_hp, alamat, diantar_oleh, guru_pencatat, status_followup, catatan_pastoral }>
interface TamuRow {
  id: string;
  tanggal_ibadah: string;
  kelas_kategorial: string;
  nama_tamu: string;
  no_hp: string;
  alamat: string;
  diantar_oleh: string;
  guru_pencatat: string;
  status_followup: string;
  catatan_pastoral: string;
}

// Actual backend payload: Array<{ id, nama_pemohon, no_hp, kategori_doa, isi_doa, tanggal_submit, status_terjawab }>
interface DoaRow {
  id: string;
  nama_pemohon: string;
  no_hp: string;
  kategori_doa: string;
  isi_doa: string;
  tanggal_submit: string;
  status_terjawab: string;
}


// Actual backend payload: Array<{ id, tanggal_ibadah, kelas_kategorial, jemaat_id, nama_jemaat, status_kehadiran, guru_pencatat, waktu_submit }>
interface PresensiRow {
  id: string;
  tanggal_ibadah: string;
  kelas_kategorial: string;
  jemaat_id: string;
  nama_jemaat: string;
  status_kehadiran: 'Hadir' | 'Sakit' | 'Izin' | 'Alpa';
  guru_pencatat: string;
  waktu_submit: string;
}

// Actual backend payload: Array<{ nama_lengkap, kelas_kategorial, tanggal_lahir, ulang_tahun_ke, sisa_hari, no_hp }>
interface BirthdayItem {
  nama_lengkap: string;
  kelas_kategorial: string;
  tanggal_lahir: string;
  ulang_tahun_ke: number;
  sisa_hari: number;
  no_hp: string;
}

// Actual backend payload: {success, data:{ total_jemaat_terdata:number, kategorial_breakdown: Record<string,number>, last_updated: string }}
interface StatsPayload {
  total_jemaat_terdata: number;
  kategorial_breakdown: Record<string, number>;
  last_updated: string;
}

// UI interfaces derived from raw data


interface PerhatianPastoralItem {
  id: string;
  nama: string;
  kelas: string;
  jumlah_absen: number;
}

interface PastoralStats {
  perhatianKhusus: number;
  ulangTahun14Hari: number;
  totalTerdaftar: number;
}

interface UlangTahunItem {
  id: string;
  nama: string;
  kelas: string;
  umur: number;
  usia?: number;
  tanggal: string;
  status: string;
  ortu: string;
  waMessage: string;
}


export default function PortalPastoralPage() {

  // Fetch all raw data needed for pastoral page
  const { data: tamuRows, isLoading: tamuLoading } = usePortalData<TamuRow[]>('/api/portal/data/tamu');
  const { data: doaRows, isLoading: doaLoading } = usePortalData<DoaRow[]>('/api/portal/data/doa');
  const { data: presensiRows, isLoading: presensiLoading } = usePortalData<PresensiRow[]>('/api/portal/data/presensi');
  const { data: birthdays, isLoading: birthdaysLoading } = usePortalData<BirthdayItem[]>('/api/portal/data/birthdays?days=14');
  const { data: statsPayload, isLoading: statsLoading } = usePortalData<StatsPayload>('/api/portal/data/stats');

  const isLoading = tamuLoading || doaLoading || presensiLoading || birthdaysLoading || statsLoading;

  // Compute all derived data
  const computed = useMemo(() => {
    // Default values
    const stats: PastoralStats = {
      perhatianKhusus: 0,
      ulangTahun14Hari: 0,
      totalTerdaftar: 0,
    };

    const perhatianPastoral: PerhatianPastoralItem[] = [];
    const ulangTahun: UlangTahunItem[] = [];
    const tamu = tamuRows ?? [];

    // From stats payload
    if (statsPayload) {
      stats.totalTerdaftar = statsPayload.total_jemaat_terdata ?? 0;
    }


    // Count recorded Alpa entries; the API does not establish consecutive weeks.
    if (presensiRows) {
      const jemaatAbsen = new Map<string, PerhatianPastoralItem>();
      for (const row of presensiRows) {
        if (row.status_kehadiran !== 'Alpa') continue;
        const existing = jemaatAbsen.get(row.jemaat_id);
        if (existing) {
          existing.jumlah_absen++;
        } else {
          jemaatAbsen.set(row.jemaat_id, {
            id: row.jemaat_id,
            nama: row.nama_jemaat,
            kelas: row.kelas_kategorial,
            jumlah_absen: 1,
          });
        }
      }
      perhatianPastoral.push(...Array.from(jemaatAbsen.values()).filter(item => item.jumlah_absen >= 3));
      stats.perhatianKhusus = perhatianPastoral.length;
    }

    // From birthdays - compute ulangTahun14Hari
    if (birthdays) {
      stats.ulangTahun14Hari = birthdays.length;
      ulangTahun.push(...birthdays.map((b, _i) => ({
        id: `BD-${_i}`,
        nama: b.nama_lengkap,
        kelas: b.kelas_kategorial,
        umur: b.ulang_tahun_ke,
        usia: b.ulang_tahun_ke,
        tanggal: b.tanggal_lahir,
        status: b.sisa_hari === 0 ? 'Hari Ini' : `${b.sisa_hari} hari lagi`,
        ortu: '&mdash;',
        waMessage: `Selamat ulang tahun ke-${b.ulang_tahun_ke}, ${b.nama_lengkap}! Semoga Tuhan memberkati hidupmu.`,
      })));
    }


    return { stats, perhatianPastoral, ulangTahun, tamu };
  }, [tamuRows, presensiRows, birthdays, statsPayload]);

  const { stats, perhatianPastoral, ulangTahun, tamu } = computed;

  // Loading skeleton
  if (isLoading) {
    return (
      <div className="flex flex-col w-full space-y-6">
        <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9] animate-pulse">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="flex flex-col max-w-2xl">
              <div className="h-5 w-48 bg-[#eae1d9] rounded animate-pulse mb-2"></div>
              <div className="h-8 w-72 bg-[#eae1d9] rounded animate-pulse"></div>
              <div className="h-4 w-64 bg-[#eae1d9] rounded animate-pulse mt-2"></div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="h-10 w-36 bg-[#eae1d9] rounded-xl animate-pulse"></div>
              <div className="h-10 w-36 bg-[#eae1d9] rounded-xl animate-pulse"></div>
              <div className="h-10 w-32 bg-[#eae1d9] rounded-xl animate-pulse"></div>
            </div>
          </div>
        </section>
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#eae1d9]"></div>
              <div className="flex flex-col min-w-0">
                <div className="h-2 w-24 bg-[#eae1d9] rounded"></div>
                <div className="h-6 w-16 bg-[#eae1d9] rounded mt-0.5"></div>
              </div>
            </div>
          ))}
        </section>
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-pulse">
          <div className="lg:col-span-7 flex flex-col bg-white rounded-2xl shadow-sm border border-[#eae1d9] p-6">
            <div className="h-6 w-48 bg-[#eae1d9] rounded mb-2"></div>
            <div className="flex flex-col divide-y divide-[#eae1d9] mt-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="py-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#eae1d9]"></div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <div className="h-3 w-40 bg-[#eae1d9] rounded"></div>
                    <div className="h-2 w-24 bg-[#eae1d9] rounded mt-0.5"></div>
                  </div>
                  <div className="w-24 h-8 bg-[#eae1d9] rounded-xl"></div>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-5 flex flex-col bg-white rounded-2xl shadow-sm border border-[#eae1d9] p-6">
            <div className="h-6 w-48 bg-[#eae1d9] rounded mb-2"></div>
            <div className="flex flex-col divide-y divide-[#eae1d9] mt-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="py-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#eae1d9]"></div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <div className="h-3 w-40 bg-[#eae1d9] rounded"></div>
                    <div className="h-2 w-24 bg-[#eae1d9] rounded mt-0.5"></div>
                  </div>
                  <div className="w-24 h-8 bg-[#eae1d9] rounded-xl"></div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // Error state
  if (computed.stats.totalTerdaftar === 0 && !tamuRows && !doaRows && !presensiRows && !birthdays) {
    return (
      <div className="flex flex-col w-full space-y-6">
        <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9] flex flex-col items-center justify-center py-16">
          <span className="material-symbols-outlined text-[48px] text-[#807666]">inbox</span>
          <p className="mt-4 font-body-sm text-sm text-[#665d52] text-center">
            Data pastoral tidak tersedia.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 rounded-xl bg-[#785600] text-white font-label-sm text-xs font-bold hover:bg-[#5a4000] transition-colors"
          >
            Muat Ulang
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full space-y-6">

      {/* Top Command & Hero Header */}
      <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex flex-col max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-2 text-[#785600] font-label-sm text-xs font-bold">
              <span className="material-symbols-outlined text-[16px]">volunteer_activism</span>
              <span className="tracking-widest uppercase">Pelayanan Kasih &amp; Gembala Sidang</span>
              <span className="inline-block w-1 h-1 rounded-full bg-[#807666]"></span>
              <span className="text-[#665d52]">Sensus Aktif {stats.totalTerdaftar} Jiwa</span>
            </div>
            <h1 className="font-headline-lg text-2xl md:text-3xl text-[#1f1b16] tracking-tight font-bold mb-2">
              Manajemen Pastoral Care, Lawatan &amp; Ulang Tahun Jemaat
            </h1>
            <p className="font-body-md text-xs sm:text-sm text-[#665d52]">
              Data pastoral, ulang tahun jemaat, tamu, dan pokok doa yang tersedia.
            </p>
          </div>

          {/* Action Suite */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled
              title="Belum tersedia"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#fbf2ea] text-[#807666] border border-[#eae1d9] font-label-md text-xs font-bold opacity-60 cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[18px]">add_task</span>
              <span>Jadwalkan Lawatan — Belum tersedia</span>
            </button>
            <button
              type="button"
              disabled
              title="Belum tersedia"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#fbf2ea] text-[#807666] border border-[#eae1d9] font-label-md text-xs font-semibold opacity-60 cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[18px]">lock_person</span>
              <span>Catat Konseling Pastoral — Belum tersedia</span>
            </button>
            <button
              type="button"
              disabled
              title="Belum tersedia"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#fbf2ea] text-[#807666] border border-[#eae1d9] font-label-md text-xs font-semibold opacity-60 cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[18px]">send_time_extension</span>
              <span>Kirim Ucapan WA Massal — Belum tersedia</span>
            </button>
          </div>
        </div>
      </section>

      {/* Metric Quick Tiles (4 cards) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#ffdad6]/60 flex items-center justify-center text-[#93000a] shrink-0">
            <span className="material-symbols-outlined text-[24px]">crisis_alert</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] font-medium">Perlu Perhatian Khusus</span>
            <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{presensiRows ? `${stats.perhatianKhusus} Jiwa` : 'Data tidak tersedia'}</span>
              <span className="text-[11px] font-bold text-[#ba1a1a]">&ge; 3 catatan Alpa</span>
            </div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#ffdea5]/50 flex items-center justify-center text-[#785600] shrink-0">
            <span className="material-symbols-outlined text-[24px]">cake</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] font-medium">Ulang Tahun (14 Hari)</span>
            <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{stats.ulangTahun14Hari} Jemaat</span>
              <span className="text-[11px] font-bold text-[#785600]">Siap Ucapan</span>
            </div>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <span className="material-symbols-outlined text-[24px]">groups</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] font-medium">Lawatan Bulan Ini</span>
            <span className="text-sm font-bold text-[#1f1b16] mt-0.5">Data lawatan belum tersedia</span>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700 shrink-0">
            <span className="material-symbols-outlined text-[24px]">lock_person</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] font-medium">Pokok Doa</span>
            <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{doaRows ? `${doaRows.length} pokok doa` : 'Data tidak tersedia'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Perhatian Pastoral Section */}
      <section className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
        <div className="p-4 md:p-6 border-b border-[#eae1d9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[#93000a]">crisis_alert</span>
            <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Perhatian Khusus (&ge; 3 Catatan Alpa)</h2>
          </div>
          <span className="text-xs text-[#665d52]">{presensiRows ? `${perhatianPastoral.length} jemaat` : 'Data presensi tidak tersedia'}</span>
        </div>
        <p className="px-4 md:px-6 pt-4 text-xs text-[#665d52]">Jumlah berdasarkan catatan Alpa yang tersedia, tidak selalu berturut-turut atau dalam minggu yang berbeda.</p>
        {perhatianPastoral.length === 0 ? (
          <p className="p-8 text-center text-[#665d52]">{presensiRows ? 'Tidak ada jemaat dengan 3 catatan Alpa dalam data yang tersedia.' : 'Data presensi tidak tersedia.'}</p>
        ) : (
        <div className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#785600]" role="region" aria-label="Tabel perhatian khusus" tabIndex={0}>
          <table className="w-full">
            <thead>
              <tr className="bg-[#fbf2ea] text-left text-xs font-semibold text-[#665d52] uppercase tracking-wider">
                <th className="p-3">Nama</th>
                <th className="p-3">Kelas</th>
                <th className="p-3">Catatan Alpa</th>
                <th className="p-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eae1d9]">
              {perhatianPastoral.map((p) => (
                  <tr key={p.id} className="hover:bg-[#fbfaf8] transition-colors">
                    <td className="p-3 font-body-md text-sm font-medium text-[#1f1b16]">{p.nama}</td>
                    <td className="p-3 text-xs text-[#665d52]">{p.kelas}</td>
                    <td className="p-3">
                      <span className="px-2 py-1 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800">
                        {p.jumlah_absen} catatan
                      </span>
                    </td>
                    <td className="p-3">
                      <button className="px-2 py-1 rounded-xl bg-[#fbf2ea] text-[#785600] font-label-sm text-xs font-bold hover:bg-[#f6ece4] border border-[#d2c5b2] transition-all whitespace-nowrap">
                        Hubungi
                      </button>
                    </td>
                  </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </section>

      {/* Ulang Tahun & Tamu Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start [&>div]:min-w-0">
        {/* Ulang Tahun 14 Hari */}
        <div className="lg:col-span-7 flex flex-col bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
          <div className="p-4 md:p-6 border-b border-[#eae1d9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-[#785600]">celebration</span>
              <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Radar Ulang Tahun (14 Hari)</h2>
            </div>
            <span className="text-xs text-[#665d52]">{ulangTahun.length} jemaat</span>
          </div>
          <div className="divide-y divide-[#eae1d9]" role="region" aria-label="Daftar ulang tahun">
            {ulangTahun.length === 0 ? (
              <div className="p-8 text-center text-[#665d52]">Tidak ada ulang tahun dalam 14 hari ke depan</div>
            ) : (
              ulangTahun.map((u) => (
                <div key={u.id} className="px-4 md:p-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-[#ffdea5]/50 flex items-center justify-center text-[#785600] shrink-0">
                      <span className="material-symbols-outlined text-[20px]">cake</span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-body-md text-sm font-semibold text-[#1f1b16] break-words">{u.nama}</p>
                      <p className="font-body-sm text-xs text-[#665d52]">{u.kelas} &middot; {u.umur} thn &middot; {u.status}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      className="px-3 py-1.5 rounded-xl bg-[#fbf2ea] text-[#785600] font-label-sm text-xs font-bold hover:bg-[#f6ece4] border border-[#d2c5b2] transition-all whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-[16px]">chat</span>
                      <span>WA</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Tamu & Lawatan */}
        <div className="lg:col-span-5 flex flex-col bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
          <div className="p-4 md:p-6 border-b border-[#eae1d9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-[#785600]">person_add</span>
              <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Tamu</h2>
            </div>
            <span className="text-xs text-[#665d52]">{tamuRows ? `${tamu.length} tamu` : 'Data tamu tidak tersedia'}</span>
          </div>
          <div className="divide-y divide-[#eae1d9]" role="region" aria-label="Daftar tamu">
            {tamu.length === 0 ? (
              <div className="p-8 text-center text-[#665d52]">{tamuRows ? 'Belum ada data tamu' : 'Data tamu tidak tersedia'}</div>
            ) : (
              tamu.map((t) => (
                <div key={t.id} className="px-4 md:p-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-[#fbf2ea] flex items-center justify-center text-[#785600] shrink-0">
                      <span className="material-symbols-outlined text-[20px]">person_add</span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-body-md text-sm font-semibold text-[#1f1b16] break-words">{t.nama_tamu}</p>
                      <p className="font-body-sm text-xs text-[#665d52] break-words">Diantar: {t.diantar_oleh || 'Tidak tersedia'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-1 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800">
                      {t.status_followup || 'Status tidak tersedia'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Prayer and visitations section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start [&>div]:min-w-0">
        {/* Pokok Doa */}
        <div className="lg:col-span-6 flex flex-col bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
          <div className="p-4 md:p-6 border-b border-[#eae1d9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-rose-600">lock_person</span>
              <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Pokok Doa</h2>
            </div>
          </div>
          <div className="divide-y divide-[#eae1d9]" role="region" aria-label="Daftar pokok doa">
            {!doaRows || doaRows.length === 0 ? (
              <div className="p-8 text-center text-[#665d52]">{doaRows ? 'Belum ada pokok doa' : 'Data pokok doa tidak tersedia'}</div>
            ) : (
              doaRows.map((k) => (
                  <div key={k.id} className="px-4 md:p-6 py-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700 shrink-0">
                        <span className="material-symbols-outlined text-[20px]">psychology</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-body-md text-sm font-semibold text-[#1f1b16] break-words">{k.nama_pemohon}</p>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800 break-words">
                            {k.kategori_doa || 'Kategori tidak tersedia'}
                          </span>
                          <span className="text-[10px] text-[#807666] break-words">{k.tanggal_submit || 'Tanggal tidak tersedia'}</span>
                        </div>
                        <p className="font-body-sm text-xs text-[#665d52] mt-1 break-words">{k.isi_doa}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                        {k.status_terjawab || 'Status tidak tersedia'}
                      </span>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>

        {/* Visitations Log */}
        <div className="lg:col-span-6 flex flex-col bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
          <div className="p-4 md:p-6 border-b border-[#eae1d9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-[#785600]">history</span>
              <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Log Lawatan Pelayanan</h2>
            </div>
          </div>
          <p className="p-8 text-center text-[#665d52]">Data lawatan pastoral belum tersedia.</p>
        </div>
      </section>

    </div>
  );
}
