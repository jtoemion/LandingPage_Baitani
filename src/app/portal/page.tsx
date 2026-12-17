'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePortalData } from '@/lib/portal/usePortalData';
import { usePortalAuth } from '@/context/PortalAuthContext';
import RoleDashboardSections from '@/components/portal/RoleDashboardSections';
import { Role } from '@/lib/portal/roles';
import { displayPrayerStatus } from '@/lib/portal/prayer-status';

interface StatsPayload {
  total_jemaat_terdata: number;
  kategorial_breakdown: Record<string, number>;
  last_updated: string;
}

function canReadStats(role: Role | undefined): boolean {
  if (!role) return false;
  return role === 'Gembala' || role === 'Sekretariat';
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

// Actual backend payload: Array<{ id, tanggal_ibadah, kelas_kategorial, nominal_rupiah:number, guru_pencatat, status_setor_bendahara, waktu_submit }>
interface PersembahanRow {
  id: string;
  tanggal_ibadah: string;
  kelas_kategorial: string;
  nominal_rupiah: number;
  guru_pencatat: string;
  status_setor_bendahara: string;
  waktu_submit: string;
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

// Actual backend payload: Array<{ nama_lengkap, kelas_kategorial, tanggal_lahir, ulang_tahun_ke, sisa_hari, no_hp }>
interface BirthdayItem {
  nama_lengkap: string;
  kelas_kategorial: string;
  tanggal_lahir: string;
  ulang_tahun_ke: number;
  sisa_hari: number;
  no_hp?: string;
}

// Computed stats for UI (derived from raw payloads above)
interface ComputedStats {
  totalJemaat: number;
  totalKelas: number;
  presensiHariIni: {
    tanggal: string;
    hadir: number;
    sakit: number;
    izin: number;
    alpa: number;
    total: number;
    persentase: number;
  };
  persembahan: {
    tanggal: string;
    total: number;
    kelasSetorPenuh: number;
    kasSekretariat: string;
  };
  doa: {
    total: number;
    privatGembala: number;
    terbuka: number;
  };
}

// Class card derived from presensi rows
interface ClassCard {
  code: string;
  name: string;
  present: number;
  target: number;
  ratio: string;
}

export default function PortalDashboardPage() {
  const [filterAge, setFilterAge] = useState<'all' | 'children'>('all');
  const [isDemo, setIsDemo] = useState(false);
  const { user } = usePortalAuth();

  // Fetch raw data from backend, only for the resources this role may read
  const role = user?.role;
  const mayReadStats = role === 'Gembala' || role === 'Sekretariat';
  const mayReadAttendance = mayReadStats || role === 'Guru';
  const mayReadPrayer = role === 'Gembala';

  const { data: statsPayload, isLoading: statsLoading, reload: reloadStats } = usePortalData<StatsPayload>('/api/portal/data/stats', mayReadStats);
  const { data: birthdays, isLoading: birthdaysLoading, reload: reloadBirthdays } = usePortalData<BirthdayItem[]>('/api/portal/data/birthdays?days=7', mayReadStats);
  const { data: presensiRows, isLoading: presensiLoading, reload: reloadPresensi } = usePortalData<PresensiRow[]>('/api/portal/data/presensi', mayReadAttendance);
  const { data: persembahanRows, isLoading: persembahanLoading, reload: reloadPersembahan } = usePortalData<PersembahanRow[]>('/api/portal/data/persembahan', mayReadAttendance);
  const { data: doaRows, isLoading: doaLoading, reload: reloadDoa } = usePortalData<DoaRow[]>('/api/portal/data/doa', mayReadPrayer);

  // Fetch demo flag
  useEffect(() => {
    fetch('/api/portal/data/meta', { credentials: 'same-origin', cache: 'no-store' })
      .then(r => r.json())
      .then(d => d.data?.demo && setIsDemo(true))
      .catch(() => {});
  }, []);

  const isSyncing = statsLoading || presensiLoading || birthdaysLoading || persembahanLoading || doaLoading;

  // Compute stats from raw payloads
  const computedStats = useMemo((): ComputedStats => {
    // Default values
    const result: ComputedStats = {
      totalJemaat: 0,
      totalKelas: 0,
      presensiHariIni: { tanggal: '', hadir: 0, sakit: 0, izin: 0, alpa: 0, total: 0, persentase: 0 },
      persembahan: { tanggal: '', total: 0, kelasSetorPenuh: 0, kasSekretariat: 'Rp 0' },
      doa: { total: 0, privatGembala: 0, terbuka: 0 },
    };

    // From /api/portal/data/stats
    if (statsPayload) {
      result.totalJemaat = statsPayload.total_jemaat_terdata ?? 0;
      result.totalKelas = Object.keys(statsPayload.kategorial_breakdown ?? {}).length;
    }

    // From presensi rows - compute for latest tanggal_ibadah
    if (presensiRows && presensiRows.length > 0) {
      // Find latest tanggal_ibadah
      const dates = [...new Set(presensiRows.map(r => r.tanggal_ibadah))].sort().reverse();
      const latestDate = dates[0];
      const todayRows = presensiRows.filter(r => r.tanggal_ibadah === latestDate);

      const hadir = todayRows.filter(r => r.status_kehadiran === 'Hadir').length;
      const sakit = todayRows.filter(r => r.status_kehadiran === 'Sakit').length;
      const izin = todayRows.filter(r => r.status_kehadiran === 'Izin').length;
      const alpa = todayRows.filter(r => r.status_kehadiran === 'Alpa').length;
      const total = hadir + sakit + izin + alpa;
      const persentase = total > 0 ? Math.min(100, Math.round((hadir / total) * 100)) : 0;

      result.presensiHariIni = { tanggal: latestDate, hadir, sakit, izin, alpa, total, persentase };
    }

    // From persembahan rows - sum nominal_rupiah for latest tanggal_ibadah (this week)
    if (persembahanRows && persembahanRows.length > 0) {
      const dates = [...new Set(persembahanRows.map(r => r.tanggal_ibadah))].sort().reverse();
      const latestDate = dates[0];
      const todayRows = persembahanRows.filter(r => r.tanggal_ibadah === latestDate);
      const total = todayRows.reduce((sum, r) => sum + (r.nominal_rupiah ?? 0), 0);
      const kelasSetorPenuh = [...new Set(
        todayRows
          .filter(r => r.status_setor_bendahara === 'Sudah Disetor')
          .map(r => r.kelas_kategorial)
      )].length;
      result.persembahan = {
        tanggal: latestDate,
        total,
        kelasSetorPenuh,
        kasSekretariat: new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(total),
      };
    }

    // From doa rows
    if (doaRows && doaRows.length > 0) {
      const total = doaRows.length;
      // kategori_doa values: "Khusus Gembala" = privatGembala, else terbuka
      const privatGembala = doaRows.filter(r => r.kategori_doa === 'Khusus Gembala').length;
      const terbuka = doaRows.filter(r => r.kategori_doa !== 'Khusus Gembala').length;
      result.doa = { total, privatGembala, terbuka };
    }

    return result;
  }, [statsPayload, presensiRows, persembahanRows, doaRows]);

  // syncStatus now uses real last_updated from stats payload
  const syncStatus = statsLoading
    ? 'Memuat...'
    : statsPayload
      ? `Data tersedia (${new Date(statsPayload.last_updated).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })})`
      : 'Data tidak tersedia';
  const syncTimestamp = statsPayload
    ? new Date(statsPayload.last_updated).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
    : '—';

  const handleSyncSheets = useCallback(async () => {
    await Promise.all([reloadStats(), reloadPresensi(), reloadPersembahan(), reloadDoa(), reloadBirthdays()]);
  }, [reloadStats, reloadPresensi, reloadPersembahan, reloadDoa, reloadBirthdays]);

  const filteredClassData = useMemo((): ClassCard[] => {
    if (!presensiRows || presensiRows.length === 0) return [];
    // Same date window as the presensi card: latest tanggal_ibadah only
    const latestDate = [...new Set(presensiRows.map((r) => r.tanggal_ibadah))].sort().reverse()[0];
    const todayRows = presensiRows.filter((r) => r.tanggal_ibadah === latestDate);

    const grouped = new Map<string, ClassCard>();
    for (const row of todayRows) {
      const existing = grouped.get(row.kelas_kategorial) || {
        code: row.kelas_kategorial,
        name: row.kelas_kategorial,
        present: 0,
        target: 0,
        ratio: '0%',
      };
      // Denominator = unique jemaat recorded for this class on this date
      if (row.status_kehadiran === 'Hadir') existing.present++;
      grouped.set(row.kelas_kategorial, existing);
    }
    for (const [key, val] of grouped) {
      const uniqueJemaat = new Set(
        todayRows.filter((r) => r.kelas_kategorial === key).map((r) => r.jemaat_id),
      ).size;
      val.target = uniqueJemaat;
      val.ratio = uniqueJemaat > 0
        ? `${Math.min(100, Math.round((val.present / uniqueJemaat) * 100))}% (${val.present}/${uniqueJemaat})`
        : '0% (0/0)';
    }
    let result = Array.from(grouped.values());
    if (filterAge === 'children') {
      // Compare against real class strings present in the data
      result = result.filter((c) => c.code === 'Anak-Anak');
    }
    return result;
  }, [presensiRows, filterAge]);

  // Render state handlers
  if (isSyncing) {
    return (
      <div className="flex flex-col w-full pb-16 space-y-6">
        <div className="relative overflow-hidden rounded-2xl bg-[#fbf2ea] p-6 md:p-8 shadow-xs border border-[#eae1d9] animate-pulse">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex flex-col gap-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white text-[#785600] font-label-sm text-xs font-bold w-fit shadow-xs border border-[#eae1d9]">
                <span className="material-symbols-outlined text-[16px]">dashboard</span>
                <span className="uppercase tracking-wider">Dasbor Eksekutif GBI Baitani</span>
              </div>
              <h1 className="font-headline-lg text-2xl md:text-3xl text-[#785600] font-bold tracking-tight">
                Ringkasan Kehidupan Jemaat &amp; Pelayanan
              </h1>
              <p className="font-body-md text-xs sm:text-sm text-[#665d52]">
                Sinkronisasi real-time dari Google Sheet — Presensi 11 Kelas, Persembahan, Doa Syafaat, Radar Ulang Tahun, &amp; Perhatian Pastoral
              </p>
            </div>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
              <button
                onClick={handleSyncSheets}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#785600] text-white font-label-md text-xs font-bold shadow-sm hover:bg-[#5a4000] disabled:opacity-60 disabled:cursor-not-allowed transition-all"
              >
                <span className="material-symbols-outlined text-[18px] animate-spin">refresh</span>
                <span>Menyinkronkan...</span>
              </button>
              <Link
                href="/portal/presensi"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#785600] font-label-md text-xs font-bold shadow-xs hover:bg-[#f6ece4] border border-[#d2c5b2] transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">visibility</span>
                <span>Lihat Detail Presensi</span>
              </Link>
              <Link
                href="/portal/pastoral"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#f6ece4] text-[#1f1b16] font-label-md text-xs font-semibold hover:bg-[#eae1d9] transition-all"
              >
                <span className="material-symbols-outlined text-[18px] text-[#785600]">volunteer_activism</span>
                <span>Pastoral Care</span>
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mt-6">
            <div className="lg:col-span-8 space-y-6 animate-pulse">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#eae1d9]"></div>
                  <div className="flex flex-col min-w-0">
                    <div className="h-2 w-24 bg-[#eae1d9] rounded"></div>
                    <div className="h-6 w-16 bg-[#eae1d9] rounded mt-0.5"></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="lg:col-span-4 flex flex-col gap-6 animate-pulse">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9]">
                <div className="h-4 w-48 bg-[#eae1d9] rounded mb-2"></div>
                <div className="h-32 bg-[#eae1d9] rounded"></div>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9]">
                <div className="h-4 w-48 bg-[#eae1d9] rounded mb-2"></div>
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-16 bg-[#eae1d9] rounded"></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // A role that may not read the dashboard totals still gets a working landing page.
  const statsForbidden =
    (user?.role === 'Guru' || user?.role === 'Jemaat') && !canReadStats(user?.role);

  if (statsForbidden) {
    return (
      <div className="flex flex-col w-full pb-16 space-y-6">
        <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9]">
          <h1 className="font-headline-md text-xl text-[#785600]">Dasbor peran Anda</h1>
          <p className="mt-2 font-body-sm text-sm text-[#665d52]">
            Gunakan menu yang tersedia untuk peran {user?.role}.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <Link href="/portal/roster" className="rounded-xl border border-[#eae1d9] bg-[#fbf2ea] p-4 min-h-[44px]">
              <span className="font-label-sm text-sm font-semibold text-[#1f1b16]">Roster Pelayanan</span>
              <span className="block text-xs text-[#665d52] mt-1">{user?.role === 'Guru' ? 'Jadwal dan konfirmasi tugas' : 'Jadwal pelayanan'}</span>
            </Link>
            {user?.role === 'Guru' && (
              <Link href="/portal/presensi" className="rounded-xl border border-[#eae1d9] bg-[#fbf2ea] p-4 min-h-[44px]">
                <span className="font-label-sm text-sm font-semibold text-[#1f1b16]">Presensi</span>
                <span className="block text-xs text-[#665d52] mt-1">Lihat presensi kelas</span>
              </Link>
            )}
            <Link href="/portal/kirim-doa" className="rounded-xl border border-[#eae1d9] bg-[#fbf2ea] p-4 min-h-[44px]">
              <span className="font-label-sm text-sm font-semibold text-[#1f1b16]">Kirim Doa</span>
              <span className="block text-xs text-[#665d52] mt-1">Kirim permohonan doa atas nama Anda</span>
            </Link>
          </div>
        </section>
        <RoleDashboardSections role={user?.role} />
      </div>
    );
  }

  // Error state
  if (!statsPayload && statsLoading === false) {
    return (
      <div className="flex flex-col w-full pb-16 space-y-6">
        <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9] flex flex-col items-center justify-center py-16">
          <span className="material-symbols-outlined text-[48px] text-[#807666]">error_outline</span>
          <p className="mt-4 font-body-sm text-sm text-[#665d52] text-center max-w-md">
            Gagal memuat data dasbor.
          </p>
          <button
            onClick={handleSyncSheets}
            className="mt-4 px-4 py-2 rounded-xl bg-[#785600] text-white font-label-sm text-xs font-bold hover:bg-[#5a4000] transition-colors"
          >
            Coba Lagi
          </button>
        </section>
      </div>
    );
  }

  const canReadStatsRole = canReadStats(user?.role);

  const classDataList = filteredClassData;
  const birthdaysList = birthdays || [];
  const doaDataList = doaRows || [];

  return (
    <div id="main-content" className="flex flex-col w-full pb-16 space-y-6">
      {/* Top Command & Hero Header */}
      <section className="relative overflow-hidden rounded-2xl bg-[#fbf2ea] p-6 md:p-8 shadow-xs border border-[#eae1d9]">
        <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[#ffdea5]/30 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex flex-col gap-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white text-[#785600] font-label-sm text-xs font-bold w-fit shadow-xs border border-[#eae1d9]">
              <span className="material-symbols-outlined text-[16px]">dashboard</span>
              <span className="uppercase tracking-wider">Dasbor Eksekutif GBI Baitani</span>
            </div>
            <h1 className="font-headline-lg text-2xl md:text-3xl text-[#785600] font-bold tracking-tight">
              Ringkasan Kehidupan Jemaat &amp; Pelayanan
            </h1>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
              <p className="font-body-md text-xs sm:text-sm text-[#665d52]">
                {isDemo ? 'Mode demo — data sintetis, bukan data jemaat sebenarnya' : 'Sinkronisasi real-time dari Google Sheet — Presensi 11 Kelas, Persembahan, Doa Syafaat, Radar Ulang Tahun, &amp; Perhatian Pastoral'}
              </p>
              {isDemo && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                  <span className="material-symbols-outlined text-[12px]">science</span>
                  <span>MODE DEMO</span>
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
            <button
              onClick={handleSyncSheets}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#785600] text-white font-label-md text-xs font-bold shadow-sm hover:bg-[#5a4000] disabled:opacity-60 disabled:cursor-not-allowed transition-all"
            >
              <span className={`material-symbols-outlined text-[18px] ${isSyncing ? 'animate-spin' : ''}`}>
                {isSyncing ? 'refresh' : 'sync'}
              </span>
              <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}</span>
            </button>
            <Link
              href="/portal/presensi"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#785600] font-label-md text-xs font-bold shadow-xs hover:bg-[#f6ece4] border border-[#d2c5b2] transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">visibility</span>
              <span>Lihat Detail Presensi</span>
            </Link>
            <Link
              href="/portal/pastoral"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#f6ece4] text-[#1f1b16] font-label-md text-xs font-semibold hover:bg-[#eae1d9] transition-all"
            >
              <span className="material-symbols-outlined text-[18px] text-[#785600]">volunteer_activism</span>
              <span>Pastoral Care</span>
            </Link>
          </div>
        </div>

        {/* Live Sync Status Ribbon */}
        <div className="relative z-10 mt-6 pt-5 bg-white/80 -mx-6 -mb-6 p-6 rounded-b-2xl border-t border-[#eae1d9] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`w-2.5 h-2.5 rounded-full ${isSyncing ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
            <span className="font-label-sm text-xs text-[#4e4637]">
              {syncStatus} &nbsp;·&nbsp; Terakhir: <span className="font-mono text-[#1f1b16]">{syncTimestamp}</span>
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs text-[#665d52] font-medium">
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-[#785600]">groups</span>
              <span>{canReadStatsRole ? computedStats.totalJemaat : 'Tidak tersedia untuk peran ini'} Jemaat Terdaftar</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-[#785600]">school</span>
              <span>{canReadStatsRole ? computedStats.totalKelas : 'Tidak tersedia untuk peran ini'} Kelas Kategorial</span>
            </span>
          </div>
        </div>
      </section>

      {/* Metric Grid: 4 Key Indicators */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Presensi Hari Ini */}
        <div className="relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm border border-[#eae1d9] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-xs text-[#665d52] font-medium">{canReadStatsRole ? 'Presensi Ibadah' : 'Tidak tersedia untuk peran ini'}</span>
              <span className="text-[12px] text-[#807666] mt-0.5">{canReadStatsRole ? `Periode: ${computedStats.presensiHariIni.tanggal || 'belum ada data'} · ${computedStats.presensiHariIni.total} catatan` : ''}</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#fbf2ea] flex items-center justify-center text-[#785600]">
              <span className="material-symbols-outlined text-[20px]">how_to_reg</span>
            </div>
          </div>
          {canReadStatsRole && (
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-[#1f1b16]">{computedStats.presensiHariIni.hadir}</span>
              <span className="text-lg font-semibold text-emerald-700">
                Hadir ({computedStats.presensiHariIni.persentase}% · {computedStats.presensiHariIni.hadir}/{computedStats.presensiHariIni.total})
              </span>
            </div>
          )}
          {canReadStatsRole && (
            <div className="mt-3 pt-3 border-t border-[#eae1d9] flex items-center justify-between">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-semibold bg-emerald-100 text-emerald-800">
                <span className="material-symbols-outlined text-[12px]">check_circle</span>
                <span>Sakit: {computedStats.presensiHariIni.sakit}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-semibold bg-amber-100 text-amber-800">
                <span className="material-symbols-outlined text-[12px]">event_busy</span>
                <span>Izin: {computedStats.presensiHariIni.izin}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-semibold bg-rose-100 text-rose-800">
                <span className="material-symbols-outlined text-[12px]">person_off</span>
                <span>Alpa: {computedStats.presensiHariIni.alpa}</span>
              </span>
            </div>
          )}
          {(!canReadStatsRole) && (
            <div className="mt-3 pt-3 border-t border-[#eae1d9] flex items-center justify-between text-xs text-[#665d52]">
              <span>Tidak tersedia untuk peran ini</span>
            </div>
          )}
        </div>

        {/* Card 2: Persembahan & Kas */}
        <div className="relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm border border-[#eae1d9] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-xs text-[#665d52] font-medium">{canReadStatsRole ? 'Persembahan & Kas Sekretariat' : 'Tidak tersedia untuk peran ini'}</span>
              {canReadStatsRole && (
                <span className="text-[12px] text-[#807666] mt-0.5">Periode: {computedStats.persembahan.tanggal || 'belum ada data'}</span>
              )}
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#f6ece4] flex items-center justify-center text-[#785600]">
              <span className="material-symbols-outlined text-[20px]">attach_money</span>
            </div>
          </div>
          {canReadStatsRole && (
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-[#1f1b16]">{computedStats.persembahan.total.toLocaleString('id-ID')}</span>
              <span className="text-lg font-semibold text-[#785600]">Total Rupiah</span>
            </div>
          )}
          {canReadStatsRole && (
            <div className="mt-3 pt-3 border-t border-[#eae1d9] flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 text-[#4e4637]">
                <span className="material-symbols-outlined text-[14px] text-[#785600]">school</span>
                <span>{computedStats.persembahan.kelasSetorPenuh} Kelas Setor Penuh</span>
              </span>
              <span className="font-mono text-[#1f1b16] font-semibold">{computedStats.persembahan.kasSekretariat}</span>
            </div>
          )}
          {(!canReadStatsRole) && (
            <div className="mt-3 pt-3 border-t border-[#eae1d9] flex items-center justify-between text-xs text-[#665d52]">
              <span>Tidak tersedia untuk peran ini</span>
            </div>
          )}
        </div>

        {/* Card 3: Pokok Doa Syafaat */}
        <div className="relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm border border-[#eae1d9] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-xs text-[#665d52] font-medium">{canReadStatsRole ? 'Pokok Doa Syafaat' : 'Tidak tersedia untuk peran ini'}</span>
              {canReadStatsRole && (
                <span className="text-[12px] text-[#807666] mt-0.5">Periode: seluruh data doa tersimpan</span>
              )}
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#ffdea5]/50 flex items-center justify-center text-[#785600]">
              <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
            </div>
          </div>
          {canReadStatsRole && (
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-[#1f1b16]">{computedStats.doa.total}</span>
              <span className="text-lg font-semibold text-[#785600]">Total Permohonan</span>
            </div>
          )}
          {canReadStatsRole && (
            <div className="mt-3 pt-3 border-t border-[#eae1d9] flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-semibold bg-rose-100 text-rose-800">
                <span className="material-symbols-outlined text-[12px]">lock</span>
                <span>Privat Gembala: {computedStats.doa.privatGembala}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-semibold bg-emerald-100 text-emerald-800">
                <span className="material-symbols-outlined text-[12px]">public</span>
                <span>Terbuka: {computedStats.doa.terbuka}</span>
              </span>
            </div>
          )}
          {(!canReadStatsRole) && (
            <div className="mt-3 pt-3 border-t border-[#eae1d9] flex items-center justify-between text-xs text-[#665d52]">
              <span>Tidak tersedia untuk peran ini</span>
            </div>
          )}
        </div>

        {/* Card 4: Radar Ulang Tahun 7 Hari */}
        <div className="relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm border border-[#eae1d9] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-xs text-[#665d52] font-medium">Radar Ulang Tahun 7 Hari</span>
              <span className="text-[12px] text-[#807666] mt-0.5">Siap Kirim WhatsApp Otomatis</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#ffdea5]/50 flex items-center justify-center text-[#785600]">
              <span className="material-symbols-outlined text-[20px]">celebration</span>
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-[#1f1b16]">{birthdaysList.length}</span>
            <span className="text-lg font-semibold text-[#785600]">Jemaat Berulang Tahun</span>
          </div>
          <div className="mt-3 pt-3 border-t border-[#eae1d9] flex items-center justify-between text-xs">
            {birthdaysList.slice(0, 3).map((b) => (
              <span key={b.nama_lengkap + b.tanggal_lahir} className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-semibold bg-[#ffdea5]/50 text-[#785600]">
                <span className="material-symbols-outlined text-[12px]">person</span>
                <span>{b.nama_lengkap} ({b.sisa_hari} hari)</span>
              </span>
            ))}
            {birthdaysList.length === 0 && (
              <span className="text-[12px] text-[#807666]">Tidak ada ulang tahun minggu ini</span>
            )}
          </div>
        </div>
      </section>

      {/* Class Attendance Grid */}
      <section className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
        <div className="p-4 md:p-6 border-b border-[#eae1d9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[#785600]">groups</span>
            <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">
              Presensi per Kelas — {computedStats.presensiHariIni.tanggal || 'belum ada data'}
            </h2>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs text-[#665d52] shrink-0">Filter:</span>
            <select
              value={filterAge}
              onChange={(e) => setFilterAge(e.target.value as 'all' | 'children')}
              className="min-w-0 max-w-full px-2 py-1 text-xs rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
            >
              <option value="all">Semua Kelas</option>
              <option value="children">Anak-Anak</option>
            </select>
          </div>
        </div>
        <div className="divide-y divide-[#eae1d9]">
          {classDataList.length === 0 ? (
            <div className="p-8 text-center text-[#665d52]">Belum ada data presensi</div>
          ) : (
            classDataList.map((c) => (
              <div key={c.code} className="px-4 md:p-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-[#fbf2ea] flex items-center justify-center text-[#785600] shrink-0">
                    <span className="material-symbols-outlined text-[20px]">school</span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-body-md text-sm font-semibold text-[#1f1b16] break-words">{c.name}</p>
                    <p className="font-body-sm text-xs text-[#665d52]">{c.code} · Tercatat: {c.target} jemaat pada {computedStats.presensiHariIni.tanggal}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-right sm:ml-4">
                  <div className="flex flex-col items-end">
                    <span className="text-xl font-bold text-[#1f1b16]">{c.present}</span>
                    <span className="text-[12px] text-[#807666]">{c.ratio} Hadir</span>
                  </div>
                  <Link
                    href="/portal/presensi"
                    className="px-4 py-2.5 rounded-xl bg-[#785600] text-white font-label-sm text-xs font-bold hover:bg-[#5a4000] transition-colors whitespace-nowrap min-h-[44px] min-w-[44px] flex items-center justify-center"
                  >
                    Detail
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Upcoming Birthdays List */}
      <section className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
        <div className="p-4 md:p-6 border-b border-[#eae1d9] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[#785600]">celebration</span>
            <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Ulang Tahun Mendatang (7 Hari)</h2>
          </div>
          <span className="text-xs text-[#665d52]">{birthdaysList.length} jemaat</span>
        </div>
        <div className="divide-y divide-[#eae1d9]">
          {birthdaysList.length === 0 ? (
            <div className="p-8 text-center text-[#665d52]">Tidak ada ulang tahun dalam 7 hari ke depan</div>
          ) : (
            birthdaysList.map((b) => (
              <div key={b.nama_lengkap + b.tanggal_lahir} className="px-4 md:p-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-[#ffdea5]/50 flex items-center justify-center text-[#785600] shrink-0">
                    <span className="material-symbols-outlined text-[20px]">cake</span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-body-md text-sm font-semibold text-[#1f1b16] break-words">{b.nama_lengkap}</p>
                    <p className="font-body-sm text-xs text-[#665d52]">{b.kelas_kategorial} · {b.ulang_tahun_ke} thn · {b.sisa_hari} hari lagi ({b.tanggal_lahir})</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {b.no_hp ? (
                    <a
                      href={`https://wa.me/${b.no_hp.replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(`Selamat ulang tahun ke-${b.ulang_tahun_ke}, ${b.nama_lengkap}! Tuhan Yesus memberkati.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-[#fbf2ea] text-[#785600] font-label-sm text-xs font-bold hover:bg-[#f6ece4] border border-[#d2c5b2] transition-all whitespace-nowrap min-h-[44px] min-w-[44px] flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[16px]">chat</span>
                      <span>WhatsApp</span>
                    </a>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Doa Syafaat List */}
      <section className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
        <div className="p-4 md:p-6 border-b border-[#eae1d9] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[#785600]">auto_awesome</span>
            <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Pokok Doa Syafaat</h2>
          </div>
          <span className="text-xs text-[#665d52]">{doaDataList.length} permohonan</span>
        </div>
        <div className="divide-y divide-[#eae1d9]">
          {doaDataList.length === 0 ? (
            <div className="p-8 text-center text-[#665d52]">Belum ada permohonan doa</div>
          ) : (
            doaDataList.map((d) => (
              <div key={d.id} className="px-4 md:p-6 py-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${d.kategori_doa === 'Khusus Gembala' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    <span className="material-symbols-outlined text-[20px]">{d.kategori_doa === 'Khusus Gembala' ? 'lock' : 'public'}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-body-md text-sm font-semibold text-[#1f1b16] break-words">{d.nama_pemohon}</p>
                      <span className={`px-2 py-0.5 rounded-full text-[12px] font-semibold ${d.kategori_doa === 'Khusus Gembala' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
                        {d.kategori_doa}
                      </span>
                      <span className="text-[12px] text-[#807666]">{d.tanggal_submit}</span>
                    </div>
                    <p className="font-body-sm text-xs text-[#665d52] mt-1 break-words">{d.isi_doa}</p>
                  </div>
                </div>
                {d.status_terjawab && (
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded-full text-[12px] font-semibold ${displayPrayerStatus(d.status_terjawab) === 'answered' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {d.status_terjawab}
                    </span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}