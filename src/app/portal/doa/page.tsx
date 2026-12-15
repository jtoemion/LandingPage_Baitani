'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { usePortalData } from '@/lib/portal/usePortalData';
import { displayPrayerStatus, prayerStatuses, type DisplayPrayerStatus, type PrayerStatus } from '@/lib/portal/prayer-status';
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

// Derived UI type
interface PrayerItem {
  id: string;
  name: string;
  category: string;
  stream: 'stream1' | 'stream2';
  subgroup: string;
  contact: string;
  date: string;
  content: string;
  detailLocation?: string;
  status: DisplayPrayerStatus;
  rawStatus: string;
}
export default function PortalDoaPage() {
  const [activeStreamFilter, setActiveStreamFilter] = useState<'all' | 'stream1' | 'stream2'>('all');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | DisplayPrayerStatus>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [saveToast, setSaveToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Form submission state
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formStream, setFormStream] = useState<'stream1' | 'stream2'>('stream1');
  const [formCategory, setFormCategory] = useState('Kesehatan & Pemulihan');
  const [formContent, setFormContent] = useState('');
  const [formAnonymous, setFormAnonymous] = useState(false);

  // Fetch raw doa rows from backend (with role=Gembala to see all including Khusus Gembala)
  const { data: doaRows, isLoading, error, reload } = usePortalData<DoaRow[]>('/api/portal/data/doa?role=Gembala');
  // Map raw rows to UI type
  const prayers = useMemo((): PrayerItem[] => {
    if (!doaRows) return [];
    return doaRows.map(row => {
      // Determine stream from kategori_doa
      const isPrivate = row.kategori_doa === 'Khusus Gembala';
      const stream = isPrivate ? 'stream2' : 'stream1';
      
      const status = displayPrayerStatus(row.status_terjawab);
      
      return {
        id: row.id,
        name: row.nama_pemohon,
        category: row.kategori_doa,
        stream,
        subgroup: isPrivate ? 'Pastoral Gembala' : 'Umum',
        contact: row.no_hp || '—',
        date: row.tanggal_submit,
        content: row.isi_doa,
        detailLocation: undefined,
        status,
        rawStatus: row.status_terjawab,
      };
    });
  }, [doaRows]);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setSaveToast({ message, type });
    setTimeout(() => setSaveToast(null), 3500);
  }, []);

  const handleToggleAnswered = useCallback(async (id: string, newStatus: PrayerStatus) => {
    try {
      const res = await fetch('/api/portal/write/doa-status', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status_terjawab: prayerStatuses[newStatus] }),
      });
      const result = await res.json();
      if (result.success) {
        showToast('Status doa diperbarui');
        reload();
      } else if (result.message && result.message.includes('tidak tersedia')) {
        // Route not available or feature disabled - already handled by disabled state below
        showToast('Fitur belum tersedia', 'error');
      } else {
        showToast(`Gagal: ${result.message || 'Unknown error'}`, 'error');
      }
    } catch {
      showToast('Kesalahan jaringan', 'error');
    }
  }, [showToast, reload]);

  const handleFormSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formContent) {
      showToast('Nama dan isi doa wajib diisi', 'error');
      return;
    }
    const kategori = formStream === 'stream2' ? 'Khusus Gembala' : formCategory;
    try {
      const res = await fetch('/api/portal/write/doa', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama_pemohon: formName,
          no_hp: formPhone,
          kategori_doa: kategori,
          isi_doa: formContent,
          anonymous: formAnonymous,
        }),
      });
      const result = await res.json();
      if (result.success) {
        showToast(`Permohonan doa atas nama ${formName} berhasil dikirim`);
        setFormName('');
        setFormPhone('');
        setFormContent('');
        setFormAnonymous(false);
        reload();
      } else {
        showToast(`Gagal: ${result.message || 'Unknown error'}`, 'error');
      }
    } catch {
      showToast('Kesalahan jaringan', 'error');
    }
  }, [formName, formPhone, formStream, formCategory, formContent, formAnonymous, showToast, reload]);

  const filteredPrayers = useMemo(() => {
    if (!prayers) return [];
    return prayers.filter((p) => {
      if (activeStreamFilter !== 'all' && p.stream !== activeStreamFilter) return false;
      if (activeCategoryFilter !== 'all' && p.category !== activeCategoryFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (searchQuery) {
        const term = searchQuery.toLowerCase();
        if (
          !p.name.toLowerCase().includes(term) &&
          !p.content.toLowerCase().includes(term) &&
          !p.category.toLowerCase().includes(term)
        ) return false;
      }
      return true;
    });
  }, [prayers, activeStreamFilter, activeCategoryFilter, statusFilter, searchQuery]);

  // Get unique categories for filter
  const categories = useMemo(() => {
    if (!prayers) return [];
    return [...new Set(prayers.map(p => p.category))];
  }, [prayers]);

  // Loading skeleton
  if (isLoading) {
    return (
      <div className="flex flex-col w-full space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-1.5 font-label-sm text-xs text-[#665d52]">
            <div className="h-4 w-32 bg-[#eae1d9] rounded"></div>
            <div className="h-4 w-16 bg-[#eae1d9] rounded"></div>
            <div className="h-4 w-24 bg-[#eae1d9] rounded"></div>
          </div>
          <div className="h-8 w-56 bg-[#eae1d9] rounded-full"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-pulse">
          <div className="lg:col-span-7">
            <div className="h-6 w-48 bg-[#eae1d9] rounded mb-2"></div>
            <div className="h-12 w-64 bg-[#eae1d9] rounded"></div>
            <div className="h-8 w-80 bg-[#eae1d9] rounded mt-1"></div>
          </div>
          <div className="lg:col-span-5">
            <div className="h-48 bg-[#eae1d9] rounded-2xl"></div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          <div className="h-48 bg-[#eae1d9] rounded-2xl"></div>
          <div className="h-48 bg-[#eae1d9] rounded-2xl"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-pulse">
          <div className="lg:col-span-8">
            <div className="h-20 bg-[#eae1d9] rounded-2xl"></div>
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-32 bg-[#eae1d9] rounded-2xl mt-4"></div>
            ))}
          </div>
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="h-64 bg-[#eae1d9] rounded-2xl"></div>
            <div className="h-48 bg-[#eae1d9] rounded-2xl"></div>
          </div>
        </div>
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
            Gagal memuat data doa: {error}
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
  if (!prayers || prayers.length === 0) {
    return (
      <div className="flex flex-col w-full space-y-6">
        <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9] flex flex-col items-center justify-center py-16">
          <span className="material-symbols-outlined text-[48px] text-[#807666]">auto_awesome</span>
          <p className="mt-4 font-body-sm text-sm text-[#665d52] text-center max-w-md">
            Belum ada permohonan doa. Jadilah yang pertama mengajukan.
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

      {/* Breadcrumbs & Privilege Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 font-label-sm text-xs text-[#665d52]">
          <span>Portal Penggembalaan</span>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span>Doa &amp; Pengurapan</span>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="text-[#785600] font-bold">Pokok Doa Syafaat &amp; Konseling</span>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#fbf2ea] border border-[#d2c5b2] shadow-xs text-xs font-semibold text-[#1f1b16]">
          <span className="w-2 h-2 rounded-full bg-[#785600] ring-4 ring-[#ffdea5]/40 animate-pulse"></span>
          <span className="material-symbols-outlined text-[16px] text-[#785600]">admin_panel_settings</span>
          <span>Akses Terfilter: Gembala Sidang &amp; Tim Pendoa Syafaat</span>
        </div>
      </div>

      {/* Liturgical Header & Scripture Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-[#785600] font-label-sm text-xs tracking-widest uppercase font-bold">
            <span className="material-symbols-outlined text-[16px]">drive_file_rename</span>
            <span>Mezbah Korban &amp; Permohonan Suci</span>
          </div>
          <h1 className="font-headline-xl text-2xl md:text-3xl text-[#1f1b16] font-bold tracking-tight">
            Pusat Pokok Doa Syafaat <br className="hidden sm:inline" />
            <span className="italic font-headline-lg text-[#785600]">&amp; Konseling Pastoral</span>
          </h1>
          <p className="font-body-md text-xs sm:text-sm text-[#665d52] max-w-xl mt-1">
            Sistem pengumpulan doa jemaat terpadu GBI Baitani Sukabumi. Menghimpun jeritan hati umat dan mengawal pergumulan jiwa secara akuntabel, penuh kasih, dan berkerahasiaan tinggi.
          </p>
        </div>

        {/* Scripture Banner (Filipi 4:6) */}
        <div className="lg:col-span-5 relative bg-[#fbf2ea] rounded-2xl p-5 shadow-sm border border-[#eae1d9] flex flex-col justify-between">
          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#785600] rounded-l-2xl"></div>
          <div className="flex items-center justify-between text-[#665d52] mb-1 pl-2">
            <span className="font-label-sm text-xs font-bold tracking-wider uppercase text-[#785600]">
              Nats Pembimbing Doa
            </span>
            <span className="material-symbols-outlined text-[20px] text-[#785600]">format_quote</span>
          </div>
          <blockquote className="pl-2 font-headline-sm text-sm italic text-[#1f1b16] leading-relaxed">
            &ldquo;Janganlah hendaknya kamu kuatir tentang apapun juga, tetapi nyatakanlah dalam segala hal keinginanmu kepada Allah dalam doa dan permohonan dengan ucapan syukur.&rdquo;
          </blockquote>
          <div className="mt-2 pl-2 flex items-center justify-between text-xs text-[#665d52]">
            <span className="font-bold text-[#785600]">&mdash; Filipi 4:6</span>
            <span className="text-[11px] text-[#807666]">Pembaruan Renungan Mingguan</span>
          </div>
        </div>
      </div>

      {/* Dual-Stream Classification Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Stream 1 */}
        <div
          onClick={() => setActiveStreamFilter(activeStreamFilter === 'stream1' ? 'all' : 'stream1')}
          className={`bg-white rounded-2xl p-5 shadow-sm transition-all cursor-pointer border flex flex-col justify-between ${
            activeStreamFilter === 'stream1'
              ? 'ring-2 ring-[#785600] border-[#785600]'
              : 'border-[#eae1d9] hover:shadow-md'
          }`}
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#ebded0] flex items-center justify-center text-[#785600]">
                  <span className="material-symbols-outlined text-[24px]">groups</span>
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#1f1b16]">Stream 1: Jam Doa Syafaat Bersama</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#ffdea5] text-[#5d4200] text-[10px] font-bold">
                      Komunal
                    </span>
                  </div>
                  <span className="text-xs text-[#665d52]">Rabu, 18.00 WIB &mdash; Aula Utama Lt. 2 GBI Baitani</span>
                </div>
              </div>
              <span className="material-symbols-outlined text-[#807666] text-[18px]">public</span>
            </div>
            <p className="font-body-sm text-xs text-[#665d52] mt-3 leading-relaxed">
              Didoakan serempak bersama seluruh jemaat, pengerja, dan tim pendoa syafaat tetap. Pokok doa umum meliputi bangsa, gereja lokal, anak sekolah minggu, dan kesembuhan warga.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#eae1d9] flex flex-wrap items-center justify-between gap-2 text-xs text-[#665d52]">
            <span className="flex items-center gap-1 font-semibold text-[#1f1b16]">
              <span className="w-2 h-2 rounded-full bg-[#785600]"></span> {prayers.filter((p) => p.stream === 'stream1' && p.status === 'active').length} Pokok Doa Terjadwal Pekan Ini
            </span>
            <span className="text-[#785600] font-bold">
              {activeStreamFilter === 'stream1' ? 'Filter Aktif &check;' : 'Klik Filter Stream 1'}
            </span>
          </div>
        </div>

        {/* Stream 2 */}
        <div
          onClick={() => setActiveStreamFilter(activeStreamFilter === 'stream2' ? 'all' : 'stream2')}
          className={`bg-[#fbf2ea] rounded-2xl p-5 shadow-sm transition-all cursor-pointer border flex flex-col justify-between ${
            activeStreamFilter === 'stream2'
              ? 'ring-2 ring-[#785600] border-[#785600]'
              : 'border-[#eae1d9] hover:shadow-md'
          }`}
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#785600] text-white flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-[24px]">lock</span>
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#1f1b16]">Stream 2: Khusus Pastoral Gembala Sidang</span>
                  </div>
                  <span className="text-xs text-[#665d52]">Otoritas Eksklusif: Pdt. Dummy, M.Th.</span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#785600] text-white text-[10px] font-bold flex items-center gap-1">
                <span className="material-symbols-outlined text-[12px]">lock</span> Rahasia
              </span>
            </div>
            <p className="font-body-sm text-xs text-[#4e4637] mt-3 leading-relaxed">
              Pergumulan sensitif (keluarga, pemulihan luka batin, sakit kritis, dan konseling pastoral pribadi). Sepenuhnya dirahasiakan, tidak dipublikasikan ke pendoa awam, dilayani tatap muka.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#eae1d9] flex flex-wrap items-center justify-between gap-2 text-xs text-[#665d52]">
            <span className="flex items-center gap-1.5 font-bold text-rose-800">
              <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse"></span> {prayers.filter((p) => p.stream === 'stream2' && p.status !== 'answered').length} Permohonan Khusus Menunggu Respon
            </span>
            <span className="text-[#785600] font-bold">
              {activeStreamFilter === 'stream2' ? 'Filter Aktif &check;' : 'Klik Filter Stream 2'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: 8 cols prayer list, 4 cols fast form & widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Filter Bar & Prayer Cards Listing (8 Cols) */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* Filter Controls Container */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#eae1d9] flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Search Bar */}
              <div className="relative flex-1 min-w-full sm:min-w-[240px]">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#807666] text-[18px]">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama, kategori, isi doa..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-sm focus:outline-none focus:ring-1 focus:ring-[#785600] placeholder:text-[#807666]"
                />
              </div>

              {/* Category Filter */}
              <select
                value={activeCategoryFilter}
                onChange={(e) => setActiveCategoryFilter(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-sm focus:outline-none focus:ring-1 focus:ring-[#785600] min-w-0 sm:min-w-[180px]"
              >
                <option value="all">Semua Kategori</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | DisplayPrayerStatus)}
                className="px-3 py-2.5 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-sm focus:outline-none focus:ring-1 focus:ring-[#785600] min-w-0 sm:min-w-[160px]"
              >
                <option value="all">Semua Status</option>
                <option value="active">Aktif</option>
                <option value="answered">Terkabul</option>
                <option value="deferred">Ditunda</option>
                <option value="counseling">Konseling</option>
              </select>

              {/* Clear Filters */}
              {(activeCategoryFilter !== 'all' || statusFilter !== 'all' || searchQuery) && (
                <button
                  onClick={() => {
                    setActiveCategoryFilter('all');
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                  className="px-3 py-2.5 rounded-xl bg-[#fbf2ea] text-[#785600] font-label-sm text-xs font-bold hover:bg-[#f6ece4] border border-[#d2c5b2] transition-all whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[16px]">filter_alt_off</span>
                  <span>Bersihkan</span>
                </button>
              )}
            </div>

            {/* Stream Toggle Pills */}
            <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-[#eae1d9]">
              <span className="text-xs text-[#665d52] font-medium">Stream:</span>
              <button
                onClick={() => setActiveStreamFilter(activeStreamFilter === 'stream1' ? 'all' : 'stream1')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeStreamFilter === 'stream1'
                    ? 'bg-[#785600] text-white shadow-sm'
                    : 'bg-[#fbf2ea] text-[#1f1b16] hover:bg-[#f6ece4] border border-[#d2c5b2]'
                }`}
              >
                <span className="material-symbols-outlined text-[14px] mr-1">groups</span> Stream 1: Komunal
              </button>
              <button
                onClick={() => setActiveStreamFilter(activeStreamFilter === 'stream2' ? 'all' : 'stream2')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeStreamFilter === 'stream2'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-[#fbf2ea] text-[#1f1b16] hover:bg-[#f6ece4] border border-[#d2c5b2]'
                }`}
              >
                <span className="material-symbols-outlined text-[14px] mr-1">lock</span> Stream 2: Khusus Gembala
              </button>
              <button
                onClick={() => setActiveStreamFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeStreamFilter === 'all'
                    ? 'bg-[#785600] text-white shadow-sm'
                    : 'bg-[#fbf2ea] text-[#1f1b16] hover:bg-[#f6ece4] border border-[#d2c5b2]'
                }`}
              >
                <span className="material-symbols-outlined text-[14px] mr-1">apps</span> Semua
              </button>
            </div>
          </div>

          {/* Prayer Cards Listing */}
          <div className="space-y-4">
            {filteredPrayers.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-[#eae1d9]">
                <span className="material-symbols-outlined text-[48px] text-[#807666]">auto_awesome</span>
                <p className="mt-4 font-body-sm text-sm text-[#665d52]">
                  Tidak ada permohonan doa yang cocok dengan filter
                </p>
              </div>
            ) : (
              filteredPrayers.map((prayer) => (
                <article
                  key={prayer.id}
                  className={`bg-white rounded-2xl p-5 shadow-sm transition-all border ${
                    prayer.stream === 'stream2'
                      ? 'border-rose-200 bg-rose-50/30'
                      : 'border-[#eae1d9]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                        prayer.stream === 'stream2' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        <span className="material-symbols-outlined text-[22px]">
                          {prayer.stream === 'stream2' ? 'lock' : 'public'}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-body-md text-sm font-semibold text-[#1f1b16] break-words">{prayer.name}</h3>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            prayer.stream === 'stream2'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {prayer.category}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            prayer.stream === 'stream2'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-[#ffdea5] text-[#5d4200]'
                          }`}>
                            {prayer.stream === 'stream1' ? 'Komunal' : 'Rahasia Gembala'}
                          </span>
                          <span className="text-[10px] text-[#807666]">{prayer.date}</span>
                        </div>
                        <p className="font-body-sm text-xs text-[#665d52] mt-2 break-words">{prayer.content}</p>
                        {prayer.contact !== '—' && (
                          <p className="font-body-sm text-xs text-[#807666] mt-1">
                            <span className="material-symbols-outlined text-[14px] inline align-middle mr-1">phone</span>
                            {prayer.contact}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <select
                        value={prayer.status}
                        onChange={(e) => handleToggleAnswered(prayer.id, e.target.value as PrayerStatus)}
                        className={`px-2 py-1.5 rounded-xl text-[10px] font-semibold border transition-all ${
                          prayer.status === 'answered'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : prayer.status === 'counseling'
                            ? 'bg-rose-100 text-rose-800 border-rose-200'
                            : 'bg-amber-100 text-amber-800 border-amber-200'
                        }`}
                      >
                        <option value="active">Aktif</option>
                        <option value="answered">Terkabul</option>
                        <option value="deferred">Ditunda</option>
                        {prayer.status === 'counseling' && <option value="counseling" disabled>Konseling (lama)</option>}
                        {prayer.status === 'unknown' && <option value="unknown" disabled>{prayer.rawStatus || 'Status tidak tersedia'}</option>}
                      </select>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Fast Form & Widgets (4 Cols) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Fast Submission Form */}
          <section className="bg-white rounded-2xl p-5 shadow-sm border border-[#eae1d9] sticky top-24">
            <div className="flex items-center gap-2 mb-4">
              <span className="material-symbols-outlined text-[20px] text-[#785600]">add_circle</span>
              <h3 className="font-headline-md text-lg text-[#1f1b16] font-bold">Ajukan Permohonan Doa</h3>
            </div>
            <form onSubmit={handleFormSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#665d52] mb-1">Nama Pemohon</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Nama lengkap"
                  className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-sm focus:outline-none focus:ring-1 focus:ring-[#785600]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665d52] mb-1">No. WhatsApp</label>
                <input
                  type="tel"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="08xx-xxxx-xxxx (opsional)"
                  className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-sm focus:outline-none focus:ring-1 focus:ring-[#785600]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665d52] mb-1">Jenis Doa</label>
                <select
                  value={formStream}
                  onChange={(e) => setFormStream(e.target.value as 'stream1' | 'stream2')}
                  className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-sm focus:outline-none focus:ring-1 focus:ring-[#785600]"
                >
                  <option value="stream1">Stream 1: Umum / Komunal</option>
                  <option value="stream2">Stream 2: Khusus Gembala (Rahasia)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665d52] mb-1">Kategori</label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-sm focus:outline-none focus:ring-1 focus:ring-[#785600]"
                >
                  <option value="Kesehatan & Pemulihan">Kesehatan &amp; Pemulihan</option>
                  <option value="Keluarga & Rumah Tangga">Keluarga &amp; Rumah Tangga</option>
                  <option value="Pekerjaan & Keuangan">Pekerjaan &amp; Keuangan</option>
                  <option value="Anak & Pendidikan">Anak &amp; Pendidikan</option>
                  <option value="Rohani & Pertumbuhan Iman">Rohani &amp; Pertumbuhan Iman</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665d52] mb-1">Isi Permohonan Doa</label>
                <textarea
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  rows={4}
                  placeholder="Tuliskan jeritan hati atau permohonan doa Anda..."
                  className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-sm focus:outline-none focus:ring-1 focus:ring-[#785600] resize-none"
                  required
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="anonymous"
                  checked={formAnonymous}
                  onChange={(e) => setFormAnonymous(e.target.checked)}
                  className="w-4 h-4 rounded text-[#785600] focus:ring-[#785600]/20 accent-[#785600] cursor-pointer"
                />
                <label htmlFor="anonymous" className="text-xs text-[#665d52]">
                  Ajukan secara anonim (nama dan nomor telepon disembunyikan dari pendoa umum; Gembala tetap dapat melihatnya)
                </label>
              </div>
              <button
                type="submit"
                className="w-full h-10 bg-[#785600] hover:bg-[#5a4000] text-white font-label-md text-xs font-bold rounded-xl shadow-md shadow-[#785600]/20 flex items-center justify-center gap-2 transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
                <span>Kirim Permohonan Doa</span>
              </button>
            </form>
          </section>

          {/* Stats Summary Widget */}
          <section className="bg-white rounded-2xl p-5 shadow-sm border border-[#eae1d9]">
            <h3 className="font-headline-sm text-sm font-bold text-[#1f1b16] mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-[#785600]">analytics</span>
              Ringkasan Pekan Ini
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-2 rounded-xl bg-[#fbf2ea]">
                <span className="text-[#665d52]">Total Permohonan</span>
                <span className="font-bold text-[#1f1b16]">{prayers.length}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-emerald-50">
                <span className="text-[#665d52]">Komunal (Stream 1)</span>
                <span className="font-bold text-emerald-700">{prayers.filter(p => p.stream === 'stream1').length}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-rose-50">
                <span className="text-[#665d52]">Khusus Gembala (Stream 2)</span>
                <span className="font-bold text-rose-700">{prayers.filter(p => p.stream === 'stream2').length}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-amber-50">
                <span className="text-[#665d52]">Menunggu Respon</span>
                <span className="font-bold text-amber-700">{prayers.filter(p => p.status === 'active').length}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-emerald-50">
                <span className="text-[#665d52]">Terkabul</span>
                <span className="font-bold text-emerald-700">{prayers.filter(p => p.status === 'answered').length}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-rose-50">
                <span className="text-[#665d52]">Dalam Konseling</span>
                <span className="font-bold text-rose-700">{prayers.filter(p => p.status === 'counseling').length}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-amber-50">
                <span className="text-[#665d52]">Ditunda</span>
                <span className="font-bold text-amber-700">{prayers.filter(p => p.status === 'deferred').length}</span>
              </div>
            </div>
          </section>

          {/* Quick Actions */}
          <section className="bg-white rounded-2xl p-5 shadow-sm border border-[#eae1d9]">
            <h3 className="font-headline-sm text-sm font-bold text-[#1f1b16] mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-[#785600]">flash_on</span>
              Aksi Cepat
            </h3>
            <div className="space-y-2">
              <button
                disabled
                title="Belum tersedia"
                className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] text-[#807666] font-label-sm text-xs font-bold border border-[#eae1d9] text-left flex items-center gap-2 opacity-60 cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px] text-[#807666]">print</span>
                <span>Cetak Buku Doa Mingguan — Belum tersedia</span>
              </button>
              <button
                disabled
                title="Belum tersedia"
                className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] text-[#807666] font-label-sm text-xs font-bold border border-[#eae1d9] text-left flex items-center gap-2 opacity-60 cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px] text-[#807666]">download</span>
                <span>Ekspor ke Excel — Belum tersedia</span>
              </button>
              <button
                disabled
                title="Belum tersedia"
                className="w-full px-3 py-2 rounded-xl bg-[#fbf2ea] text-[#807666] font-label-sm text-xs font-bold border border-[#eae1d9] text-left flex items-center gap-2 opacity-60 cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px] text-[#807666]">schedule</span>
                <span>Jadwal Jam Doa Syafaat — Belum tersedia</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}