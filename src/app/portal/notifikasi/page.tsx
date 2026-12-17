'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { usePortalData } from '@/lib/portal/usePortalData';
import { usePortalAuth } from '@/context/PortalAuthContext';

interface NotifikasiRow {
  id: string;
  dibuat_at: string;
  dibuat_oleh_id: string;
  dibuat_oleh_nama: string;
  tipe: string;
  target_role: string;
  target_kelas: string;
  target_cabang: string;
  judul: string;
  pesan: string;
  jadwal_kirim: string;
  status: 'Antri' | 'Terkirim' | 'Gagal' | 'Dibatalkan';
  gateway_response: string;
  retry_count: number;
  updated_at: string;
}

interface RecipientRow {
  user_id: string;
  nama: string;
  no_whatsapp: string;
  role: string;
  kelas_asuhan: string;
  cabang: string;
}

type NotifTipe = 'Umum' | 'Pengumuman' | 'Pengingat' | 'Darurat';

export default function PortalNotifikasiPage() {
  const { user } = usePortalAuth();
  const [activeTab, setActiveTab] = useState<'compose' | 'history'>('compose');
  const [formData, setFormData] = useState({
    tipe: 'Umum' as NotifTipe,
    target_role: '',
    target_kelas: '',
    target_cabang: '',
    judul: '',
    pesan: '',
    jadwal_kirim: '',
  });
  const [previewRecipients, setPreviewRecipients] = useState<RecipientRow[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: notifikasiData, isLoading, error, reload } = usePortalData<NotifikasiRow[]>('/api/portal/manage?entity=notifikasi');

  const availableRoles = ['Gembala', 'Sekretariat', 'Guru', 'Jemaat'];
  const availableTipes: NotifTipe[] = ['Umum', 'Pengumuman', 'Pengingat', 'Darurat'];

  // Generate WhatsApp link (normalize 08... / 62... / +62... to 62...)
  const generateWaLink = useCallback((phone: string, message: string) => {
    const digits = (phone || '').replace(/\D/g, '');
    const intl = digits.startsWith('62') ? digits : digits.startsWith('0') ? `62${digits.slice(1)}` : `62${digits}`;
    const encodedMessage = encodeURIComponent(message);
    return `https://wa.me/${intl}?text=${encodedMessage}`;
  }, []);

  const copyToClipboard = useCallback(async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      alert('Gagal menyalin ke clipboard');
    }
  }, []);

  const handlePreview = useCallback(async () => {
    if (!formData.tipe || !formData.target_role) {
      setSaveError('Tipe dan target role wajib dipilih untuk preview');
      return;
    }
    setPreviewLoading(true);
    setSaveError(null);
    try {
      const params = new URLSearchParams({
        entity: 'notification-recipients',
        role: formData.target_role,
      });
      if (formData.target_kelas) params.set('kelas', formData.target_kelas);
      if (formData.target_cabang) params.set('cabang', formData.target_cabang);
      const res = await fetch(`/api/portal/manage?${params.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Gagal memuat penerima');
      setPreviewRecipients(json.data || []);
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Terjadi kesalahan');
      setPreviewRecipients([]);
    } finally {
      setPreviewLoading(false);
    }
  }, [formData]);

  const handleCreate = useCallback(async () => {
    if (!formData.tipe || !formData.target_role || !formData.judul || !formData.pesan) {
      setSaveError('Tipe, target role, judul, dan pesan wajib diisi');
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/portal/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'notifikasi',
          op: 'notifikasi:create',
          payload: formData,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Gagal membuat notifikasi');
      setFormData({ tipe: 'Umum', target_role: '', target_kelas: '', target_cabang: '', judul: '', pesan: '', jadwal_kirim: '' });
      setPreviewRecipients([]);
      reload();
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setSaving(false);
    }
  }, [formData, reload]);

  const handleUpdateStatus = useCallback(async (id: string, status: NotifikasiRow['status'], catatan?: string) => {
    try {
      const res = await fetch('/api/portal/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'notifikasi',
          op: 'notifikasi:updateStatus',
          payload: { id, status, catatan },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Gagal update status');
      reload();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Terjadi kesalahan');
    }
  }, [reload]);

  const handleSend = useCallback(async (id: string) => {
    setSendError(null);
    try {
      const res = await fetch('/api/portal/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'notifikasi',
          op: 'notifikasi:send',
          payload: { id },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        if (json.code === 'WA_NOT_CONFIGURED') {
          setSendError('Gateway WhatsApp belum dikonfigurasi (WA_GATEWAY_URL tidak di-set di Script Properties).');
        } else {
          throw new Error(json.error || json.message || 'Gagal mengirim');
        }
        return;
      }
      reload();
    } catch (err: unknown) {
      setSendError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    }
  }, [reload]);

  const handleRetry = useCallback(async (id: string) => {
    try {
      const res = await fetch('/api/portal/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'notifikasi',
          op: 'notifikasi:retry',
          payload: { id },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Gagal retry');
      reload();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Terjadi kesalahan');
    }
  }, [reload]);

  const getStatusBadge = (status: string) => {
    const base = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';
    switch (status) {
      case 'Terkirim': return `${base} bg-green-100 text-green-800`;
      case 'Gagal': return `${base} bg-red-100 text-red-800`;
      case 'Dibatalkan': return `${base} bg-gray-100 text-gray-800`;
      default: return `${base} bg-amber-100 text-amber-800`;
    }
  };

  const formatDateTime = (iso: string) => new Date(iso).toLocaleString('id-ID');

  return (
    <div className="min-h-screen bg-[#fff8f3] text-[#1f1b16] font-body-md antialiased">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-[#1f1b16]">Notifikasi & Broadcast</h1>
          <p className="text-[#6b5b4d] mt-1">Kirim pesan WhatsApp ke jemaat dan pelayan</p>
        </div>

        <div className="bg-white rounded-xl border border-[#e8dfd4] shadow-sm overflow-hidden">
          <div className="border-b border-[#e8dfd4]">
            <nav className="flex -mb-px" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('compose')}
                className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'compose' ? 'border-[#c8a97e] text-[#c8a97e]' : 'border-transparent text-[#6b5b4d] hover:text-[#1f1b16] hover:border-[#e8dfd4]'}`}
              >
                Compose
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'history' ? 'border-[#c8a97e] text-[#c8a97e]' : 'border-transparent text-[#6b5b4d] hover:text-[#1f1b16] hover:border-[#e8dfd4]'}`}
              >
                Riwayat
              </button>
            </nav>
          </div>

          {activeTab === 'compose' && (
            <div className="p-4 sm:p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-[#1f1b16] border-b border-[#e8dfd4] pb-2">Template Pesan</h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Tipe <span className="text-red-500">*</span></label>
                    <select
                      value={formData.tipe}
                      onChange={e => setFormData({ ...formData, tipe: e.target.value as NotifTipe })}
                      className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                    >
                      {availableTipes.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Target Role <span className="text-red-500">*</span></label>
                    <select
                      value={formData.target_role}
                      onChange={e => setFormData({ ...formData, target_role: e.target.value })}
                      className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                    >
                      <option value="">Pilih role...</option>
                      {availableRoles.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Target Kelas (opsional)</label>
                    <input
                      type="text"
                      value={formData.target_kelas}
                      onChange={e => setFormData({ ...formData, target_kelas: e.target.value })}
                      placeholder="Contoh: KAT-01"
                      className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Target Cabang (opsional)</label>
                    <input
                      type="text"
                      value={formData.target_cabang}
                      onChange={e => setFormData({ ...formData, target_cabang: e.target.value })}
                      placeholder="Contoh: Pusat"
                      className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Judul <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      value={formData.judul}
                      onChange={e => setFormData({ ...formData, judul: e.target.value })}
                      placeholder="Judul notifikasi"
                      className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Pesan <span className="text-red-500">*</span></label>
                    <textarea
                      value={formData.pesan}
                      onChange={e => setFormData({ ...formData, pesan: e.target.value })}
                      rows={5}
                      placeholder="Isi pesan yang akan dikirim..."
                      className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Jadwal Kirim (opsional)</label>
                    <input
                      type="datetime-local"
                      value={formData.jadwal_kirim}
                      onChange={e => setFormData({ ...formData, jadwal_kirim: e.target.value })}
                      className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                    />
                    <p className="text-xs text-[#6b5b4d] mt-1">Kosongkan untuk kirim segera</p>
                  </div>

                  {saveError && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{saveError}</div>}
                  {sendError && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{sendError}</div>}

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={handlePreview}
                      disabled={previewLoading}
                      className="px-4 py-2 border border-[#e8dfd4] rounded-lg text-sm text-[#6b5b4d] hover:bg-[#faf7f3] transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      {previewLoading ? (
                        <>
                          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                          Memuat...
                        </>
                      ) : (
                        'Preview Penerima'
                      )}
                    </button>
                    <button
                      onClick={handleCreate}
                      disabled={saving}
                      className="px-4 py-2 bg-[#c8a97e] text-white rounded-lg text-sm hover:bg-[#b8986e] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {saving ? (
                        <>
                          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                          Menyimpan...
                        </>
                      ) : (
                        'Simpan & Antrikan'
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-[#1f1b16] border-b border-[#e8dfd4] pb-2">Preview Penerima</h3>
                  {previewLoading && (
                    <div className="flex justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#c8a97e]" aria-label="Loading"></div>
                    </div>
                  )}
                  {!previewLoading && previewRecipients.length === 0 && (
                    <div className="text-center py-8 text-[#6b5b4d]">
                      <p>Klik "Preview Penerima" untuk melihat daftar penerima</p>
                      <p className="text-sm mt-1">Berdasarkan target role, kelas, dan cabang</p>
                    </div>
                  )}
                  {!previewLoading && previewRecipients.length > 0 && (
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      <p className="text-sm text-[#6b5b4d]">Total: {previewRecipients.length} penerima</p>
                      {previewRecipients.map((recipient, idx) => (
                        <div key={recipient.user_id} className="bg-[#faf7f3] rounded-lg p-3 border border-[#e8dfd4]">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-[#1f1b16] truncate">{recipient.nama}</p>
                              <p className="text-xs text-[#6b5b4d]">{recipient.role} • {recipient.kelas_asuhan || '—'} • {recipient.cabang || '—'}</p>
                              <p className="text-xs text-[#6b5b4d] font-mono">{recipient.no_whatsapp}</p>
                            </div>
                            <button
                              onClick={() => {
                                const waLink = generateWaLink(recipient.no_whatsapp, formData.pesan);
                                copyToClipboard(waLink, recipient.user_id);
                              }}
                              className="px-2 py-1 text-xs border border-[#e8dfd4] rounded text-[#6b5b4d] hover:bg-white transition-colors flex-shrink-0"
                            >
                              {copiedId === recipient.user_id ? '✓ Tersalin' : 'Salin Link WA'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="p-4 sm:p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-medium text-[#1f1b16]">Riwayat Notifikasi</h2>
                <button
                  onClick={reload}
                  disabled={isLoading}
                  className="px-3 py-1.5 border border-[#e8dfd4] rounded-lg text-sm text-[#6b5b4d] hover:bg-[#faf7f3] disabled:opacity-50"
                >
                  Refresh
                </button>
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
                        <th className="px-4 py-3 font-medium">Dibuat</th>
                        <th className="px-4 py-3 font-medium">Tipe</th>
                        <th className="px-4 py-3 font-medium">Target</th>
                        <th className="px-4 py-3 font-medium">Judul</th>
                        <th className="px-4 py-3 font-medium">Jadwal</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Retry</th>
                        <th className="px-4 py-3 font-medium">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8dfd4]">
                      {notifikasiData?.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="px-4 py-8 text-center text-[#6b5b4d]">Tidak ada riwayat notifikasi</td>
                        </tr>
                      ) : (
                        notifikasiData?.map(n => (
                          <tr key={n.id} className="hover:bg-[#faf7f3]">
                            <td className="px-4 py-3 font-mono text-xs text-[#6b5b4d]">{n.id}</td>
                            <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(n.dibuat_at)}</td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#e8dfd4] text-[#6b5b4d]">{n.tipe}</span>
                            </td>
                            <td className="px-4 py-3 text-[#6b5b4d]">
                              {n.target_role}
                              {n.target_kelas && <span className="ml-1 px-1.5 py-0.5 bg-[#f0e6d8] rounded text-xs">{n.target_kelas}</span>}
                              {n.target_cabang && <span className="ml-1 px-1.5 py-0.5 bg-[#f0e6d8] rounded text-xs">{n.target_cabang}</span>}
                            </td>
                            <td className="px-4 py-3 max-w-xs truncate">{n.judul}</td>
                            <td className="px-4 py-3 whitespace-nowrap text-[#6b5b4d]">{n.jadwal_kirim ? formatDateTime(n.jadwal_kirim) : 'Segera'}</td>
                            <td className="px-4 py-3">{getStatusBadge(n.status)}</td>
                            <td className="px-4 py-3 text-[#6b5b4d]">{n.retry_count}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1">
                                {n.status === 'Antri' && (
                                  <button
                                    onClick={() => handleSend(n.id)}
                                    className="px-2 py-1 text-xs border border-green-300 rounded text-green-600 hover:bg-green-50 transition-colors"
                                  >
                                    Kirim
                                  </button>
                                )}
                                {['Gagal', 'Antri'].includes(n.status) && (
                                  <button
                                    onClick={() => handleRetry(n.id)}
                                    className="px-2 py-1 text-xs border border-blue-300 rounded text-blue-600 hover:bg-blue-50 transition-colors"
                                  >
                                    Retry
                                  </button>
                                )}
                                {n.status !== 'Terkirim' && (
                                  <select
                                    value={n.status}
                                    onChange={e => handleUpdateStatus(n.id, e.target.value as NotifikasiRow['status'])}
                                    className="px-2 py-1 text-xs border border-[#e8dfd4] rounded bg-white text-[#1f1b16] focus:outline-none focus:ring-1 focus:ring-[#c8a97e]"
                                  >
                                    <option value="Antri">Antri</option>
                                    <option value="Terkirim">Terkirim (Manual)</option>
                                    <option value="Dibatalkan">Dibatalkan</option>
                                  </select>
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
          )}
        </div>
      </div>
    </div>
  );
}