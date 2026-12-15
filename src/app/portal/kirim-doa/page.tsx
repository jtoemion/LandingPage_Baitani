'use client';

import React, { useState } from 'react';
import { usePortalAuth } from '@/context/PortalAuthContext';

export default function KirimDoaPage() {
  const { user } = usePortalAuth();
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('Kesehatan & Pemulihan');
  const [content, setContent] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || submitting) return;
    if (!content.trim()) {
      setNotice({ type: 'error', message: 'Isi doa wajib diisi.' });
      return;
    }
    setSubmitting(true);
    setNotice(null);
    try {
      const response = await fetch('/api/portal/write/doa', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama_pemohon: user.nama,
          no_hp: phone.trim(),
          kategori_doa: category,
          isi_doa: content.trim(),
          anonymous,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        setNotice({ type: 'error', message: result?.message || `Gagal mengirim doa (HTTP ${response.status}).` });
        return;
      }
      setContent('');
      setPhone('');
      setAnonymous(false);
      setNotice({ type: 'success', message: 'Permohonan doa berhasil dikirim.' });
    } catch {
      setNotice({ type: 'error', message: 'Kesalahan jaringan. Permohonan doa belum dapat dikonfirmasi.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-6 max-w-2xl rounded-2xl border border-[#eae1d9] bg-white p-6 shadow-sm md:p-8">
      <h1 className="font-headline-md text-xl font-bold text-[#785600]">Kirim Permohonan Doa</h1>
      <p className="mt-2 text-sm text-[#665d52]">
        Permohonan ini dikirim atas nama akun Anda, {user?.nama}. Gembala tetap dapat melihat identitas dan nomor telepon Anda.
      </p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="prayer-phone" className="block text-sm font-semibold">Nomor telepon (opsional)</label>
          <input id="prayer-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1 w-full rounded-xl border border-[#d2c5b2] px-3 py-2" />
        </div>
        <div>
          <label htmlFor="prayer-category" className="block text-sm font-semibold">Kategori doa</label>
          <select id="prayer-category" value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1 w-full rounded-xl border border-[#d2c5b2] bg-white px-3 py-2">
            <option>Umum</option>
            <option>Kesehatan &amp; Pemulihan</option>
            <option>Keluarga &amp; Rumah Tangga</option>
            <option>Pekerjaan &amp; Keuangan</option>
            <option>Anak &amp; Pendidikan</option>
            <option>Rohani &amp; Pertumbuhan Iman</option>
            <option>Lainnya</option>
            <option>Khusus Gembala</option>
          </select>
        </div>
        <div>
          <label htmlFor="prayer-content" className="block text-sm font-semibold">Isi doa</label>
          <textarea id="prayer-content" required rows={5} value={content} onChange={(event) => setContent(event.target.value)} className="mt-1 w-full rounded-xl border border-[#d2c5b2] px-3 py-2" />
        </div>
        <div className="flex items-center gap-2">
          <input id="prayer-anonymous" type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} className="h-4 w-4 accent-[#785600]" />
          <label htmlFor="prayer-anonymous" className="text-sm text-[#665d52]">Sembunyikan nama dan nomor telepon dari pendoa umum</label>
        </div>
        {notice && <p role={notice.type === 'error' ? 'alert' : 'status'} className={notice.type === 'error' ? 'text-sm text-rose-700' : 'text-sm text-emerald-700'}>{notice.message}</p>}
        <button type="submit" disabled={submitting} className="min-h-[44px] rounded-xl bg-[#785600] px-5 py-2 text-sm font-bold text-white hover:bg-[#5a4000] disabled:opacity-60">
          {submitting ? 'Mengirim...' : 'Kirim Doa'}
        </button>
      </form>
    </section>
  );
}
