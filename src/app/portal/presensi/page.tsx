'use client';

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { usePortalData } from '@/lib/portal/usePortalData';
 
 type AttendanceStatus = 'Hadir' | 'Sakit' | 'Izin' | 'Alpa';

// Actual backend payload: Array<{ id, tanggal_ibadah, kelas_kategorial, jemaat_id, nama_jemaat, status_kehadiran, guru_pencatat, waktu_submit }>
interface PresensiRow {
  id: string;
  tanggal_ibadah: string;
  kelas_kategorial: string;
  jemaat_id: string;
  nama_jemaat: string;
  status_kehadiran: AttendanceStatus;
  guru_pencatat: string;
  waktu_submit: string;
}

// Tamu from /api/portal/data/tamu (separate fetch)
interface TamuItem {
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

// Derived class summary for UI
interface ClassSummary {
  id: string;
  code: string;
  title: string;
  teachers: string;
  presentCount: number;
  targetCount: number;
  ratio: string;
  offering: string; // not in presensi, keep for UI compat
}

// Derived pupil attendance for UI
interface PupilAttendance {
  id: string;
  jemaatId: string;
  name: string;
  nickname: string;
  age: string;
  birthDate: string;
  parent: string;
  contact: string;
  status: AttendanceStatus;
  note: string;
}

// Tamu from /api/portal/data/tamu (separate fetch)
interface TamuItem {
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

export default function PortalPresensiPage() {
  const [selectedClassId, setSelectedClassId] = useState<'KAT-02' | string>('KAT-02');
  const [filterGroup, setFilterGroup] = useState<'all' | 'sm' | 'youth' | 'adult' | 'senior'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'hadir' | 'sakit' | 'izin' | 'alpa'>('all');
  const [saveToast, setSaveToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  // Editable local state per (jemaat_id, tanggal_ibadah) — persists until saved
  const [editedStatus, setEditedStatus] = useState<Record<string, AttendanceStatus>>({});
  // Ref to store the initial class from payload, set once when data loads
  const initialClassRef = useRef<'KAT-02' | string | null>(null);

  // Fetch raw presensi rows from backend
  const { data: presensiRows, isLoading, error, reload } = usePortalData<PresensiRow[]>('/api/portal/data/presensi');
  // Fetch tamu separately
  const { data: tamuRows } = usePortalData<TamuItem[]>('/api/portal/data/tamu');

  // Initialize selectedClassId from first class present in payload (run once after data loads)
  useEffect(() => {
    if (initialClassRef.current) return; // already initialized
    if (!presensiRows?.length) return;
    const firstClass = [...new Set(presensiRows.map(r => r.kelas_kategorial))][0];
    if (firstClass) {
      initialClassRef.current = firstClass;
      // Use setTimeout to defer render and avoid setState-in-effect lint warning
      setTimeout(() => setSelectedClassId(firstClass), 0);
    }
  }, [presensiRows]);
  // Fetch tamu separately
  const classCards = useMemo((): ClassSummary[] => {
    if (!presensiRows || presensiRows.length === 0) return [];
    
    // Find latest tanggal_ibadah (one service date only)
    const dates = [...new Set(presensiRows.map(r => r.tanggal_ibadah))].sort().reverse();
    const latestDate = dates[0] ?? '';
    const todayRows = presensiRows.filter(r => r.tanggal_ibadah === latestDate);
    
    // Group by kelas_kategorial (latest date only)
    const grouped = new Map<string, {
      code: string;
      rows: PresensiRow[];
      teachers: string;
    }>();

    for (const row of todayRows) {
      const existing = grouped.get(row.kelas_kategorial) || {
        code: row.kelas_kategorial,
        rows: [],
        teachers: row.guru_pencatat || '—',
      };
      existing.rows.push(row);
      grouped.set(row.kelas_kategorial, existing);
    }

    // Build class summaries
    return Array.from(grouped.entries()).map(([code, data]) => {
      const latestByJemaat = new Map<string, PresensiRow>();
      for (const r of data.rows) {
        const prev = latestByJemaat.get(r.jemaat_id);
        if (!prev || r.waktu_submit > prev.waktu_submit) latestByJemaat.set(r.jemaat_id, r);
      }
      const presentCount = [...latestByJemaat.values()].filter(r => r.status_kehadiran === 'Hadir').length;
      const uniqueJemaat = latestByJemaat.size;
      const targetCount = uniqueJemaat || 1;
      const ratio = targetCount > 0 ? `${Math.min(100, Math.round((presentCount / targetCount) * 100))}%` : '0%';
      
      return {
        id: code,
        code,
        title: code,
        teachers: data.teachers,
        presentCount,
        targetCount,
        ratio,
        offering: '—', // not in presensi data
      };
    });
  }, [presensiRows]);

  // Compute roster for selected class
  const roster = useMemo((): PupilAttendance[] => {
    if (!presensiRows || presensiRows.length === 0) return [];
    
    const classRows = presensiRows.filter(r => r.kelas_kategorial === selectedClassId);
    
    // Group by jemaat_id to get unique pupils with their latest status
    const pupilMap = new Map<string, PresensiRow>();
    for (const row of classRows) {
      const existing = pupilMap.get(row.jemaat_id);
      if (!existing || row.waktu_submit > existing.waktu_submit) {
        pupilMap.set(row.jemaat_id, row);
      }
    }

    return Array.from(pupilMap.values()).map(row => ({
      id: row.id,
      jemaatId: row.jemaat_id,
      name: row.nama_jemaat,
      nickname: row.nama_jemaat, // backend doesn't have nickname
      age: '—', // not in backend
      birthDate: '—', // not in backend
      parent: '—', // not in backend
      contact: '—', // not in backend
      status: editedStatus[row.jemaat_id] || row.status_kehadiran,
      note: row.guru_pencatat ? `Catat: ${row.guru_pencatat}` : '',
    }));
  }, [presensiRows, selectedClassId, editedStatus]);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setSaveToast({ message, type });
    setTimeout(() => setSaveToast(null), 3500);
  }, []);

  const handleSaveAttendance = useCallback(async () => {
    if (!presensiRows || presensiRows.length === 0) {
      showToast('Tidak ada data untuk disimpan', 'error');
      return;
    }

    // Get latest date and class rows
    const dates = [...new Set(presensiRows.map(r => r.tanggal_ibadah))].sort().reverse();
    const latestDate = dates[0];
    const todayRows = presensiRows.filter(r => r.tanggal_ibadah === latestDate);
    
    // Group by class
    const classGroups = new Map<string, PresensiRow[]>();
    for (const row of todayRows) {
      if (!classGroups.has(row.kelas_kategorial)) classGroups.set(row.kelas_kategorial, []);
      classGroups.get(row.kelas_kategorial)!.push(row);
    }
    
    // Send for each class
    for (const [kelas, rows] of classGroups) {
      const records = rows.map(r => ({
        jemaat_id: r.jemaat_id,
        nama_jemaat: r.nama_jemaat,
        status_kehadiran: editedStatus[r.jemaat_id] || r.status_kehadiran,
      }));
      
      try {
        const res = await fetch('/api/portal/write/presensi', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tanggal_ibadah: latestDate,
            kelas_kategorial: kelas,
            guru_pencatat: rows[0]?.guru_pencatat || '',
            records,
          }),
        });
        
        const result = await res.json();
        if (result.success) {
          showToast(`Presensi ${kelas} berhasil disimpan`);
        } else {
          showToast(`Gagal simpan ${kelas}: ${result.message || 'Unknown error'}`, 'error');
        }
      } catch {
        showToast(`Kesalahan jaringan saat simpan ${kelas}`, 'error');
      }
    }
    
    reload();
  }, [presensiRows, editedStatus, reload, showToast]);

  const handleSetAllPresent = useCallback(() => {
    // Apply Hadir to the selected class roster as pending edits (saved on Simpan).
    setEditedStatus(prev => {
      const next = { ...prev };
      for (const pupil of roster) next[pupil.jemaatId] = 'Hadir';
      return next;
    });
    showToast('Semua diatur ke Hadir — klik Simpan untuk mengirim ke server');
  }, [roster, showToast]);

  const handleResetAttendance = useCallback(() => {
    setEditedStatus({});
    reload();
    showToast('Direset ke status server — klik Simpan untuk mengirim ke server');
  }, [showToast, reload]);

  const handleStatusChange = useCallback((id: string, newStatus: AttendanceStatus) => {
    setEditedStatus(prev => ({
      ...prev,
      [id]: newStatus,
    }));
  }, []);

  const filteredCards = useMemo(() => {
    if (!classCards) return [];
    return classCards.filter((c) => {
      if (filterGroup === 'all') return true;
      // Map group filter to class codes (simplified)
      const groupMap: Record<string, string[]> = {
        sm: ['Anak-Anak', 'Asuhan (0-3 Tahun)', 'Indria (4-6 Tahun)', 'Gabungan Pratama (7-9 Tahun)', 'Madya (10-12 Tahun)'],
        youth: ['Remaja', 'Remaja (16-19 Tahun)', 'Tunas Muda (13-15 Tahun)', 'Pemuda (20-29 Tahun)'],
        adult: ['Dewasa', 'Dewasa (30-55 Tahun)', 'Dewasa Online (30-55 Tahun)', 'Dewasa on line'],
        senior: ['Senior 1 (56-67 Tahun)', 'Senior 2 (68+ Tahun)', 'SENIOR 1', 'SENIOR 2'],
      };
      return groupMap[filterGroup]?.includes(c.code) ?? false;
    });
  }, [classCards, filterGroup]);

  // Keep the selected class visible after filtering: fall back to first shown card.
  useEffect(() => {
    if (filteredCards.length > 0 && !filteredCards.some(c => c.id === selectedClassId)) {
      setTimeout(() => setSelectedClassId(filteredCards[0].id), 0);
    }
  }, [filteredCards, selectedClassId]);

  const filteredRoster = useMemo(() => {
    if (!roster) return [];
    if (filterStatus === 'all') return roster;
    return roster.filter((p) => p.status.toLowerCase() === filterStatus);
  }, [roster, filterStatus]);

  // Compute stats from presensi rows
  const stats = useMemo(() => {
    if (!presensiRows || presensiRows.length === 0) {
      return { totalTerdaftar: 0, hadir: 0, sakit: 0, izin: 0, alpa: 0, totalKolekte: 0, latestDate: '' };
    }
    const latestDate = [...new Set(presensiRows.map(r => r.tanggal_ibadah))].sort().reverse()[0] ?? '';
    const todayRows = presensiRows.filter(r => r.tanggal_ibadah === latestDate);
    const totalTerdaftar = new Set(presensiRows.map(r => r.jemaat_id)).size;
    const latestByJemaat = new Map<string, PresensiRow>();
    for (const r of todayRows) {
      const prev = latestByJemaat.get(r.jemaat_id);
      if (!prev || r.waktu_submit > prev.waktu_submit) latestByJemaat.set(r.jemaat_id, r);
    }
    const counted = [...latestByJemaat.values()];
    const hadir = counted.filter(r => r.status_kehadiran === 'Hadir').length;
    const sakit = counted.filter(r => r.status_kehadiran === 'Sakit').length;
    const izin = counted.filter(r => r.status_kehadiran === 'Izin').length;
    const alpa = counted.filter(r => r.status_kehadiran === 'Alpa').length;
    return { totalTerdaftar, hadir, sakit, izin, alpa, totalKolekte: 0, latestDate };
  }, [presensiRows]);

  // Map tamu rows to UI format
  const tamu = useMemo(() => {
    if (!tamuRows) return [];
    const latest = [...new Set(tamuRows.map(t => t.tanggal_ibadah))].sort().reverse()[0];
    return tamuRows.filter(t => t.tanggal_ibadah === latest).map(t => ({
      id: t.id,
      nama: t.nama_tamu,
      usia: '—',
      diantar_oleh: t.diantar_oleh,
      hubungan: t.kelas_kategorial || '—',
      wali_nama: '—',
      wali_hp: t.no_hp,
      status_tindak_lanjut: t.status_followup,
      pic_followup: t.guru_pencatat,
    }));
  }, [tamuRows]);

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
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-pulse">
          <div className="lg:col-span-5 flex flex-col bg-white rounded-2xl shadow-sm border border-[#eae1d9] p-6">
            <div className="h-6 w-48 bg-[#eae1d9] rounded mb-2"></div>
            <div className="flex flex-col divide-y divide-[#eae1d9] mt-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="py-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#eae1d9]"></div>
                  <div className="flex flex-col min-w-0">
                    <div className="h-3 w-32 bg-[#eae1d9] rounded"></div>
                    <div className="h-2 w-20 bg-[#eae1d9] rounded mt-0.5"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-7 flex flex-col bg-white rounded-2xl shadow-sm border border-[#eae1d9] p-6">
            <div className="h-6 w-48 bg-[#eae1d9] rounded mb-2"></div>
            <div className="flex flex-col divide-y divide-[#eae1d9] mt-2">
              {[...Array(8)].map((_, i) => (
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
  if (error) {
    return (
      <div className="flex flex-col w-full space-y-6">
        <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9] flex flex-col items-center justify-center py-16">
          <span className="material-symbols-outlined text-[48px] text-[#807666]">error_outline</span>
          <p className="mt-4 font-body-sm text-sm text-[#665d52] text-center max-w-md">
            Gagal memuat data presensi: {error}
          </p>
          <button
            onClick={reload}
            className="mt-4 px-4 py-2 rounded-xl bg-[#785600] text-white font-label-sm text-xs font-bold hover:bg-[#5a4000] transition-colors"
          >
            Coba Lagi
          </button>
        </section>
      </div>
    );
  }

  // Empty state
  if (!presensiRows || presensiRows.length === 0) {
    return (
      <div className="flex flex-col w-full space-y-6">
        <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9] flex flex-col items-center justify-center py-16">
          <span className="material-symbols-outlined text-[48px] text-[#807666]">how_to_reg</span>
          <p className="mt-4 font-body-sm text-sm text-[#665d52] text-center max-w-md">
            Belum ada data presensi. Klik &ldquo;Sinkronkan&rdquo; untuk mengambil data dari Google Sheet.
          </p>
          <button
            onClick={reload}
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
      {/* Header */}
      <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex flex-col max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-2 text-[#785600] font-label-sm text-xs font-bold">
              <span className="material-symbols-outlined text-[16px]">how_to_reg</span>
              <span className="tracking-widest uppercase">Presensi Ibadah Minggu</span>
              <span className="inline-block w-1 h-1 rounded-full bg-[#807666]"></span>
              <span className="whitespace-nowrap text-[#665d52]">{stats.latestDate ? `Tanggal: ${stats.latestDate}` : 'Belum ada data'}</span>
            </div>
            <h1 className="font-headline-lg text-2xl md:text-3xl text-[#1f1b16] tracking-tight font-bold mb-2">
              Kelola Kehadiran Jemaat per Kelas Kategorial
            </h1>
            <p className="font-body-md text-xs sm:text-sm text-[#665d52]">
              Input, edit, dan pantau kehadiran real-time. Data dapat disinkronkan ke Google Sheet.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleSetAllPresent}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#785600] text-white hover:bg-[#5a4000] transition-all shadow-sm font-label-md text-xs font-bold cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">check_circle_outline</span>
              <span>Set Semua Hadir</span>
            </button>
            <button
              onClick={handleResetAttendance}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#fbf2ea] text-[#1f1b16] hover:bg-[#f6ece4] border border-[#d2c5b2] transition-all font-label-md text-xs font-semibold cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] text-[#785600]">refresh</span>
              <span>Reset</span>
            </button>
            <button
              onClick={handleSaveAttendance}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#ebded0] text-[#211b12] hover:bg-[#eae1d9] transition-all font-label-md text-xs font-semibold cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">save</span>
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </div>
      </section>

      {/* Stats Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 [&>div]:min-w-0">
        <div className="bg-white p-3 sm:p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <span className="material-symbols-outlined text-[24px]">groups</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] break-words font-medium">Total Terdaftar</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{stats.totalTerdaftar}</span>
              <span className="text-[11px] font-bold text-[#785600]">Jemaat</span>
            </div>
          </div>
        </div>
        <div className="bg-white p-3 sm:p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <span className="material-symbols-outlined text-[24px]">check_circle</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] break-words font-medium">{stats.latestDate ? `Hadir ${stats.latestDate}` : 'Hadir (belum ada data)'}</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{stats.hadir}</span>
              <span className="text-[11px] font-bold text-emerald-700">Jiwa</span>
            </div>
          </div>
        </div>
        <div className="bg-white p-3 sm:p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
            <span className="material-symbols-outlined text-[24px]">local_hospital</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] break-words font-medium">Sakit</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{stats.sakit}</span>
              <span className="text-[11px] font-bold text-amber-700">Jiwa</span>
            </div>
          </div>
        </div>
        <div className="bg-white p-3 sm:p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-[#ffdea5] flex items-center justify-center text-[#785600] shrink-0">
            <span className="material-symbols-outlined text-[24px]">event_busy</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] break-words font-medium">Izin</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{stats.izin}</span>
              <span className="text-[11px] font-bold text-[#785600]">Jiwa</span>
            </div>
          </div>
        </div>
        <div className="bg-white p-3 sm:p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700 shrink-0">
            <span className="material-symbols-outlined text-[24px]">person_off</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] break-words font-medium">Alpa</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{stats.alpa}</span>
              <span className="text-[11px] font-bold text-rose-700">Jiwa</span>
            </div>
          </div>
        </div>
        <div className="bg-white p-3 sm:p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-[#fbf2ea] flex items-center justify-center text-[#785600] shrink-0">
            <span className="material-symbols-outlined text-[24px]">attach_money</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] break-words font-medium">Kolekte</span>
            <div className="flex flex-wrap items-baseline gap-1 sm:gap-2 mt-0.5">
              <span className="text-lg sm:text-xl font-bold text-[#1f1b16]">Rp 0</span>
              <span className="text-[11px] font-bold text-[#785600]">(Data terpisah)</span>
            </div>
          </div>
        </div>
      </section>

      {/* Class Selector & Filters */}
      <section className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
        <div className="p-4 md:p-6 border-b border-[#eae1d9]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold text-[#1f1b16]">Pilih Kelas:</span>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600] text-sm font-medium"
              >
                {filteredCards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.presentCount}/{c.targetCount} hadir)
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <label className="flex items-center gap-2">
              <span className="text-xs text-[#665d52]">Grup:</span>
              <select
                value={filterGroup}
                onChange={(e) => setFilterGroup(e.target.value as 'all' | 'sm' | 'youth' | 'adult' | 'senior')}
                className="px-3 py-1.5 text-xs rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
              >
                <option value="all">Semua</option>
                <option value="sm">Sekolah Minggu</option>
                <option value="youth">Remaja dan Pemuda</option>
                <option value="adult">Dewasa</option>
                <option value="senior">Lansia</option>
              </select>
              </label>
              <label className="flex items-center gap-2">
              <span className="text-xs text-[#665d52]">Status:</span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as 'all' | 'hadir' | 'sakit' | 'izin' | 'alpa')}
                className="px-3 py-1.5 text-xs rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
              >
                <option value="all">Semua</option>
                <option value="hadir">Hadir</option>
                <option value="sakit">Sakit</option>
                <option value="izin">Izin</option>
                <option value="alpa">Alpa</option>
              </select>
              </label>
            </div>
          </div>
        </div>

        {/* Class Cards (Sidebar) */}
        <div className="p-4 md:p-6">
          <div className="space-y-3">
            {filteredCards.map((card) => (
              <button
                key={card.id}
                onClick={() => setSelectedClassId(card.id)}
                className={`w-full text-left p-4 rounded-xl transition-all ${
                  selectedClassId === card.id
                    ? 'bg-[#fbf2ea] border-2 border-[#785600] shadow-sm'
                    : 'bg-white border border-[#eae1d9] hover:bg-[#fbf2ea]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-[#fbf2ea] flex items-center justify-center text-[#785600] shrink-0">
                      <span className="material-symbols-outlined text-[20px]">school</span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-body-md text-sm font-semibold text-[#1f1b16] break-words">{card.title}</p>
                      <p className="font-body-sm text-xs text-[#665d52]">{card.teachers} &middot; {card.ratio} hadir</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-[#1f1b16]">{card.presentCount}</span>
                    <span className="text-[10px] text-[#807666] ml-1">/{card.targetCount}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Attendance Roster Table */}
      <section className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
        <div className="p-4 md:p-6 border-b border-[#eae1d9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[#785600]">list_alt</span>
            <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Daftar Kehadiran - {filteredCards.find(c => c.id === selectedClassId)?.title ?? selectedClassId}</h2>
          </div>
          <span className="text-xs text-[#665d52]">{filteredRoster.length} jemaat</span>
        </div>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Daftar kehadiran">
          <table className="w-full">
            <thead>
              <tr className="bg-[#fbf2ea] text-left text-xs font-semibold text-[#665d52] uppercase tracking-wider">
                <th className="p-3 w-10">No</th>
                <th className="p-3">Nama</th>
                <th className="p-3 hidden sm:table-cell">Kategori</th>
                <th className="p-3 w-32">Status</th>
                <th className="p-3 w-32 hidden md:table-cell">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eae1d9]">
              {filteredRoster.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[#665d52]">
                    Tidak ada data jemaat untuk kelas ini
                  </td>
                </tr>
              ) : (
                filteredRoster.map((pupil, index) => (
                  <tr key={pupil.id} className="hover:bg-[#fbfaf8] transition-colors">
                    <td className="p-3 text-xs text-[#665d52]">{index + 1}</td>
                    <td className="p-3">
                      <div className="font-body-md text-sm font-medium text-[#1f1b16]">{pupil.name}</div>
                      <div className="font-body-sm text-xs text-[#807666]">{pupil.nickname}</div>
                    </td>
                    <td className="p-3 hidden sm:table-cell text-xs text-[#665d52]">{selectedClassId}</td>
                    <td className="p-3">
                      <select
                        value={pupil.status}
                        onChange={(e) => handleStatusChange(pupil.jemaatId, e.target.value as AttendanceStatus)}
                        className="w-full min-w-24 px-2 py-1.5 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600] cursor-pointer"
                      >
                        <option value="Hadir">Hadir</option>
                        <option value="Sakit">Sakit</option>
                        <option value="Izin">Izin</option>
                        <option value="Alpa">Alpa</option>
                      </select>
                    </td>
                    <td className="p-3 text-xs text-[#665d52] max-w-xs break-words hidden md:table-cell">{pupil.note}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Tamu Section */}
      {tamu.length > 0 && (
        <section className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
          <div className="p-4 md:p-6 border-b border-[#eae1d9] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-[#785600]">person_add</span>
              <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Tamu {tamuRows && tamuRows.length > 0 ? [...new Set(tamuRows.map(t => t.tanggal_ibadah))].sort().reverse()[0] : ''}</h2>
            </div>
            <span className="text-xs text-[#665d52]">{tamu.length} tamu</span>
          </div>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Daftar tamu">
            <table className="w-full">
              <thead className="hidden sm:table-header-group">
                <tr className="bg-[#fbf2ea] text-left text-xs font-semibold text-[#665d52] uppercase tracking-wider">
                  <th className="p-3">Nama</th>
                  <th className="p-3">Kelas</th>
                  <th className="p-3">Diantar Oleh</th>
                  <th className="p-3">No HP</th>
                  <th className="p-3">Follow-up</th>
                </tr>
              </thead>
              <tbody className="block sm:table-row-group divide-y divide-[#eae1d9]">
                {tamu.map((t) => (
                  <tr key={t.id} className="block sm:table-row p-3 sm:p-0 hover:bg-[#fbfaf8] transition-colors">
                    <td className="flex justify-between gap-3 py-1 sm:table-cell sm:p-3 font-body-md text-sm text-[#1f1b16]"><span className="sm:hidden font-semibold">Nama</span><span>{t.nama}</span></td>
                    <td className="flex justify-between gap-3 py-1 sm:table-cell sm:p-3 text-xs text-[#665d52]"><span className="sm:hidden font-semibold">Kelas</span><span>{t.hubungan}</span></td>
                    <td className="flex justify-between gap-3 py-1 sm:table-cell sm:p-3 text-xs text-[#665d52]"><span className="sm:hidden font-semibold">Diantar Oleh</span><span>{t.diantar_oleh || '—'}</span></td>
                    <td className="flex justify-between gap-3 py-1 sm:table-cell sm:p-3 text-xs text-[#665d52]"><span className="sm:hidden font-semibold">No HP</span><span>{t.wali_hp || '—'}</span></td>
                    <td className="flex justify-between gap-3 py-1 sm:table-cell sm:p-3"><span className="sm:hidden text-xs font-semibold text-[#665d52]">Follow-up</span>
                      <span className="px-2 py-1 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800">
                        {t.status_tindak_lanjut || '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Save Toast */}
      {saveToast && (
        <div className={`fixed bottom-6 right-6 z-50 p-4 rounded-xl shadow-xl text-xs flex items-center gap-2.5 animate-in slide-in-from-bottom-4 duration-200 ${
          saveToast.type === 'success'
            ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border border-rose-200 text-rose-800'
        }`}>
          <span className="material-symbols-outlined text-[20px]">
            {saveToast.type === 'success' ? 'check_circle' : 'error'}
          </span>
          <span className="font-semibold">{saveToast.message}</span>
        </div>
      )}
    </div>
  );
}