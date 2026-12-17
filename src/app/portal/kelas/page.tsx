'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { usePortalData } from '@/lib/portal/usePortalData';
import { usePortalAuth } from '@/context/PortalAuthContext';

interface KelasRow {
  id: string;
  nama_kelas: string;
  guru_id: string;
  guru_nama: string;
  jadwal_ibadah: string;
  ruang: string;
  catatan: string;
  aktif: boolean;
}

interface GuruOption {
  id: string;
  nama: string;
  kelas_asuhan: string;
}

export default function PortalKelasPage() {
  const { user } = usePortalAuth();
  const [search, setSearch] = useState('');
  const [filterActive, setFilterActive] = useState<'all' | 'true' | 'false'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingKelas, setEditingKelas] = useState<KelasRow | null>(null);
  const [formData, setFormData] = useState({
    nama_kelas: '',
    guru_id: '',
    jadwal_ibadah: '',
    ruang: '',
    catatan: '',
    aktif: true,
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const { data: kelasData, isLoading, error, reload } = usePortalData<KelasRow[]>('/api/portal/manage?entity=kelas');
  const { data: guruOptions, isLoading: guruLoading } = usePortalData<GuruOption[]>('/api/portal/manage?entity=guru-options');

  const filteredKelas = useMemo(() => {
    if (!kelasData) return [];
    return kelasData.filter(k => {
      if (search && !k.nama_kelas.toLowerCase().includes(search.toLowerCase()) && !k.guru_nama.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterActive !== 'all' && k.aktif.toString() !== filterActive) return false;
      return true;
    });
  }, [kelasData, search, filterActive]);

  const openCreateModal = useCallback(() => {
    setEditingKelas(null);
    setFormData({ nama_kelas: '', guru_id: '', jadwal_ibadah: '', ruang: '', catatan: '', aktif: true });
    setSaveError(null);
    setShowModal(true);
  }, []);

  const openEditModal = useCallback((kelas: KelasRow) => {
    setEditingKelas(kelas);
    setFormData({
      nama_kelas: kelas.nama_kelas,
      guru_id: kelas.guru_id,
      jadwal_ibadah: kelas.jadwal_ibadah,
      ruang: kelas.ruang,
      catatan: kelas.catatan,
      aktif: kelas.aktif,
    });
    setSaveError(null);
    setShowModal(true);
  }, []);

  const closeModal = useCallback(() => {
    setShowModal(false);
    setEditingKelas(null);
  }, []);

  const handleSave = useCallback(async () => {
    if (!formData.nama_kelas.trim()) {
      setSaveError('Nama kelas wajib diisi');
      return;
    }
    if (!formData.guru_id) {
      setSaveError('Guru wajib dipilih');
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      const res = await fetch('/api/portal/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'kelas',
          op: 'kelas:save',
          payload: {
            id: editingKelas?.id,
            nama_kelas: formData.nama_kelas.trim(),
            guru_id: formData.guru_id,
            guru_nama: guruOptions?.find(g => g.id === formData.guru_id)?.nama || '',
            jadwal_ibadah: formData.jadwal_ibadah.trim(),
            ruang: formData.ruang.trim(),
            catatan: formData.catatan.trim(),
            aktif: formData.aktif,
          },
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || json.message || 'Gagal menyimpan kelas');
      }

      closeModal();
      reload();
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setSaving(false);
    }
  }, [formData, editingKelas, guruOptions, closeModal, reload]);

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm('Hapus kelas ini? Tindakan ini tidak dapat dibatalkan.')) return;

    try {
      const res = await fetch('/api/portal/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'kelas', op: 'kelas:delete', payload: { id } }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Gagal menghapus kelas');
      reload();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Terjadi kesalahan');
    }
  }, [reload]);

  return (
    <div className="min-h-screen bg-[#fff8f3] text-[#1f1b16] font-body-md antialiased">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-[#1f1b16]">Kelola Kelas</h1>
            <p className="text-[#6b5b4d] mt-1">Daftar kelas kategorial dan pengajar</p>
          </div>
          <button
            onClick={openCreateModal}
            className="px-4 py-2 bg-[#c8a97e] text-white rounded-lg hover:bg-[#b8986e] transition-colors flex items-center gap-2 justify-center"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            Tambah Kelas
          </button>
        </div>

        <div className="bg-white rounded-xl border border-[#e8dfd4] shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-[#e8dfd4]">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Cari</label>
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Nama kelas, guru..."
                  className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                />
              </div>
              <div className="flex-1 sm:w-48">
                <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Status</label>
                <select
                  value={filterActive}
                  onChange={e => setFilterActive(e.target.value as 'all' | 'true' | 'false')}
                  className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                >
                  <option value="all">Semua</option>
                  <option value="true">Aktif</option>
                  <option value="false">Tidak Aktif</option>
                </select>
              </div>
            </div>
          </div>

          {isLoading && (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#c8a97e]" aria-label="Loading"></div>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 border-b border-red-200 text-red-700">{error}</div>
          )}

          {!isLoading && !error && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#faf7f3] text-left text-[#6b5b4d]">
                    <th className="px-4 py-3 font-medium">ID</th>
                    <th className="px-4 py-3 font-medium">Nama Kelas</th>
                    <th className="px-4 py-3 font-medium">Guru</th>
                    <th className="px-4 py-3 font-medium">Jadwal Ibadah</th>
                    <th className="px-4 py-3 font-medium">Ruang</th>
                    <th className="px-4 py-3 font-medium">Catatan</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8dfd4]">
                  {filteredKelas.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-[#6b5b4d]">Tidak ada data kelas</td>
                    </tr>
                  ) : (
                    filteredKelas.map(kelas => (
                      <tr key={kelas.id} className="hover:bg-[#faf7f3]">
                        <td className="px-4 py-3 font-mono text-xs text-[#6b5b4d]">{kelas.id}</td>
                        <td className="px-4 py-3 font-medium">{kelas.nama_kelas}</td>
                        <td className="px-4 py-3">{kelas.guru_nama || '—'}</td>
                        <td className="px-4 py-3 text-[#6b5b4d]">{kelas.jadwal_ibadah || '—'}</td>
                        <td className="px-4 py-3 text-[#6b5b4d]">{kelas.ruang || '—'}</td>
                        <td className="px-4 py-3 text-[#6b5b4d] max-w-xs truncate">{kelas.catatan || '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${kelas.aktif ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                            {kelas.aktif ? 'Aktif' : 'Tidak Aktif'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openEditModal(kelas)}
                              className="px-3 py-1.5 text-sm border border-[#e8dfd4] rounded-lg text-[#6b5b4d] hover:bg-[#faf7f3] transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(kelas.id)}
                              className="px-3 py-1.5 text-sm border border-red-300 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30" onClick={closeModal}>
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-[#e8dfd4] flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[#1f1b16]">{editingKelas ? 'Edit Kelas' : 'Tambah Kelas'}</h2>
                <button onClick={closeModal} className="text-[#6b5b4d] hover:text-[#1f1b16]">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
              <div className="p-6 space-y-4">
                {saveError && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{saveError}</div>}
                
                <div>
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Nama Kelas <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={formData.nama_kelas}
                    onChange={e => setFormData({ ...formData, nama_kelas: e.target.value })}
                    placeholder="Contoh: KAT-01"
                    className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Guru <span className="text-red-500">*</span></label>
                  <select
                    value={formData.guru_id}
                    onChange={e => setFormData({ ...formData, guru_id: e.target.value })}
                    className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  >
                    <option value="">Pilih guru...</option>
                    {guruOptions?.map(guru => (
                      <option key={guru.id} value={guru.id}>{guru.nama} ({guru.kelas_asuhan || '—'})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Jadwal Ibadah</label>
                  <input
                    type="text"
                    value={formData.jadwal_ibadah}
                    onChange={e => setFormData({ ...formData, jadwal_ibadah: e.target.value })}
                    placeholder="Contoh: Minggu, 09:00 WIB"
                    className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Ruang</label>
                  <input
                    type="text"
                    value={formData.ruang}
                    onChange={e => setFormData({ ...formData, ruang: e.target.value })}
                    placeholder="Contoh: Ruang 101"
                    className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Catatan</label>
                  <textarea
                    value={formData.catatan}
                    onChange={e => setFormData({ ...formData, catatan: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="aktif"
                    checked={formData.aktif}
                    onChange={e => setFormData({ ...formData, aktif: e.target.checked })}
                    className="w-4 h-4 text-[#c8a97e] border-[#e8dfd4] rounded focus:ring-[#c8a97e]"
                  />
                  <label htmlFor="aktif" className="text-sm text-[#1f1b16]">Aktif</label>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-[#e8dfd4]">
                  <button
                    onClick={closeModal}
                    className="px-4 py-2 border border-[#e8dfd4] rounded-lg text-sm text-[#6b5b4d] hover:bg-[#faf7f3] transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="px-4 py-2 bg-[#c8a97e] text-white rounded-lg text-sm hover:bg-[#b8986e] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {saving ? (
                      <>
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                        Menyimpan...
                      </>
                    ) : (
                      'Simpan'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}