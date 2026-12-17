'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { usePortalData } from '@/lib/portal/usePortalData';
import { usePortalAuth } from '@/context/PortalAuthContext';
import { canManageWrite } from '@/lib/portal/manage';

interface JemaatMember {
  id: string;
  nama_lengkap: string;
  nama_panggilan: string;
  tanggal_lahir: string;
  jenis_kelamin: 'Laki-laki' | 'Perempuan';
  kelas_kategorial: string;
  no_hp: string;
  nama_wali?: string;
  hp_wali?: string;
  alamat: string;
  status_keanggotaan: 'Aktif' | 'Tidak Aktif' | 'Pindah' | 'Meninggal';
  is_baptis: boolean;
  catatan_pastoral?: string;
  cabang?: string;
}

export default function PortalSensusPage() {
  const { user } = usePortalAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedCabang, setSelectedCabang] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editMember, setEditMember] = useState<JemaatMember | null>(null);
  const [saveToast, setSaveToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [saving, setSaving] = useState(false);
  const rowsPerPage = 12;

  const { data: membersList, isLoading, error, reload } = usePortalData<JemaatMember[]>('/api/portal/data/sensus');

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setSaveToast({ message, type });
    setTimeout(() => setSaveToast(null), 3500);
  }, []);

  const filteredMembers = useMemo(() => {
    if (!membersList) return [];
    return membersList.filter((member) => {
      const matchesSearch =
        member.nama_lengkap.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.nama_panggilan.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.kelas_kategorial.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (member.no_hp || '').includes(searchQuery);
      const matchesCategory = selectedCategory === 'all' || member.kelas_kategorial === selectedCategory;
      const matchesStatus = selectedStatus === 'all' || member.status_keanggotaan === selectedStatus;
      const matchesCabang = selectedCabang === 'all' || (member.cabang || '-') === selectedCabang;
      return matchesSearch && matchesCategory && matchesStatus && matchesCabang;
    });
  }, [membersList, searchQuery, selectedCategory, selectedStatus, selectedCabang]);

  const categories = useMemo(() => {
    if (!membersList) return [];
    return [...new Set(membersList.map((m) => m.kelas_kategorial))].sort();
  }, [membersList]);

  const cabangOptions = useMemo(() => {
    if (!membersList) return [];
    return [...new Set(membersList.map((m) => m.cabang || '-'))].sort();
  }, [membersList]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredMembers.length / rowsPerPage) || 1;
  const paginatedMembers = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredMembers.slice(start, start + rowsPerPage);
  }, [filteredMembers, currentPage]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const canWriteJemaat = user ? canManageWrite(user.role, 'jemaat:save') : false;
  const canSetStatus = user ? canManageWrite(user.role, 'jemaat:setStatus') : false;
  const canMerge = user ? canManageWrite(user.role, 'jemaat:merge') : false;

  const openCreateModal = () => {
    setEditMember(null);
    setIsModalOpen(true);
  };

  const openEditModal = (member: JemaatMember) => {
    setEditMember(member);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditMember(null);
  };

  const handleSaveMember = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    if (!canWriteJemaat) {
      showToast('Anda tidak memiliki izin untuk menyimpan data jemaat.', 'error');
      return;
    }
    const formData = new FormData(e.currentTarget);
    const payload: Record<string, unknown> = {
      entity: 'jemaat',
      op: editMember ? 'jemaat:save' : 'jemaat:save',
    };
    for (const [key, value] of formData.entries()) {
      if (key === 'is_baptis') {
        payload[key] = value === 'true';
      } else if (key === 'tanggal_lahir') {
        payload[key] = value;
      } else {
        payload[key] = value;
      }
    }
    if (editMember) {
      payload.id = editMember.id;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/portal/manage', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        showToast(editMember ? 'Data jemaat berhasil diperbarui.' : 'Jemaat baru berhasil ditambahkan.');
        closeModal();
        await reload();
      } else {
        showToast(result.error || result.message || 'Gagal menyimpan data.', 'error');
      }
    } catch {
      showToast('Kesalahan jaringan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSetStatus = async (member: JemaatMember, newStatus: 'Aktif' | 'Tidak Aktif' | 'Pindah' | 'Meninggal') => {
    if (!user || !canSetStatus) {
      showToast('Anda tidak memiliki izin untuk mengubah status.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/portal/manage', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'jemaat',
          op: 'jemaat:setStatus',
          id: member.id,
          status_keanggotaan: newStatus,
        }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        showToast(`Status ${member.nama_lengkap} berhasil diubah menjadi ${newStatus}.`);
        await reload();
      } else {
        showToast(result.error || result.message || 'Gagal mengubah status.', 'error');
      }
    } catch {
      showToast('Kesalahan jaringan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleMerge = async (member: JemaatMember) => {
    if (!user || !canMerge) {
      showToast('Anda tidak memiliki izin untuk menggabungkan duplikat.', 'error');
      return;
    }
    const primaryId = prompt(`Masukkan ID primary (yang dipertahankan) untuk menggabungkan dengan ${member.id} (${member.nama_lengkap}):`);
    if (!primaryId || primaryId.trim() === '' || primaryId.trim() === member.id) return;
    setSaving(true);
    try {
      const res = await fetch('/api/portal/manage', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'jemaat',
          op: 'jemaat:merge',
          primary_id: primaryId.trim(),
          duplicate_id: member.id,
        }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        showToast(`Duplikat ${member.nama_lengkap} berhasil digabungkan ke ${primaryId.trim()}.`);
        await reload();
      } else {
        showToast(result.error || result.message || 'Gagal menggabungkan duplikat.', 'error');
      }
    } catch {
      showToast('Kesalahan jaringan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const exportCensusCSV = () => {
    if (!membersList || membersList.length === 0) {
      showToast('Tidak ada data untuk diekspor.', 'error');
      return;
    }
    const rows = [
      ['ID', 'Nama Lengkap', 'Nama Panggilan', 'Jenis Kelamin', 'Kelas Kategorial', 'Status Baptis', 'No. HP', 'Nama Wali', 'Status Keanggotaan'],
      ...membersList.map((m) => [
        m.id,
        m.nama_lengkap,
        m.nama_panggilan,
        m.jenis_kelamin,
        m.kelas_kategorial,
        m.is_baptis ? 'Sudah Baptis' : 'Belum Baptis',
        m.no_hp,
        m.nama_wali || '-',
        m.status_keanggotaan,
      ]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.map((x) => `"${x}"`).join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Sensus_Jemaat_GBI_Baitani_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Data sensus berhasil diekspor ke CSV!');
  };

  // Loading skeleton
  if (isLoading) {
    return (
      <div className="flex flex-col w-full space-y-6">
        <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9] animate-pulse">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="h-5 w-48 bg-[#eae1d9] rounded animate-pulse mb-2"></div>
              <div className="h-8 w-72 bg-[#eae1d9] rounded animate-pulse"></div>
              <div className="h-4 w-64 bg-[#eae1d9] rounded animate-pulse mt-2"></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="h-10 w-36 bg-[#eae1d9] rounded-xl animate-pulse"></div>
              <div className="h-10 w-36 bg-[#eae1d9] rounded-xl animate-pulse"></div>
              <div className="h-10 w-32 bg-[#eae1d9] rounded-xl animate-pulse"></div>
            </div>
          </div>
        </section>
        <section className="grid grid-cols-1 lg:grid-cols-4 gap-4 animate-pulse">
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
        <section className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] p-6 animate-pulse">
          <div className="h-6 w-56 bg-[#eae1d9] rounded mb-6"></div>
          <div className="overflow-x-auto w-full">
            <table className="w-full">
              <thead>
                <tr className="bg-[#eae1d9]">
                  <th className="py-2.5 px-4"><div className="h-3 w-16 bg-[#eae1d9] rounded"></div></th>
                  <th className="py-2.5 px-4"><div className="h-3 w-20 bg-[#eae1d9] rounded"></div></th>
                  <th className="py-2.5 px-4"><div className="h-3 w-24 bg-[#eae1d9] rounded"></div></th>
                  <th className="py-2.5 px-4"><div className="h-3 w-24 bg-[#eae1d9] rounded"></div></th>
                  <th className="py-2.5 px-4"><div className="h-3 w-20 bg-[#eae1d9] rounded"></div></th>
                  <th className="py-2.5 px-4"><div className="h-3 w-16 bg-[#eae1d9] rounded"></div></th>
                </tr>
              </thead>
              <tbody>
                {[...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td className="py-3 px-4"><div className="h-3 w-20 bg-[#eae1d9] rounded"></div></td>
                    <td className="py-3 px-4"><div className="h-3 w-24 bg-[#eae1d9] rounded"></div></td>
                    <td className="py-3 px-4"><div className="h-3 w-16 bg-[#eae1d9] rounded"></div></td>
                    <td className="py-3 px-4"><div className="h-3 w-24 bg-[#eae1d9] rounded"></div></td>
                    <td className="py-3 px-4"><div className="h-3 w-24 bg-[#eae1d9] rounded-full"></div></td>
                    <td className="py-3 px-4"><div className="h-4 w-16 bg-[#eae1d9] rounded"></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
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
            Gagal memuat data sensus: {error}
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
  if (!membersList || membersList.length === 0) {
    return (
      <div className="flex flex-col w-full space-y-6">
        <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white text-[#785600] font-label-sm text-xs font-bold w-fit shadow-xs border border-[#eae1d9]">
                <span className="material-symbols-outlined text-[16px]">groups</span>
                <span>Master Data Jemaat</span>
              </div>
              <h1 className="font-headline-lg text-2xl md:text-3xl text-[#785600] tracking-tight font-bold mt-2">
                Sensus Warga Jemaat GBI Baitani Sukabumi
              </h1>
              <p className="font-body-md text-xs sm:text-sm text-[#665d52] mt-1">
                Kelola data keanggotaan, pantau status baptis, dan koordinasi kelas kategorial 11 tingkat usia.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={openCreateModal}
                disabled={!canWriteJemaat}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-label-md text-xs font-bold shadow-sm transition-colors ${
                  canWriteJemaat
                    ? 'bg-[#785600] text-white hover:bg-[#5a4000]'
                    : 'bg-[#d2c5b2] text-[#665d52] cursor-not-allowed'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">person_add</span>
                <span>+ Tambah Jemaat</span>
              </button>
              <button
                onClick={exportCensusCSV}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#785600] font-label-md text-xs font-bold shadow-xs hover:bg-[#f6ece4] border border-[#d2c5b2] transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                <span>Ekspor CSV</span>
              </button>
              <button
                onClick={reload}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#f6ece4] text-[#785600] font-label-md text-xs font-semibold hover:bg-[#eae1d9] transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">refresh</span>
                <span>Muat Ulang</span>
              </button>
            </div>
          </div>
        </section>
        <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9] flex flex-col items-center justify-center py-16">
          <span className="material-symbols-outlined text-[48px] text-[#807666]">inbox</span>
          <p className="mt-4 font-body-sm text-sm text-[#665d52] text-center">
            Belum ada data jemaat. Tambahkan jemaat baru untuk memulai.
          </p>
          {canWriteJemaat && (
            <button
              onClick={openCreateModal}
              className="mt-4 px-4 py-2 rounded-xl bg-[#785600] text-white font-label-sm text-xs font-bold hover:bg-[#5a4000] transition-colors"
            >
              + Tambah Jemaat Pertama
            </button>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full space-y-6">
      {/* Save Toast */}
      {saveToast && (
        <div className={`fixed top-24 right-6 z-50 p-4 rounded-xl shadow-xl text-xs flex items-center gap-2.5 animate-in slide-in-from-top-4 duration-200 ${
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

      {/* Top Command & Hero Header */}
      <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white text-[#785600] font-label-sm text-xs font-bold w-fit shadow-xs border border-[#eae1d9]">
              <span className="material-symbols-outlined text-[16px]">groups</span>
              <span>Master Data Jemaat</span>
            </div>
            <h1 className="font-headline-lg text-2xl md:text-3xl text-[#785600] tracking-tight font-bold mt-2">
              Sensus Warga Jemaat GBI Baitani Sukabumi
            </h1>
            <p className="font-body-md text-xs sm:text-sm text-[#665d52] mt-1">
              Kelola data keanggotaan, pantau status baptis, dan koordinasi kelas kategorial 11 tingkat usia.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={openCreateModal}
              disabled={!canWriteJemaat}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-label-md text-xs font-bold shadow-sm transition-colors ${
                canWriteJemaat
                  ? 'bg-[#785600] text-white hover:bg-[#5a4000]'
                  : 'bg-[#d2c5b2] text-[#665d52] cursor-not-allowed'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">person_add</span>
              <span>+ Tambah Jemaat</span>
            </button>
            <button
              onClick={exportCensusCSV}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#785600] font-label-md text-xs font-bold shadow-xs hover:bg-[#f6ece4] border border-[#d2c5b2] transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>Ekspor CSV</span>
            </button>
            <button
              onClick={reload}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#f6ece4] text-[#785600] font-label-md text-xs font-semibold hover:bg-[#eae1d9] transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">refresh</span>
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>
      </section>

      {/* Metric Quick Tiles (4 cards) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#f6ece4] flex items-center justify-center text-[#785600] shrink-0">
            <span className="material-symbols-outlined text-[24px]">groups</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] font-medium">Total Terdaftar</span>
            <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{membersList.length} Jiwa</span>
              <span className="text-[11px] font-bold text-[#785600]">Sinkron Aktif</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#ffdea5]/50 flex items-center justify-center text-[#785600] shrink-0">
            <span className="material-symbols-outlined text-[24px]">verified</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] font-medium">Sudah Baptis</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{membersList.filter((m) => m.is_baptis).length}</span>
              <span className="text-[11px] font-bold text-emerald-700">Lengkap</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#f6ece4] flex items-center justify-center text-[#807666] shrink-0">
            <span className="material-symbols-outlined text-[24px]">pending</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] font-medium">Belum Baptis</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{membersList.filter((m) => !m.is_baptis).length}</span>
              <span className="text-[11px] font-bold text-amber-800">Butuh Pendampingan</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#ffdea5]/50 flex items-center justify-center text-[#785600] shrink-0">
            <span className="material-symbols-outlined text-[24px]">school</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-[#665d52] font-medium">Kelas Kategorial</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#1f1b16]">{categories.length}</span>
              <span className="text-[11px] font-bold text-[#665d52]">Aktif</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content: Filter Bar + Table */}
      <section className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
        {/* Filter Bar */}
        <div className="p-4 md:p-6 border-b border-[#eae1d9] flex flex-col lg:flex-row lg:items-center gap-4">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#807666] text-[18px]">search</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari nama, panggilan, kelas, atau nomor HP"
              placeholder="Cari jemaat"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#fbf2ea] text-[#1f1b16] placeholder:text-[#807666] text-xs border border-transparent focus:outline-none focus:ring-2 focus:ring-[#785600]/40"
            />
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-[#665d52] font-medium whitespace-nowrap">Kelas:</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#fbf2ea] text-[#1f1b16] text-xs border border-[#eae1d9] focus:outline-none focus:ring-1 focus:ring-[#785600]"
            >
              <option value="all">Semua Kelas</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-[#665d52] font-medium whitespace-nowrap">Status:</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#fbf2ea] text-[#1f1b16] text-xs border border-[#eae1d9] focus:outline-none focus:ring-1 focus:ring-[#785600]"
            >
              <option value="all">Semua Status</option>
              <option value="Aktif">Aktif</option>
              <option value="Tidak Aktif">Tidak Aktif</option>
              <option value="Pindah">Pindah</option>
              <option value="Meninggal">Meninggal</option>
            </select>
          </div>

          {/* Cabang Filter */}
          {cabangOptions.length > 0 && (
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#665d52] font-medium whitespace-nowrap">Cabang:</label>
              <select
                value={selectedCabang}
                onChange={(e) => setSelectedCabang(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#fbf2ea] text-[#1f1b16] text-xs border border-[#eae1d9] focus:outline-none focus:ring-1 focus:ring-[#785600]"
              >
                <option value="all">Semua Cabang</option>
                {cabangOptions.map((cab) => (
                  <option key={cab} value={cab}>{cab}</option>
                ))}
              </select>
            </div>
          )}

          {/* Results count */}
          <div className="flex items-center gap-2 ml-auto md:ml-0 text-xs text-[#665d52]">
            <span>Menampilkan {paginatedMembers.length} dari {filteredMembers.length} jemaat</span>
          </div>
        </div>

        {/* Table */}
        <div className="w-full xl:overflow-x-auto" role="region" aria-label="Daftar jemaat">
          <table className="block w-full text-left border-collapse xl:table">
            <thead className="hidden xl:table-header-group">
              <tr className="bg-[#fbf2ea] text-[#665d52] font-label-sm text-xs border-b border-[#eae1d9]">
                <th className="py-2.5 px-4 font-semibold">Nama Lengkap / Panggilan</th>
                <th className="py-2.5 px-4 font-semibold">Kelas Kategorial</th>
                <th className="py-2.5 px-4 font-semibold">Status Baptis</th>
                <th className="py-2.5 px-4 font-semibold">No. HP</th>
                <th className="py-2.5 px-4 font-semibold">Cabang</th>
                <th className="py-2.5 px-4 font-semibold">Status Keanggotaan</th>
                <th className="py-2.5 px-4 font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="block divide-y divide-[#eae1d9] font-body-sm text-xs xl:table-row-group">
              {paginatedMembers.length === 0 ? (
                <tr className="block xl:table-row">
                  <td colSpan={7} className="block py-12 text-center text-[#665d52] xl:table-cell">
                    Tidak ada jemaat yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                paginatedMembers.map((member) => (
                  <tr key={member.id} className="block p-4 hover:bg-[#fbf2ea]/40 transition-colors xl:table-row xl:p-0">
                    <td className="block min-w-0 break-words py-2 xl:table-cell xl:py-3 xl:px-4">
                      <span className="block mb-1 font-semibold text-[#665d52] xl:hidden">Nama Lengkap / Panggilan</span>
                      <div className="font-bold text-[#1f1b16]">{member.nama_lengkap}</div>
                      <div className="text-[11px] text-[#665d52]">{member.nama_panggilan}</div>
                    </td>
                    <td className="block min-w-0 break-words py-2 xl:table-cell xl:py-3 xl:px-4 xl:whitespace-nowrap">
                      <span className="block mb-1 font-semibold text-[#665d52] xl:hidden">Kelas Kategorial</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#f6ece4] text-[#785600]">
                        {member.kelas_kategorial}
                      </span>
                    </td>
                    <td className="block py-2 xl:table-cell xl:py-3 xl:px-4 xl:whitespace-nowrap">
                      <span className="block mb-1 font-semibold text-[#665d52] xl:hidden">Status Baptis</span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        member.is_baptis ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {member.is_baptis
                          ? '✓ Sudah Baptis'
                          : '⏳ Belum Baptis'}
                      </span>
                    </td>
                    <td className="block min-w-0 break-all py-2 text-[#4e4637] text-[11px] xl:table-cell xl:min-w-36 xl:py-3 xl:px-4 xl:break-normal">
                      <span className="block mb-1 font-sans text-xs font-semibold text-[#665d52] xl:hidden">No. HP</span>
                      <span className="font-mono">{(member.no_hp || '').replace(/(\d{3})(\d{4})(\d{4})/, '$1 $2 $3') || '—'}</span>
                    </td>
                    <td className="block py-2 xl:table-cell xl:py-3 xl:px-4 xl:whitespace-nowrap">
                      <span className="block mb-1 font-semibold text-[#665d52] xl:hidden">Cabang</span>
                      <span className="text-[11px] text-[#665d52]">{member.cabang || '-'}</span>
                    </td>
                    <td className="block py-2 xl:table-cell xl:py-3 xl:px-4 xl:whitespace-nowrap">
                      <span className="block mb-1 font-semibold text-[#665d52] xl:hidden">Status Keanggotaan</span>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        member.status_keanggotaan === 'Aktif' ? 'bg-emerald-100 text-emerald-800' :
                        member.status_keanggotaan === 'Tidak Aktif' ? 'bg-amber-100 text-amber-800' :
                        member.status_keanggotaan === 'Pindah' ? 'bg-blue-100 text-blue-800' :
                        'bg-rose-100 text-rose-800'
                      }`}>
                        {member.status_keanggotaan}
                      </span>
                    </td>
                    <td className="block py-2 xl:table-cell xl:py-3 xl:px-4 xl:text-right xl:whitespace-nowrap">
                      <span className="block mb-1 font-semibold text-[#665d52] xl:hidden">Aksi</span>
                      <div className="flex items-center gap-1.5 justify-end xl:justify-end">
                        <button
                          type="button"
                          onClick={() => openEditModal(member)}
                          disabled={!canWriteJemaat || saving}
                          title={canWriteJemaat ? 'Edit' : 'Tidak memiliki izin'}
                          className={`p-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            canWriteJemaat
                              ? 'text-[#785600] hover:bg-[#f6ece4]'
                              : 'text-[#807666] opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px]">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetStatus(member, member.status_keanggotaan === 'Aktif' ? 'Tidak Aktif' : 'Aktif')}
                          disabled={!canSetStatus || saving}
                          title={canSetStatus ? (member.status_keanggotaan === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan') : 'Tidak memiliki izin'}
                          className={`p-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            canSetStatus
                              ? member.status_keanggotaan === 'Aktif'
                                ? 'text-rose-700 hover:bg-rose-50'
                                : 'text-emerald-700 hover:bg-emerald-50'
                              : 'text-[#807666] opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px]">{member.status_keanggotaan === 'Aktif' ? 'block' : 'check_circle'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMerge(member)}
                          disabled={!canMerge || saving}
                          title={canMerge ? 'Gabung duplikat' : 'Tidak memiliki izin'}
                          className={`p-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            canMerge
                              ? 'text-blue-700 hover:bg-blue-50'
                              : 'text-[#807666] opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px]">merge</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-[#eae1d9] flex items-center justify-center gap-1">
            <button
              type="button"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg text-[#665d52] hover:bg-[#f6ece4] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="Halaman sebelumnya"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => handlePageChange(page)}
                className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                  page === currentPage
                    ? 'bg-[#785600] text-white shadow-sm'
                    : 'text-[#665d52] hover:bg-[#f6ece4]'
                }`}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg text-[#665d52] hover:bg-[#f6ece4] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="Halaman selanjutnya"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
          </div>
        )}
      </section>

      {/* Unified Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 border border-[#eae1d9] flex flex-col gap-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#eae1d9]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#785600] text-[22px]">{editMember ? 'edit' : 'person_add'}</span>
                <h3 className="font-title-md text-base font-bold text-[#1f1b16]">{editMember ? 'Edit Jemaat' : 'Tambah Jemaat Baru'}</h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="text-[#665d52] hover:text-[#1f1b16] p-1"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="flex flex-col gap-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1f1b16] mb-1">Nama Lengkap *</label>
                  <input
                    type="text"
                    name="nama_lengkap"
                    required
                    defaultValue={editMember?.nama_lengkap || ''}
                    className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1f1b16] mb-1">Nama Panggilan *</label>
                  <input
                    type="text"
                    name="nama_panggilan"
                    required
                    defaultValue={editMember?.nama_panggilan || ''}
                    className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1f1b16] mb-1">Tanggal Lahir *</label>
                  <input
                    type="date"
                    name="tanggal_lahir"
                    required
                    defaultValue={editMember?.tanggal_lahir || ''}
                    className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1f1b16] mb-1">Jenis Kelamin *</label>
                  <select
                    name="jenis_kelamin"
                    defaultValue={editMember?.jenis_kelamin || 'Laki-laki'}
                    className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1f1b16] mb-1">Kelas Kategorial *</label>
                  <select
                    name="kelas_kategorial"
                    defaultValue={editMember?.kelas_kategorial || 'Dewasa (30-55 Tahun)'}
                    className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
                  >
                    <option>Bayi (0-2 Tahun)</option>
                    <option>Balita (3-5 Tahun)</option>
                    <option>TK / PAUD (5-6 Tahun)</option>
                    <option>SD (7-12 Tahun)</option>
                    <option>SMP (13-15 Tahun)</option>
                    <option>SMA / SMK (16-18 Tahun)</option>
                    <option>Mahasiswa (19-24 Tahun)</option>
                    <option>Muda (25-29 Tahun)</option>
                    <option>Dewasa (30-55 Tahun)</option>
                    <option>Lansia (56+ Tahun)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#1f1b16] mb-1">Cabang *</label>
                  <input
                    type="text"
                    name="cabang"
                    required
                    defaultValue={editMember?.cabang || ''}
                    placeholder="Contoh: Sukabumi, Cianjur"
                    className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1f1b16] mb-1">Status Baptis *</label>
                  <select
                    name="is_baptis"
                    defaultValue={editMember?.is_baptis ? 'true' : 'false'}
                    className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
                  >
                    <option value="true">Sudah Baptis</option>
                    <option value="false">Belum Baptis</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#1f1b16] mb-1">No. HP *</label>
                  <input
                    type="tel"
                    name="no_hp"
                    required
                    defaultValue={editMember?.no_hp || ''}
                    placeholder="08xxxxxxxxxx"
                    className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1f1b16] mb-1">Nama Wali (untuk anak di bawah umur)</label>
                  <input
                    type="text"
                    name="nama_wali"
                    defaultValue={editMember?.nama_wali || ''}
                    placeholder="Opsional"
                    className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1f1b16] mb-1">HP Wali</label>
                  <input
                    type="tel"
                    name="hp_wali"
                    defaultValue={editMember?.hp_wali || ''}
                    placeholder="Opsional"
                    className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#1f1b16] mb-1">Alamat</label>
                <textarea
                  name="alamat"
                  rows={2}
                  defaultValue={editMember?.alamat || ''}
                  placeholder="Opsional"
                  className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#1f1b16] mb-1">Status Keanggotaan *</label>
                <select
                  name="status_keanggotaan"
                  defaultValue={editMember?.status_keanggotaan || 'Aktif'}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Tidak Aktif">Tidak Aktif</option>
                  <option value="Pindah">Pindah</option>
                  <option value="Meninggal">Meninggal</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#1f1b16] mb-1">Catatan Pastoral</label>
                <textarea
                  name="catatan_pastoral"
                  rows={2}
                  defaultValue={editMember?.catatan_pastoral || ''}
                  placeholder="Opsional"
                  className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#785600]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#eae1d9] mt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl text-[#665d52] hover:bg-[#f6ece4] font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#785600] text-white font-bold hover:bg-[#5a4000] shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Menyimpan...' : editMember ? 'Simpan Perubahan' : 'Simpan Jemaat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
