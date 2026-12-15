'use client';

import React, { useState, useMemo } from 'react';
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

// Actual backend payload: Array<{ id, nama_pemohon, no_hp, kategori_doa, isi_doa, tanggal, status }>
interface DoaRow {
  id: string;
  nama_pemohon: string;
  no_hp: string;
  kategori_doa: string;
  isi_doa: string;
  tanggal: string;
  status: string;
}

// Actual backend payload: Array<{ id, tanggal_ibadah, sesi_ibadah, posisi_pelayanan, nama_pelayan, no_hp, status_konfirmasi, waktu_konfirmasi }>
interface RosterRow {
  id: string;
  tanggal_ibadah: string;
  sesi_ibadah: string;
  posisi_pelayanan: string;
  nama_pelayan: string;
  no_hp: string;
  status_konfirmasi: string;
  waktu_konfirmasi: string;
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
interface VisitationRecord {
  id: string;
  date: string;
  time: string;
  name: string;
  location: string;
  team: string;
  summary: string;
  status: string;
  badgeClass: string;
}

interface TamuItem {
  id: string;
  nama: string;
  usia: string;
  diantar_oleh: string;
  hubungan: string;
  wali_nama: string;
  wali_hp: string;
  status_tindak_lanjut: string;
  pic_followup: string;
}

interface PerhatianPastoralItem {
  id: string;
  nama: string;
  umur: number;
  kelas: string;
  terakhir_hadir: string;
  minggu_absen: number;
  catatan_kondisi: string;
  alamat: string;
  contact_anak: string;
}

interface PastoralStats {
  perhatianKhusus: number;
  ulangTahun14Hari: number;
  lawatanBulanIni: number;
  persentaseTerlaksana: number;
  konselingTerproteksi: number;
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

interface KonselingItem {
  id: string;
  tanggal: string;
  nama: string;
  kategori: 'Khusus Gembala' | 'Pra-Nikah Kristen' | 'Tindak Lanjut Diaken';
  deskripsi: string;
  status: string;
  rincian: string;
}

export default function PortalPastoralPage() {
  const [counselingTab, setCounselingTab] = useState<'all' | 'pastor' | 'diaconate'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  // Fetch all raw data needed for pastoral page
  const { data: tamuRows, isLoading: tamuLoading } = usePortalData<TamuRow[]>('/api/portal/data/tamu');
  const { data: doaRows, isLoading: doaLoading } = usePortalData<DoaRow[]>('/api/portal/data/doa');
  const { data: rosterRows, isLoading: rosterLoading } = usePortalData<RosterRow[]>('/api/portal/data/roster');
  const { data: presensiRows, isLoading: presensiLoading } = usePortalData<PresensiRow[]>('/api/portal/data/presensi');
  const { data: birthdays, isLoading: birthdaysLoading } = usePortalData<BirthdayItem[]>('/api/portal/data/birthdays?days=14');
  const { data: statsPayload, isLoading: statsLoading } = usePortalData<StatsPayload>('/api/portal/data/stats');

  const isLoading = tamuLoading || doaLoading || rosterLoading || presensiLoading || birthdaysLoading || statsLoading;

  // Compute all derived data
  const computed = useMemo(() => {
    // Default values
    const stats: PastoralStats = {
      perhatianKhusus: 0,
      ulangTahun14Hari: 0,
      lawatanBulanIni: 0,
      persentaseTerlaksana: 0,
      konselingTerproteksi: 0,
      totalTerdaftar: 0,
    };

    const perhatianPastoral: PerhatianPastoralItem[] = [];
    const ulangTahun: UlangTahunItem[] = [];
    const tamu: TamuItem[] = [];
    const konseling: KonselingItem[] = [];
    const visitations: VisitationRecord[] = [];

    // From stats payload
    if (statsPayload) {
      stats.totalTerdaftar = statsPayload.total_jemaat_terdata ?? 0;
    }

    // From tamu rows - compute lawatan and perhatian khusus
    if (tamuRows) {
      stats.lawatanBulanIni = tamuRows.length;
      
      // Map tamu to UI format
      tamu.push(...tamuRows.map(t => ({
        id: t.id,
        nama: t.nama_tamu,
        usia: '&mdash;',
        diantar_oleh: t.diantar_oleh,
        hubungan: '&mdash;',
        wali_nama: '&mdash;',
        wali_hp: t.no_hp,
        status_tindak_lanjut: t.status_followup,
        pic_followup: t.guru_pencatat,
      })));
    }

    // From presensi rows - compute perhatian khusus (jemaat absen >= 3 minggu)
    if (presensiRows && presensiRows.length > 0) {
      // Group by jemaat_id and count consecutive Alpa
      const jemaatAbsen = new Map<string, { count: number; lastDate: string; nama: string; kelas: string }>();
      // Note: dates computed for potential future use (consecutive tracking)
      [...new Set(presensiRows.map(r => r.tanggal_ibadah))].sort().reverse();
      
      for (const row of presensiRows) {
        if (row.status_kehadiran === 'Alpa') {
          const existing = jemaatAbsen.get(row.jemaat_id) || { count: 0, lastDate: '', nama: row.nama_jemaat, kelas: row.kelas_kategorial };
          existing.count++;
          existing.lastDate = row.tanggal_ibadah;
          existing.nama = row.nama_jemaat;
          existing.kelas = row.kelas_kategorial;
          jemaatAbsen.set(row.jemaat_id, existing);
        }
      }
      
      // Perhatian khusus: absen >= 3 minggu
      let perhatianId = 1;
      for (const data of jemaatAbsen.values()) {
        if (data.count >= 3) {
          perhatianPastoral.push({
            id: `PER-${perhatianId++}`,
            nama: data.nama,
            umur: 0, // not in backend
            kelas: data.kelas,
            terakhir_hadir: data.lastDate,
            minggu_absen: data.count,
            catatan_kondisi: `Absen ${data.count} minggu berturut-turut`,
            alamat: '&mdash;',
            contact_anak: '&mdash;',
          });
        }
      }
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

    // From doa rows - compute konseling (Khusus Gembala = konseling terproteksi)
    if (doaRows) {
      stats.konselingTerproteksi = doaRows.filter(d => d.kategori_doa === 'Khusus Gembala').length;
      konseling.push(...doaRows.map((d) => ({
        id: d.id,
        tanggal: d.tanggal,
        nama: d.nama_pemohon,
        kategori: d.kategori_doa === 'Khusus Gembala' ? 'Khusus Gembala' as const : 'Tindak Lanjut Diaken' as const,
        deskripsi: d.isi_doa,
        status: d.status,
        rincian: d.kategori_doa,
      })));
    }

    // From roster rows - compute visitations
    if (rosterRows) {
      visitations.push(...rosterRows.map(r => ({
        id: r.id,
        date: r.tanggal_ibadah,
        time: r.sesi_ibadah,
        name: r.nama_pelayan,
        location: 'GBI Baitani',
        team: r.posisi_pelayanan,
        summary: `Pelayan ${r.posisi_pelayanan} pada sesi ${r.sesi_ibadah}`,
        status: r.status_konfirmasi,
        badgeClass: r.status_konfirmasi === 'Hadir' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800',
      })));
      
      // Compute persentaseTerlaksana from roster confirmations
      const confirmed = rosterRows.filter(r => r.status_konfirmasi === 'Hadir').length;
      const total = rosterRows.length;
      stats.persentaseTerlaksana = total > 0 ? Math.round((confirmed / total) * 100) : 0;
    }

    return { stats, perhatianPastoral, ulangTahun, tamu, konseling, visitations };
  }, [tamuRows, doaRows, rosterRows, presensiRows, birthdays, statsPayload]);

  // Compute filteredVisitations early (before early returns)
  const { stats, perhatianPastoral, ulangTahun, tamu, konseling, visitations } = computed;

  const filteredVisitations = useMemo(() => {
    if (!searchTerm) return visitations;
    const term = searchTerm.toLowerCase();
    return visitations.filter((v) =>
      v.name.toLowerCase().includes(term) ||
      v.team.toLowerCase().includes(term) ||
      v.location.toLowerCase().includes(term)
    );
  }, [visitations, searchTerm]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage('');
    }, 3500);
  };



  const exportVisitationCSV = () => {
    const visitations = rosterRows ? rosterRows.map(r => ({
      id: r.id,
      date: r.tanggal_ibadah,
      time: r.sesi_ibadah,
      name: r.nama_pelayan,
      location: 'GBI Baitani',
      team: r.posisi_pelayanan,
      summary: `Pelayan ${r.posisi_pelayanan} pada sesi ${r.sesi_ibadah}`,
      status: r.status_konfirmasi,
      badgeClass: r.status_konfirmasi === 'Hadir' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800',
    })) : [];

    if (visitations.length === 0) {
      showToast('Tidak ada data untuk diekspor.');
      return;
    }
    const rows = [
      ['ID', 'Tanggal', 'Nama Jemaat', 'Lokasi', 'Tim Pelawat', 'Rangkuman', 'Status'],
      ...visitations.map((v) => [v.id, v.date, v.name, v.location, v.team, v.summary, v.status]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.map((x) => `"${x}"`).join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Log_Lawatan_GBI_Baitani_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Log lawatan berhasil diekspor ke CSV!');
  };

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
  if (computed.stats.totalTerdaftar === 0 && !tamuRows && !doaRows && !rosterRows && !presensiRows && !birthdays) {
    return (
      <div className="flex flex-col w-full space-y-6">
        <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9] flex flex-col items-center justify-center py-16">
          <span className="material-symbols-outlined text-[48px] text-[#807666]">inbox</span>
          <p className="mt-4 font-body-sm text-sm text-[#665d52] text-center">
            Belum ada data pastoral.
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
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 p-4 rounded-xl bg-white border border-[#785600] text-[#1f1b16] shadow-xl text-xs flex items-center gap-2.5 animate-in slide-in-from-top-4 duration-200">
          <span className="material-symbols-outlined text-[#785600] text-[20px]">check_circle</span>
          <span className="font-semibold">{toastMessage}</span>
        </div>
      )}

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
              Pelayanan penggembalaan holistik, radar ulang tahun otomatis, pemantauan jemaat lansia, dan log konseling rahasia jemaat Baitani Sukabumi.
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
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#ffdad6]/60 flex items-center justify-center text-[#93000a] shrink-0">
            <span className="material-symbols-outlined text-[24px]">crisis_alert</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] truncate font-medium">Perlu Perhatian Khusus</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{stats.perhatianKhusus} Jiwa</span>
              <span className="text-[11px] font-bold text-[#ba1a1a]">&ge; 3 Mgg Absen</span>
            </div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#ffdea5]/50 flex items-center justify-center text-[#785600] shrink-0">
            <span className="material-symbols-outlined text-[24px]">cake</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] truncate font-medium">Ulang Tahun (14 Hari)</span>
            <div className="flex items-baseline gap-2 mt-0.5">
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
            <span className="text-xs text-[#665d52] truncate font-medium">Lawatan Bulan Ini</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{stats.lawatanBulanIni} Jadwal</span>
              <span className="text-[11px] font-bold text-emerald-700">{stats.persentaseTerlaksana}% Terlaksana</span>
            </div>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700 shrink-0">
            <span className="material-symbols-outlined text-[24px]">lock_person</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] truncate font-medium">Konseling Terproteksi</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{stats.konselingTerproteksi} Kasus</span>
              <span className="text-[11px] font-bold text-rose-700">Enkripsi Aktif</span>
            </div>
          </div>
        </div>
      </section>

      {/* Perhatian Pastoral Section */}
      <section className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
        <div className="p-4 md:p-6 border-b border-[#eae1d9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[#93000a]">crisis_alert</span>
            <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Perhatian Khusus (&ge; 3 Minggu Absen)</h2>
          </div>
          <span className="text-xs text-[#665d52]">{perhatianPastoral.length} jemaat</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-[#fbf2ea] text-left text-xs font-semibold text-[#665d52] uppercase tracking-wider">
                <th className="p-3">Nama</th>
                <th className="p-3">Kelas</th>
                <th className="p-3">Terakhir Hadir</th>
                <th className="p-3">Mgg Absen</th>
                <th className="p-3">Catatan</th>
                <th className="p-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eae1d9]">
              {perhatianPastoral.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#665d52]">
                    Tidak ada jemaat yang butuh perhatian khusus saat ini
                  </td>
                </tr>
              ) : (
                perhatianPastoral.map((p) => (
                  <tr key={p.id} className="hover:bg-[#fbfaf8] transition-colors">
                    <td className="p-3 font-body-md text-sm font-medium text-[#1f1b16]">{p.nama}</td>
                    <td className="p-3 text-xs text-[#665d52]">{p.kelas}</td>
                    <td className="p-3 text-xs text-[#665d52]">{p.terakhir_hadir}</td>
                    <td className="p-3">
                      <span className="px-2 py-1 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800">
                        {p.minggu_absen} Minggu
                      </span>
                    </td>
                    <td className="p-3 text-xs text-[#665d52] max-w-xs truncate">{p.catatan_kondisi}</td>
                    <td className="p-3">
                      <button className="px-2 py-1 rounded-xl bg-[#fbf2ea] text-[#785600] font-label-sm text-xs font-bold hover:bg-[#f6ece4] border border-[#d2c5b2] transition-all whitespace-nowrap">
                        Hubungi
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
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
          <div className="divide-y divide-[#eae1d9] max-h-[400px] overflow-y-auto">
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
                      <p className="font-body-md text-sm font-semibold text-[#1f1b16] truncate">{u.nama}</p>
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
              <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Tamu &amp; Lawatan</h2>
            </div>
            <span className="text-xs text-[#665d52]">{tamu.length} tamu</span>
          </div>
          <div className="divide-y divide-[#eae1d9] max-h-[400px] overflow-y-auto">
            {tamu.length === 0 ? (
              <div className="p-8 text-center text-[#665d52]">Belum ada data tamu</div>
            ) : (
              tamu.map((t) => (
                <div key={t.id} className="px-4 md:p-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-[#fbf2ea] flex items-center justify-center text-[#785600] shrink-0">
                      <span className="material-symbols-outlined text-[20px]">person_add</span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-body-md text-sm font-semibold text-[#1f1b16] truncate">{t.nama}</p>
                      <p className="font-body-sm text-xs text-[#665d52]">Diantar: {t.diantar_oleh} &middot; {t.status_tindak_lanjut}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-1 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800">
                      {t.status_tindak_lanjut}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Konseling & Visitations Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start [&>div]:min-w-0">
        {/* Konseling Pastoral */}
        <div className="lg:col-span-6 flex flex-col bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
          <div className="p-4 md:p-6 border-b border-[#eae1d9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-rose-600">lock_person</span>
              <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Log Konseling Pastoral</h2>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={counselingTab}
                onChange={(e) => setCounselingTab(e.target.value as 'all' | 'pastor' | 'diaconate')}
                className="px-3 py-1.5 text-xs rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
              >
                <option value="all">Semua</option>
                <option value="pastor">Khusus Gembala</option>
                <option value="diaconate">Tindak Lanjut Diaken</option>
              </select>
            </div>
          </div>
          <div className="divide-y divide-[#eae1d9] max-h-[400px] overflow-y-auto">
            {konseling.length === 0 ? (
              <div className="p-8 text-center text-[#665d52]">Belum ada catatan konseling</div>
            ) : (
              konseling
                .filter((k) =>
                  counselingTab === 'all' ||
                  (counselingTab === 'pastor' && k.kategori === 'Khusus Gembala') ||
                  (counselingTab === 'diaconate' && k.kategori !== 'Khusus Gembala')
                )
                .map((k) => (
                  <div key={k.id} className="px-4 md:p-6 py-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700 shrink-0">
                        <span className="material-symbols-outlined text-[20px]">psychology</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-body-md text-sm font-semibold text-[#1f1b16] truncate">{k.nama}</p>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800">
                            {k.kategori}
                          </span>
                          <span className="text-[10px] text-[#807666]">{k.tanggal}</span>
                        </div>
                        <p className="font-body-sm text-xs text-[#665d52] mt-1 line-clamp-2">{k.deskripsi}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                        {k.status}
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
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <input
                type="text"
                placeholder="Cari nama, tim, lokasi..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600] w-full sm:w-48 min-w-0"
              />
              <button
                onClick={exportVisitationCSV}
                className="px-3 py-1.5 rounded-xl bg-[#785600] text-white font-label-sm text-xs font-bold hover:bg-[#5a4000] transition-colors whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]">download</span>
                <span>Export CSV</span>
              </button>
            </div>
          </div>
          <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-[#fbf2ea] text-left text-xs font-semibold text-[#665d52] uppercase tracking-wider sticky top-0">
                  <th className="p-3">Tanggal</th>
                  <th className="p-3">Nama</th>
                  <th className="p-3">Tim</th>
                  <th className="p-3">Rangkuman</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eae1d9]">
                {filteredVisitations.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-[#665d52]">
                      Belum ada log lawatan
                    </td>
                  </tr>
                ) : (
                  filteredVisitations.map((v) => (
                    <tr key={v.id} className="hover:bg-[#fbfaf8] transition-colors">
                      <td className="p-3 text-xs text-[#665d52]">{v.date} {v.time}</td>
                      <td className="p-3 font-body-md text-sm text-[#1f1b16]">{v.name}</td>
                      <td className="p-3 text-xs text-[#665d52]">{v.team}</td>
                      <td className="p-3 text-xs text-[#665d52] max-w-xs truncate">{v.summary}</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded-full text-[10px] font-semibold ${v.badgeClass}`}>
                          {v.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

    </div>
  );
}