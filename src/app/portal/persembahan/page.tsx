'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { usePortalData } from '@/lib/portal/usePortalData';
import { useWriteClaim } from '@/lib/portal/useWriteClaim';
import { WriteClaimModal } from '@/components/portal/WriteClaimModal';
import { usePortalAuth } from '@/context/PortalAuthContext';

interface PersembahanRow {
  id: string;
  tanggal_ibadah: string;
  kelas_kategorial: string;
  nominal_rupiah: number;
  kategori: string;
  metode: string;
  bukti_url: string;
  catatan: string;
  status_setor_bendahara: string;
  verified_by: string;
  verified_at: string;
  guru_pencatat: string;
  waktu_submit: string;
}

interface PresensiSesiRow {
  id: string;
  tanggal_ibadah: string;
  kelas_kategorial: string;
  status: 'Buka' | 'Final';
  dibuka_oleh_id: string;
  dibuka_oleh_nama: string;
  dibuka_pada: string;
  difinalisasi_oleh_id: string;
  difinalisasi_oleh_nama: string;
  difinalisasi_pada: string;
  alasan: string;
  updated_at: string;
}

type StatusSetor = 'Belum' | 'Diverifikasi' | 'Ditolak';

export default function PortalPersembahanPage() {
  const { user } = usePortalAuth();
  const [filterDate, setFilterDate] = useState('');
  const [filterKelas, setFilterKelas] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingPersembahan, setEditingPersembahan] = useState<PersembahanRow | null>(null);
  const [formData, setFormData] = useState({
    tanggal_ibadah: '',
    kelas_kategorial: '',
    nominal_rupiah: '',
    kategori: 'Umum',
    metode: 'Tunai',
    bukti_url: '',
    catatan: '',
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [claimScope, setClaimScope] = useState<string>('');
  const [claimScopeLabel, setClaimScopeLabel] = useState<string>('');
  const [showClaimModal, setShowClaimModal] = useState(false);

  const { data: persembahanData, isLoading, error, reload } = usePortalData<PersembahanRow[]>('/api/portal/manage?entity=persembahan');
  const { data: sesiData } = usePortalData<PresensiSesiRow[]>('/api/portal/manage?entity=presensi-sesi');

  // Get unique dates and classes for filters
  const availableDates = useMemo(() => {
    if (!persembahanData) return [];
    return [...new Set(persembahanData.map(p => p.tanggal_ibadah))].sort().reverse();
  }, [persembahanData]);

  const availableKelas = useMemo(() => {
    if (!persembahanData) return [];
    return [...new Set(persembahanData.map(p => p.kelas_kategorial))].sort();
  }, [persembahanData]);

  const filteredPersembahan = useMemo(() => {
    if (!persembahanData) return [];
    return persembahanData.filter(p => {
      if (filterDate && p.tanggal_ibadah !== filterDate) return false;
      if (filterKelas && p.kelas_kategorial !== filterKelas) return false;
      return true;
    });
  }, [persembahanData, filterDate, filterKelas]);

  const totalNominal = useMemo(() => {
    return filteredPersembahan.reduce((sum, p) => sum + (p.nominal_rupiah || 0), 0);
  }, [filteredPersembahan]);

  const isSessionFinal = useCallback((tanggal: string, kelas: string) => {
    if (!sesiData) return false;
    const sesi = sesiData.find(s => s.tanggal_ibadah === tanggal && s.kelas_kategorial === kelas);
    return sesi?.status === 'Final';
  }, [sesiData]);

  // Claim hook for write scope
  const claim = useWriteClaim({
    scope: claimScope,
    scopeLabel: claimScopeLabel,
    enabled: !!claimScope,
  });

  useEffect(() => {
    if (showForm && !editingPersembahan && formData.tanggal_ibadah && formData.kelas_kategorial) {
      setClaimScope(`persembahan:${formData.tanggal_ibadah}:${formData.kelas_kategorial}`);
      setClaimScopeLabel(`Persembahan ${formData.tanggal_ibadah} - ${formData.kelas_kategorial}`);
    } else if (!showForm) {
      setClaimScope('');
      setClaimScopeLabel('');
    }
  }, [showForm, editingPersembahan, formData.tanggal_ibadah, formData.kelas_kategorial]);

  // Reset form when opening create modal
  useEffect(() => {
    if (showForm && !editingPersembahan) {
      setFormData({
        tanggal_ibadah: '',
        kelas_kategorial: '',
        nominal_rupiah: '',
        kategori: 'Umum',
        metode: 'Tunai',
        bukti_url: '',
        catatan: '',
      });
      setSaveError(null);
    }
  }, [showForm, editingPersembahan]);

  const openCreateModal = useCallback(() => {
    setEditingPersembahan(null);
    setShowForm(true);
  }, []);

  const openEditModal = useCallback((p: PersembahanRow) => {
    setEditingPersembahan(p);
    setFormData({
      tanggal_ibadah: p.tanggal_ibadah,
      kelas_kategorial: p.kelas_kategorial,
      nominal_rupiah: String(p.nominal_rupiah),
      kategori: p.kategori ?? 'Umum',
      metode: p.metode ?? 'Tunai',
      bukti_url: p.bukti_url ?? '',
      catatan: p.catatan ?? '',
    });
    setSaveError(null);
    setShowForm(true);
  }, []);

  const closeForm = useCallback(() => {
    setShowForm(false);
    setEditingPersembahan(null);
  }, []);

  const handleVerify = useCallback(async (id: string, status: StatusSetor, catatan?: string) => {
    try {
      const res = await fetch('/api/portal/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'persembahan',
          op: 'persembahan:verify',
          payload: { id, status_setor_bendahara: status, catatan },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Gagal memverifikasi');
      reload();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Terjadi kesalahan');
    }
  }, [reload]);

  const handleUpdateMeta = useCallback(async (id: string, meta: { kategori?: string; metode?: string; bukti_url?: string; catatan?: string }) => {
    try {
      const res = await fetch('/api/portal/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'persembahan',
          op: 'persembahan:updateMeta',
          payload: { id, ...meta },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Gagal mengupdate');
      reload();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Terjadi kesalahan');
    }
  }, [reload]);

  const handleSubmitPersembahan = useCallback(async () => {
    setSaveError(null);

    if (editingPersembahan) {
      setSaving(true);
      try {
        const res = await fetch('/api/portal/manage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            entity: 'persembahan',
            op: 'persembahan:updateMeta',
            payload: {
              id: editingPersembahan.id,
              kategori: formData.kategori,
              metode: formData.metode,
              bukti_url: formData.bukti_url,
              catatan: formData.catatan,
            },
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Gagal mengupdate persembahan');
        closeForm();
        reload();
      } catch (err: unknown) {
        setSaveError(err instanceof Error ? err.message : 'Terjadi kesalahan');
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!formData.tanggal_ibadah || !formData.kelas_kategorial) {
      setSaveError('Tanggal dan kelas wajib diisi');
      return;
    }
    const nominal = Number(formData.nominal_rupiah);
    if (isNaN(nominal) || nominal < 0) {
      setSaveError('Nominal harus berupa angka valid');
      return;
    }
    if (isSessionFinal(formData.tanggal_ibadah, formData.kelas_kategorial)) {
      setSaveError('Presensi sudah difinalisasi untuk tanggal dan kelas ini');
      return;
    }

    setSaving(true);
    try {
      const scope = `persembahan:${formData.tanggal_ibadah}:${formData.kelas_kategorial}`;
      const label = `Persembahan ${formData.tanggal_ibadah} - ${formData.kelas_kategorial}`;
      const claimResult = await claim.claimNow(scope, label);
      if (!claimResult.success) {
        if (claimResult.claim) {
          claim.applyConflict(claimResult.claim);
          setShowClaimModal(true);
        }
        setSaveError(claimResult.message || 'Gagal mendapatkan klaim tulis');
        return;
      }

      const res = await fetch('/api/portal/write/persembahan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tanggal_ibadah: formData.tanggal_ibadah,
          kelas_kategorial: formData.kelas_kategorial,
          nominal_rupiah: nominal,
          kategori: formData.kategori,
          metode: formData.metode,
          bukti_url: formData.bukti_url,
          catatan: formData.catatan,
          guru_pencatat: user?.nama || '',
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        if (json.code && String(json.code).startsWith('CLAIM_')) {
          if (json.claim) {
            claim.applyConflict(json.claim as { scope_key: string; scope_label: string; owner_id: string; owner_nama: string; owner_role: string; owner_whatsapp: string; claimed_at: string | number; expires_at: number });
            setShowClaimModal(true);
          }
          setSaveError(json.message || json.error || 'Klaim konflik');
          return;
        }
        throw new Error(json.error || json.message || 'Gagal menyimpan persembahan');
      }

      closeForm();
      reload();
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setSaving(false);
    }
  }, [formData, editingPersembahan, isSessionFinal, user, claim, closeForm, reload]);

  const getStatusBadge = (status: string) => {
    const base = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';
    switch (status) {
      case 'Diverifikasi': return `${base} bg-green-100 text-green-800`;
      case 'Ditolak': return `${base} bg-red-100 text-red-800`;
      default: return `${base} bg-amber-100 text-amber-800`;
    }
  };

  const formatRupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

  return (
    <div className="min-h-screen bg-[#fff8f3] text-[#1f1b16] font-body-md antialiased">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-[#1f1b16]">Persembahan Kelas</h1>
            <p className="text-[#6b5b4d] mt-1">Kelola catatan persembahan per kelas</p>
          </div>
          <button
            onClick={openCreateModal}
            className="px-4 py-2 bg-[#c8a97e] text-white rounded-lg hover:bg-[#b8986e] transition-colors flex items-center gap-2 justify-center"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            Catat Persembahan
          </button>
        </div>

        <div className="bg-white rounded-xl border border-[#e8dfd4] shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-[#e8dfd4]">
            <div className="flex flex-col sm:flex-row gap-4 mb-4">
              <div className="flex-1 sm:w-64">
                <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Tanggal</label>
                <select
                  value={filterDate}
                  onChange={e => setFilterDate(e.target.value)}
                  className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                >
                  <option value="">Semua Tanggal</option>
                  {availableDates.map(d => <option key={d} value={d}>{new Date(d).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</option>)}
                </select>
              </div>
              <div className="flex-1 sm:w-64">
                <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Kelas</label>
                <select
                  value={filterKelas}
                  onChange={e => setFilterKelas(e.target.value)}
                  className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                >
                  <option value="">Semua Kelas</option>
                  {availableKelas.map(k => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm text-[#6b5b4d]">
                Total: <span className="font-semibold text-[#1f1b16]">{formatRupiah(totalNominal)}</span> dari {filteredPersembahan.length} catatan
              </div>
              <button
                onClick={reload}
                disabled={isLoading}
                className="px-3 py-1.5 border border-[#e8dfd4] rounded-lg text-sm text-[#6b5b4d] hover:bg-[#faf7f3] disabled:opacity-50"
              >
                Refresh
              </button>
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
                    <th className="px-4 py-3 font-medium">Tanggal</th>
                    <th className="px-4 py-3 font-medium">Kelas</th>
                    <th className="px-4 py-3 font-medium">Nominal</th>
                    <th className="px-4 py-3 font-medium">Kategori</th>
                    <th className="px-4 py-3 font-medium">Metode</th>
                    <th className="px-4 py-3 font-medium">Status Setor</th>
                    <th className="px-4 py-3 font-medium">Pencatat</th>
                    <th className="px-4 py-3 font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8dfd4]">
                  {filteredPersembahan.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-[#6b5b4d]">Tidak ada data persembahan</td>
                    </tr>
                  ) : (
                    filteredPersembahan.map(p => (
                      <tr key={p.id} className="hover:bg-[#faf7f3]">
                        <td className="px-4 py-3 font-mono text-xs text-[#6b5b4d]">{p.id}</td>
                        <td className="px-4 py-3 whitespace-nowrap">{new Date(p.tanggal_ibadah).toLocaleDateString('id-ID')}</td>
                        <td className="px-4 py-3">{p.kelas_kategorial}</td>
                        <td className="px-4 py-3 font-medium text-[#1f1b16]">{formatRupiah(p.nominal_rupiah)}</td>
                        <td className="px-4 py-3 text-[#6b5b4d]">{p.kategori || '—'}</td>
                        <td className="px-4 py-3 text-[#6b5b4d]">{p.metode || '—'}</td>
                        <td className="px-4 py-3">{getStatusBadge(p.status_setor_bendahara || 'Belum')}</td>
                        <td className="px-4 py-3 text-[#6b5b4d]">{p.guru_pencatat || '—'}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {['Gembala', 'Sekretariat'].includes(user?.role || '') && (
                              <>
                                <select
                                  value={p.status_setor_bendahara || 'Belum'}
                                  onChange={e => handleVerify(p.id, e.target.value as StatusSetor)}
                                  className="px-2 py-1 text-xs border border-[#e8dfd4] rounded bg-white text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#c8a97e]"
                                >
                                  <option value="Belum">Belum</option>
                                  <option value="Diverifikasi">Diverifikasi</option>
                                  <option value="Ditolak">Ditolak</option>
                                </select>
                                <button
                                  onClick={() => {
                                    const newCatatan = prompt('Catatan verifikasi:', p.catatan);
                                    if (newCatatan !== null) handleVerify(p.id, p.status_setor_bendahara as StatusSetor, newCatatan);
                                  }}
                                  className="px-2 py-1 text-xs border border-blue-300 rounded text-blue-600 hover:bg-blue-50"
                                  title="Edit catatan"
                                >
                                  📝
                                </button>
                              </>
                            )}
                            {['Gembala', 'Sekretariat'].includes(user?.role || '') && (
                              <button
                                onClick={() => {
                                  const newKategori = prompt('Kategori:', p.kategori);
                                  const newMetode = prompt('Metode:', p.metode);
                                  const newBukti = prompt('Bukti URL:', p.bukti_url);
                                  const newCatatan = prompt('Catatan:', p.catatan);
                                  if (newKategori || newMetode || newBukti || newCatatan) {
                                    handleUpdateMeta(p.id, {
                                      kategori: newKategori ?? undefined,
                                      metode: newMetode ?? undefined,
                                      bukti_url: newBukti ?? undefined,
                                      catatan: newCatatan ?? undefined,
                                    });
                                  }
                                }}
                                className="px-2 py-1 text-xs border border-amber-300 rounded text-amber-600 hover:bg-amber-50"
                                title="Edit meta"
                              >
                                ✏️
                              </button>
                            )}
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

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30" onClick={closeForm}>
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-[#e8dfd4] flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[#1f1b16]">{editingPersembahan ? 'Edit Persembahan' : 'Catat Persembahan Baru'}</h2>
                <button onClick={closeForm} className="text-[#6b5b4d] hover:text-[#1f1b16]">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
              <div className="p-6 space-y-4">
                {saveError && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{saveError}</div>}

                <div>
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Tanggal Ibadah <span className="text-red-500">*</span></label>
                  <input
                    type="date"
                    value={formData.tanggal_ibadah}
                    onChange={e => setFormData({ ...formData, tanggal_ibadah: e.target.value })}
                    className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Kelas Kategorial <span className="text-red-500">*</span></label>
                  <select
                    value={formData.kelas_kategorial}
                    onChange={e => setFormData({ ...formData, kelas_kategorial: e.target.value })}
                    className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  >
                    <option value="">Pilih kelas...</option>
                    {availableKelas.map(k => <option key={k} value={k}>{k}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Nominal (Rp) <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={formData.nominal_rupiah}
                    onChange={e => setFormData({ ...formData, nominal_rupiah: e.target.value })}
                    placeholder="Contoh: 50000"
                    className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Kategori</label>
                  <select
                    value={formData.kategori}
                    onChange={e => setFormData({ ...formData, kategori: e.target.value })}
                    className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  >
                    <option value="Umum">Umum</option>
                    <option value="Desa">Desa</option>
                    <option value="Khusus">Khusus</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Metode</label>
                  <select
                    value={formData.metode}
                    onChange={e => setFormData({ ...formData, metode: e.target.value })}
                    className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  >
                    <option value="Tunai">Tunai</option>
                    <option value="Transfer">Transfer</option>
                    <option value="QRIS">QRIS</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Bukti URL</label>
                  <input
                    type="url"
                    value={formData.bukti_url}
                    onChange={e => setFormData({ ...formData, bukti_url: e.target.value })}
                    placeholder="https://..."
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

                <div className="flex justify-end gap-3 pt-4 border-t border-[#e8dfd4]">
                  <button
                    onClick={closeForm}
                    className="px-4 py-2 border border-[#e8dfd4] rounded-lg text-sm text-[#6b5b4d] hover:bg-[#faf7f3] transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleSubmitPersembahan}
                    disabled={saving}
                    className="px-4 py-2 bg-[#c8a97e] text-white rounded-lg text-sm hover:bg-[#b8986e] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {saving ? (
                      <>
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                        Menyimpan...
                      </>
                    ) : (
                      editingPersembahan ? 'Simpan Perubahan' : 'Simpan & Klaim'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {showClaimModal && claim.conflict && (
          <WriteClaimModal
            claim={claim.conflict}
            isTakenOver={false}
            onContact={() => {}}
            onTakeover={() => claim.takeover().then(() => setShowClaimModal(false))}
            onClose={() => { setShowClaimModal(false); claim.release(); }}
          />
        )}
      </div>
    </div>
  );
}