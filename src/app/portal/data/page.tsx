'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { usePortalData } from '@/lib/portal/usePortalData';

interface DataQuality {
  jemaat: { total: number; duplicates: number; missing_dob: number; missing_no_hp: number; missing_kelas: number; missing_cabang: number };
  users: { total: number; duplicates: number; missing_no_hp: number; missing_role: number };
}

interface BackupLog {
  id: string;
  created_at: string;
  created_by_id: string;
  created_by_nama: string;
  file_name: string;
  file_url: string;
  status: string;
}

interface ExportEntity {
  key: string;
  label: string;
  endpoint: string;
  params?: Record<string, string>;
}

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"') {
        if (input[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(cell); cell = '';
    } else if (ch === '\n') {
      row.push(cell); cell = '';
      if (row.some(v => v.length > 0)) rows.push(row);
      row = [];
    } else if (ch !== '\r') {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some(v => v.length > 0)) rows.push(row);
  if (rows.length < 2) return [];
  const headers = rows[0].map(h => h.trim());
  return rows.slice(1).map(values => {
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => { obj[h] = (values[i] ?? '').trim(); });
    return obj;
  });
}

export default function PortalDataPage() {
  const [dataQuality, setDataQuality] = useState<DataQuality | null>(null);
  const [isQualityLoading, setIsQualityLoading] = useState(true);
  const [backups, setBackups] = useState<BackupLog[]>([]);
  const [isBackupsLoading, setIsBackupsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'quality' | 'export' | 'import' | 'backup'>('quality');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<Record<string, string>[]>([]);
  const [importHeaders, setImportHeaders] = useState<string[]>([]);
  const [isImportLoading, setIsImportLoading] = useState(false);
  const [importDryRunResult, setImportDryRunResult] = useState<{ received?: number; wouldAdd?: number; skipped?: number; to_import?: number; to_update?: number; errors?: unknown[] } | null>(null);
  const [showImportConfirm, setShowImportConfirm] = useState(false);
  const [isBackupCreating, setIsBackupCreating] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Fetch data quality
  useEffect(() => {
    const fetchQuality = async () => {
      setIsQualityLoading(true);
      try {
        const res = await fetch('/api/portal/manage?entity=data-quality', { credentials: 'same-origin' });
        const result = await res.json();
        if (result.success && result.data) {
          const d = result.data;
          if (d.jemaat && d.users) {
            setDataQuality(d);
          } else if (d.counts) {
            setDataQuality({
              jemaat: {
                total: d.counts.jemaat || 0,
                duplicates: Array.isArray(d.duplicates_jemaat) ? d.duplicates_jemaat.length : 0,
                missing_dob: d.missing?.dob || 0,
                missing_no_hp: d.missing?.no_hp || 0,
                missing_kelas: d.missing?.kelas || 0,
                missing_cabang: d.missing?.cabang || 0,
              },
              users: {
                total: d.counts.users || 0,
                duplicates: Array.isArray(d.duplicates_users) ? d.duplicates_users.length : 0,
                missing_no_hp: d.missing?.user_phone || 0,
                missing_role: 0,
              },
            });
          }
        }
      } catch {
        showToast('Gagal memuat data quality', 'error');
      } finally {
        setIsQualityLoading(false);
      }
    };
    fetchQuality();
  }, [showToast]);

  // Fetch backups
  useEffect(() => {
    const fetchBackups = async () => {
      setIsBackupsLoading(true);
      try {
        const res = await fetch('/api/portal/manage?entity=backups', { credentials: 'same-origin' });
        const result = await res.json();
        if (result.success && result.data) {
          setBackups(result.data);
        }
      } catch {
        showToast('Gagal memuat daftar backup', 'error');
      } finally {
        setIsBackupsLoading(false);
      }
    };
    fetchBackups();
  }, [showToast]);

  const exportEntities: ExportEntity[] = [
    { key: 'jemaat', label: 'Jemaat (Sensus)', endpoint: '/api/portal/data/sensus' },
    { key: 'users', label: 'Users', endpoint: '/api/portal/data/users' },
    { key: 'presensi', label: 'Presensi', endpoint: '/api/portal/data/presensi' },
    { key: 'persembahan', label: 'Persembahan', endpoint: '/api/portal/data/persembahan' },
    { key: 'tamu', label: 'Tamu', endpoint: '/api/portal/data/tamu' },
    { key: 'doa', label: 'Pokok Doa', endpoint: '/api/portal/data/doa' },
    { key: 'roster', label: 'Roster', endpoint: '/api/portal/data/roster' },
    { key: 'audit', label: 'Audit Log', endpoint: '/api/portal/manage', params: { entity: 'audit', limit: '1000' } },
    { key: 'claims', label: 'Claims', endpoint: '/api/portal/manage', params: { entity: 'claims' } },
    { key: 'notifikasi', label: 'Notifikasi', endpoint: '/api/portal/manage', params: { entity: 'notifikasi' } },
  ];

  const handleExport = useCallback(async (entity: ExportEntity) => {
    showToast(`Menyiapkan export ${entity.label}...`);
    try {
      const url = new URL(entity.endpoint, window.location.origin);
      if (entity.params) {
        Object.entries(entity.params).forEach(([k, v]) => url.searchParams.set(k, v));
      }
      const res = await fetch(url.toString(), { credentials: 'same-origin' });
      const result = await res.json();
      if (!result.success || !result.data) {
        throw new Error(result.error || 'Export gagal');
      }
      const data = Array.isArray(result.data) ? result.data : [result.data];
      if (data.length === 0) {
        showToast('Tidak ada data untuk diekspor', 'error');
        return;
      }
      const headers = Object.keys(data[0]);
      const rows = data.map((item: Record<string, unknown>) => headers.map(h => `"${String(item[h] ?? '').replace(/"/g, '""')}"`));
      const csv = [headers.map(h => `"${h}"`).join(','), ...rows.map((r: string[]) => r.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${entity.key}-${new Date().toISOString().slice(0,10)}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
      showToast(`${entity.label} berhasil diekspor`);
    } catch (e) {
      showToast(`Export ${entity.label} gagal: ${e instanceof Error ? e.message : 'Unknown error'}`, 'error');
    }
  }, [showToast]);

  const handleImportFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        let parsed: Record<string, string>[];
        if (file.name.endsWith('.json')) {
          parsed = JSON.parse(content);
        } else if (file.name.endsWith('.csv')) {
          parsed = parseCsv(content);
        } else {
          showToast('Format file tidak didukung (CSV/JSON)', 'error');
          return;
        }
        if (!Array.isArray(parsed) || parsed.length === 0) {
          showToast('File kosong atau format tidak valid', 'error');
          return;
        }
        setImportHeaders(Object.keys(parsed[0]));
        setImportPreview(parsed.slice(0, 5));
        setImportDryRunResult(null);
        setShowImportConfirm(false);
      } catch (err) {
        showToast(`Gagal parse file: ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
      }
    };
    reader.readAsText(file);
  }, [showToast]);

  const handleImportDryRun = useCallback(async () => {
    if (!importFile) return;
    setIsImportLoading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const content = event.target?.result as string;
          let parsed: Record<string, string>[];
          if (importFile.name.endsWith('.json')) {
            parsed = JSON.parse(content);
          } else {
            const lines = content.trim().split('\n');
            const headers = lines[0].split(',').map(h => h.replace(/^"|"$/g, '').trim());
            parsed = lines.slice(1).map(line => {
              const values = line.split(',').map(v => v.replace(/^"|"$/g, '').trim());
              const obj: Record<string, string> = {};
              headers.forEach((h, i) => { obj[h] = values[i] ?? ''; });
              return obj;
            });
          }
          const res = await fetch('/api/portal/manage', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ entity: 'jemaat', op: 'jemaat:import', payload: { rows: parsed, dryRun: true } }),
          });
          const result = await res.json();
          if (result.success) {
            setImportDryRunResult(result.data);
            setShowImportConfirm(true);
            showToast('Dry run berhasil - cek hasil di bawah');
          } else {
            showToast(`Dry run gagal: ${result.error || 'Unknown error'}`, 'error');
          }
        } catch (err) {
          showToast(`Dry run error: ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
        } finally {
          setIsImportLoading(false);
        }
      };
      reader.readAsText(importFile);
    } catch {
      setIsImportLoading(false);
      showToast('Gagal memulai dry run', 'error');
    }
  }, [importFile, showToast]);

  const handleImportConfirm = useCallback(async () => {
    if (!importFile || !importDryRunResult) return;
    setIsImportLoading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const content = event.target?.result as string;
          let parsed: Record<string, string>[];
          if (importFile.name.endsWith('.json')) {
            parsed = JSON.parse(content);
          } else {
            const lines = content.trim().split('\n');
            const headers = lines[0].split(',').map(h => h.replace(/^"|"$/g, '').trim());
            parsed = lines.slice(1).map(line => {
              const values = line.split(',').map(v => v.replace(/^"|"$/g, '').trim());
              const obj: Record<string, string> = {};
              headers.forEach((h, i) => { obj[h] = values[i] ?? ''; });
              return obj;
            });
          }
          const res = await fetch('/api/portal/manage', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ entity: 'jemaat', op: 'jemaat:import', payload: { rows: parsed, dryRun: false } }),
          });
          const result = await res.json();
          if (result.success) {
            showToast(`Import berhasil: ${result.data?.added ?? result.data?.wouldAdd ?? 0} baris ditambahkan, ${result.data?.skipped ?? 0} dilewati`);
            setImportFile(null);
            setImportPreview([]);
            setImportHeaders([]);
            setImportDryRunResult(null);
            setShowImportConfirm(false);
            (document.getElementById('import-file-input') as HTMLInputElement).value = '';
          } else {
            showToast(`Import gagal: ${result.error || 'Unknown error'}`, 'error');
          }
        } catch (err) {
          showToast(`Import error: ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
        } finally {
          setIsImportLoading(false);
        }
      };
      reader.readAsText(importFile);
    } catch {
      setIsImportLoading(false);
      showToast('Gagal memulai import', 'error');
    }
  }, [importFile, importDryRunResult, showToast]);

  const handleBackupCreate = useCallback(async () => {
    setIsBackupCreating(true);
    try {
      const res = await fetch('/api/portal/manage', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'backup', op: 'backup:create', payload: {} }),
      });
      const result = await res.json();
      if (result.success) {
        showToast('Backup berhasil dibuat');
        const fetchRes = await fetch('/api/portal/manage?entity=backups', { credentials: 'same-origin' });
        const fetchResult = await fetchRes.json();
        if (fetchResult.success && fetchResult.data) {
          setBackups(fetchResult.data);
        }
      } else {
        showToast(`Backup gagal: ${result.error || 'Unknown error'}`, 'error');
      }
    } catch {
      showToast('Kesalahan jaringan saat backup', 'error');
    } finally {
      setIsBackupCreating(false);
    }
  }, [showToast]);

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
    } catch { return iso; }
  };

  return (
    <div className="flex flex-col w-full space-y-6">
      {/* Header */}
      <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex flex-col max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-2 text-[#785600] font-label-sm text-xs font-bold">
              <span className="material-symbols-outlined text-[16px]">storage</span>
              <span className="tracking-widest uppercase">Data &amp; Backup</span>
              <span className="inline-block w-1 h-1 rounded-full bg-[#807666]"></span>
              <span className="text-[#665d52]">Kelola Data, Ekspor, Impor, Backup</span>
            </div>
            <h1 className="font-headline-lg text-2xl md:text-3xl text-[#1f1b16] tracking-tight font-bold mb-2">
              Manajemen Data dan Backup Sistem
            </h1>
            <p className="font-body-md text-xs sm:text-sm text-[#665d52]">
              Kualitas data, ekspor per entitas, impor jemaat CSV/JSON, dan backup Google Spreadsheet.
            </p>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <section className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
        <div className="border-b border-[#eae1d9] overflow-x-auto">
          <nav className="flex gap-1 p-2 min-w-max" role="tablist" aria-label="Data tabs">
            {[
              { key: 'quality', label: 'Kualitas Data', icon: 'analytics' },
              { key: 'export', label: 'Ekspor CSV', icon: 'download' },
              { key: 'import', label: 'Impor Jemaat', icon: 'upload' },
              { key: 'backup', label: 'Backup', icon: 'backup' },
            ].map(tab => (
              <button
                key={tab.key}
                role="tab"
                aria-selected={activeTab === tab.key}
                onClick={() => setActiveTab(tab.key as typeof activeTab)}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  activeTab === tab.key
                    ? 'bg-[#785600] text-white shadow-sm'
                    : 'text-[#665d52] hover:bg-[#fbf2ea] hover:text-[#1f1b16]'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Quality Tab */}
        {activeTab === 'quality' && (
          <div className="p-4 md:p-6">
            {isQualityLoading ? (
              <div className="flex justify-center py-12">
                <span className="material-symbols-outlined text-[24px] text-[#785600] animate-spin">refresh</span>
              </div>
            ) : dataQuality ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Jemaat Quality */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9]">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
                      <span className="material-symbols-outlined text-[22px]">group</span>
                    </div>
                    <h3 className="font-headline-sm text-base font-bold text-[#1f1b16]">Jemaat</h3>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-[#665d52]">Total</span><span className="font-bold text-[#1f1b16]">{dataQuality.jemaat.total}</span></div>
                    <div className="flex justify-between"><span className="text-[#665d52]">Duplikat (HP/Nama)</span><span className={`font-bold ${dataQuality.jemaat.duplicates > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{dataQuality.jemaat.duplicates}</span></div>
                    <div className="flex justify-between"><span className="text-[#665d52]">Tgl Lahir Kosong</span><span className={`font-bold ${dataQuality.jemaat.missing_dob > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{dataQuality.jemaat.missing_dob}</span></div>
                    <div className="flex justify-between"><span className="text-[#665d52]">No HP Kosong</span><span className={`font-bold ${dataQuality.jemaat.missing_no_hp > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{dataQuality.jemaat.missing_no_hp}</span></div>
                    <div className="flex justify-between"><span className="text-[#665d52]">Kelas Kosong</span><span className={`font-bold ${dataQuality.jemaat.missing_kelas > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{dataQuality.jemaat.missing_kelas}</span></div>
                    <div className="flex justify-between"><span className="text-[#665d52]">Cabang Kosong</span><span className={`font-bold ${dataQuality.jemaat.missing_cabang > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{dataQuality.jemaat.missing_cabang}</span></div>
                  </div>
                </div>
                {/* Users Quality */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9]">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700">
                      <span className="material-symbols-outlined text-[22px]">person</span>
                    </div>
                    <h3 className="font-headline-sm text-base font-bold text-[#1f1b16]">Users</h3>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-[#665d52]">Total</span><span className="font-bold text-[#1f1b16]">{dataQuality.users.total}</span></div>
                    <div className="flex justify-between"><span className="text-[#665d52]">Duplikat HP</span><span className={`font-bold ${dataQuality.users.duplicates > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{dataQuality.users.duplicates}</span></div>
                    <div className="flex justify-between"><span className="text-[#665d52]">No HP Kosong</span><span className={`font-bold ${dataQuality.users.missing_no_hp > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{dataQuality.users.missing_no_hp}</span></div>
                    <div className="flex justify-between"><span className="text-[#665d52]">Role Kosong</span><span className={`font-bold ${dataQuality.users.missing_role > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{dataQuality.users.missing_role}</span></div>
                  </div>
                </div>
                {/* Summary Cards */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#eae1d9] lg:col-span-2">
                  <h3 className="font-headline-sm text-base font-bold text-[#1f1b16] mb-4">Ringkasan</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                      <p className="text-xs text-[#665d52]">Total Jemaat</p>
                      <p className="text-2xl font-bold text-emerald-700">{dataQuality.jemaat.total}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-rose-50 border border-rose-100">
                      <p className="text-xs text-[#665d52]">Total Users</p>
                      <p className="text-2xl font-bold text-rose-700">{dataQuality.users.total}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-100">
                      <p className="text-xs text-[#665d52]">Total Issue</p>
                      <p className="text-2xl font-bold text-amber-700">
                        {dataQuality.jemaat.duplicates + dataQuality.jemaat.missing_dob + dataQuality.jemaat.missing_no_hp + dataQuality.jemaat.missing_kelas + dataQuality.jemaat.missing_cabang + dataQuality.users.duplicates + dataQuality.users.missing_no_hp + dataQuality.users.missing_role}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#fbf2ea] border border-[#eae1d9]">
                      <p className="text-xs text-[#665d52]">Status</p>
                      <p className="text-lg font-bold text-[#785600]">
                        {(dataQuality.jemaat.duplicates + dataQuality.users.duplicates) > 0 ? 'Perlu Perbaikan' : 'Bersih'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-center text-[#665d52] py-8">Data quality tidak tersedia</p>
            )}
          </div>
        )}

        {/* Export Tab */}
        {activeTab === 'export' && (
          <div className="p-4 md:p-6">
            <p className="text-xs text-[#665d52] mb-4">Klik tombol untuk mengunduh data entitas sebagai file CSV.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {exportEntities.map(entity => (
                <button
                  key={entity.key}
                  onClick={() => handleExport(entity)}
                  className="p-4 rounded-xl bg-white border border-[#eae1d9] hover:bg-[#fbf2ea] hover:border-[#d2c5b2] transition-all text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#fbf2ea] flex items-center justify-center text-[#785600]">
                      <span className="material-symbols-outlined text-[20px]">table_chart</span>
                    </div>
                    <div>
                      <p className="font-body-md text-sm font-semibold text-[#1f1b16]">{entity.label}</p>
                      <p className="font-body-sm text-xs text-[#665d52]">{entity.endpoint}</p>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-[20px] text-[#785600] ml-auto">download</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Import Tab */}
        {activeTab === 'import' && (
          <div className="p-4 md:p-6 space-y-6">
            <div className="bg-white rounded-xl border border-[#eae1d9] p-5">
              <h3 className="font-headline-sm text-base font-bold text-[#1f1b16] mb-4">Impor Jemaat (CSV/JSON)</h3>
              <p className="text-xs text-[#665d52] mb-4">
                Format kolom CSV/JSON: id, nama_lengkap, no_hp, tanggal_lahir, jenis_kelamin, status_keanggotaan, kelas_kategorial, cabang, alamat, nama_ayah, nama_ibu, no_hp_ortu, catatan, foto_url
                (id opsional - auto JMT-#### jika kosong; cabang opsional).
              </p>
              <input
                id="import-file-input"
                type="file"
                accept=".csv,.json"
                onChange={handleImportFileChange}
                className="w-full px-4 py-3 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-sm focus:outline-none focus:ring-1 focus:ring-[#785600] cursor-pointer"
              />
              {importHeaders.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs text-[#665d52] mb-2">Kolom terdeteksi: {importHeaders.join(', ')}</p>
                  <p className="text-xs text-[#665d52] mb-2">Preview {importPreview.length} baris pertama:</p>
                  <div className="overflow-x-auto rounded-xl border border-[#eae1d9]">
                    <table className="w-full text-xs">
                      <thead className="bg-[#fbf2ea]">
                        <tr>{importHeaders.map(h => <th key={h} className="p-2 text-left border-b border-[#eae1d9]">{h}</th>)}</tr>
                      </thead>
                      <tbody>
                        {importPreview.map((row, i) => (
                          <tr key={i} className="border-b border-[#eae1d9]">{importHeaders.map(h => <td key={h} className="p-2">{String(row[h] ?? '')}</td>)}</tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {importDryRunResult && (
                <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <p className="font-semibold text-emerald-800 mb-1">Dry Run Berhasil</p>
                  <p className="text-xs text-emerald-700">
                    Akan diimpor: {importDryRunResult.wouldAdd ?? importDryRunResult.to_import ?? 0} baris baru, dilewati/duplikat: {importDryRunResult.skipped ?? 0}, update: {importDryRunResult.to_update ?? 0}, error: {importDryRunResult.errors?.length ?? 0}.
                  </p>
                  {(importDryRunResult.errors?.length ?? 0) > 0 && (
                    <details className="mt-2">
                      <summary className="text-xs text-emerald-700 cursor-pointer">Lihat error</summary>
                      <pre className="mt-1 text-[10px] text-emerald-900 bg-white p-2 rounded overflow-auto max-h-32">{JSON.stringify(importDryRunResult.errors, null, 2)}</pre>
                    </details>
                  )}
                </div>
              )}
              <div className="flex gap-3 mt-4">
                <button
                  onClick={handleImportDryRun}
                  disabled={!importFile || isImportLoading}
                  className="px-4 py-2 rounded-xl bg-[#785600] text-white hover:bg-[#5a4000] font-label-sm text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isImportLoading ? 'Memproses...' : 'Dry Run'}
                </button>
                {showImportConfirm && importDryRunResult && (
                  <button
                    onClick={handleImportConfirm}
                    disabled={isImportLoading}
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 font-label-sm text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isImportLoading ? 'Mengimpor...' : 'Konfirmasi Import'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Backup Tab */}
        {activeTab === 'backup' && (
          <div className="p-4 md:p-6 space-y-6">
            <div className="bg-white rounded-xl border border-[#eae1d9] p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                  <h3 className="font-headline-sm text-base font-bold text-[#1f1b16]">Backup Google Spreadsheet</h3>
                  <p className="text-xs text-[#665d52]">Membuat salinan spreadsheet ke Google Drive dan mencatat log backup.</p>
                </div>
                <button
                  onClick={handleBackupCreate}
                  disabled={isBackupCreating}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#785600] text-white hover:bg-[#5a4000] font-label-sm text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[18px]">backup</span>
                  <span>Backup Sekarang</span>
                </button>
              </div>
              {isBackupsLoading ? (
                <div className="flex justify-center py-8">
                  <span className="material-symbols-outlined text-[24px] text-[#785600] animate-spin">refresh</span>
                </div>
              ) : backups.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-[#eae1d9]">
                  <table className="w-full">
                    <thead className="bg-[#fbf2ea] text-left text-xs font-semibold text-[#665d52] uppercase tracking-wider">
                      <tr>
                        <th className="p-3">Tanggal</th>
                        <th className="p-3">Dibuat Oleh</th>
                        <th className="p-3">Nama File</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eae1d9]">
                      {backups.map(b => (
                        <tr key={b.id} className="hover:bg-[#fbfaf8]">
                          <td className="p-3 text-xs text-[#665d52]">{formatDate(b.created_at)}</td>
                          <td className="p-3 text-xs text-[#1f1b16]">{b.created_by_nama} ({b.created_by_id})</td>
                          <td className="p-3 text-xs text-[#1f1b16] font-mono">{b.file_name}</td>
                          <td className="p-3">
                            <span className={`px-2 py-1 rounded-full text-[10px] font-semibold ${
                              b.status === 'success' ? 'bg-emerald-100 text-emerald-800' :
                              b.status === 'failed' ? 'bg-rose-100 text-rose-800' :
                              'bg-amber-100 text-amber-800'
                            }`}>{b.status}</span>
                          </td>
                          <td className="p-3">
                            {b.file_url && (
                              <a href={b.file_url} target="_blank" rel="noopener noreferrer"
                                className="px-2 py-1 rounded-xl bg-[#fbf2ea] text-[#785600] font-label-sm text-xs font-bold hover:bg-[#f6ece4] border border-[#d2c5b2] transition-all whitespace-nowrap"
                              >
                                <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                                <span>Buka</span>
                              </a>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-center text-[#665d52] py-8">Belum ada backup</p>
              )}
            </div>
          </div>
        )}

      </section>

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 p-4 rounded-xl shadow-xl text-xs flex items-center gap-2.5 animate-in slide-in-from-bottom-4 duration-200 ${
          toast.type === 'success'
            ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border border-rose-200 text-rose-800'
        }`}>
          <span className="material-symbols-outlined text-[20px]">
            {toast.type === 'success' ? 'check_circle' : 'error'}
          </span>
          <span className="font-semibold">{toast.message}</span>
        </div>
      )}
    </div>
  );
}