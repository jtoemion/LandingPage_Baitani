'use client';

import React, { useCallback, useState } from 'react';
import { usePortalData } from '@/lib/portal/usePortalData';
import ImageUrlField from '@/components/portal/ImageUrlField';

type Entity = 'pengumuman' | 'kegiatan' | 'renungan';
type Entry = Record<string, unknown>;
type FormValue = string | boolean;
type FormState = { entity: Entity; id?: string; values: Record<string, FormValue> } | null;

interface FieldDef {
  key: string;
  label: string;
  type: 'text' | 'longtext' | 'date' | 'checkbox' | 'image';
}

const CONFIG: Record<Entity, { label: string; icon: string; fields: FieldDef[] }> = {
  pengumuman: {
    label: 'Pengumuman',
    icon: 'campaign',
    fields: [
      { key: 'judul', label: 'Judul', type: 'text' },
      { key: 'isi', label: 'Isi', type: 'longtext' },
      { key: 'tanggal', label: 'Tanggal', type: 'date' },
      { key: 'aktif', label: 'Aktif (tampil di dashboard)', type: 'checkbox' },
    ],
  },
  kegiatan: {
    label: 'Kegiatan',
    icon: 'event',
    fields: [
      { key: 'judul', label: 'Judul', type: 'text' },
      { key: 'deskripsi', label: 'Deskripsi', type: 'longtext' },
      { key: 'tanggal', label: 'Tanggal', type: 'date' },
      { key: 'lokasi', label: 'Lokasi', type: 'text' },
      { key: 'gambar', label: 'Gambar (opsional)', type: 'image' },
    ],
  },
  renungan: {
    label: 'Renungan',
    icon: 'menu_book',
    fields: [
      { key: 'tanggal', label: 'Tanggal (YYYY-MM-DD)', type: 'date' },
      { key: 'judul', label: 'Judul', type: 'text' },
      { key: 'ayat', label: 'Ayat', type: 'text' },
      { key: 'isi', label: 'Isi renungan', type: 'longtext' },
    ],
  },
};

const ENTITIES: Entity[] = ['pengumuman', 'kegiatan', 'renungan'];

function todayWib(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

function emptyValues(entity: Entity): Record<string, FormValue> {
  const values: Record<string, FormValue> = {};
  for (const field of CONFIG[entity].fields) {
    values[field.key] = field.type === 'checkbox' ? true : field.type === 'date' ? todayWib() : '';
  }
  return values;
}

export default function PortalKelolaPage() {
  const [tab, setTab] = useState<Entity>('pengumuman');
  const [form, setForm] = useState<FormState>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const pengumuman = usePortalData<Entry[]>('/api/portal/data/pengumuman');
  const kegiatan = usePortalData<Entry[]>('/api/portal/data/kegiatan');
  const renungan = usePortalData<Entry[]>('/api/portal/data/renungan');
  const lists: Record<Entity, { data: Entry[] | null; isLoading: boolean; error: string | null; reload: () => Promise<void> }> = { pengumuman, kegiatan, renungan };

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const startCreate = () => setForm({ entity: tab, values: emptyValues(tab) });
  const startEdit = (entity: Entity, entry: Entry) => {
    const values: Record<string, FormValue> = {};
    for (const field of CONFIG[entity].fields) {
      const raw = entry[field.key];
      values[field.key] = field.type === 'checkbox' ? raw !== false && String(raw).toLowerCase() !== 'false' : String(raw ?? '');
    }
    setForm({ entity, id: String(entry.id ?? ''), values });
  };

  const save = async () => {
    if (!form) return;
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { ...form.values };
      if (form.id) payload.id = form.id;
      const res = await fetch(`/api/portal/write/${form.entity}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.success) {
        notify(`Data ${CONFIG[form.entity].label.toLowerCase()} tersimpan.`);
        setForm(null);
        await lists[form.entity].reload();
      } else {
        notify(result?.message || `Gagal menyimpan (HTTP ${res.status}).`, 'error');
      }
    } catch {
      notify('Kesalahan jaringan saat menyimpan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (entity: Entity, id: string) => {
    if (!window.confirm('Hapus data ini?')) return;
    try {
      const res = await fetch(`/api/portal/write/${entity}?id=${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'same-origin' });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.success) {
        notify('Data dihapus.');
        await lists[entity].reload();
      } else {
        notify(result?.message || `Gagal menghapus (HTTP ${res.status}).`, 'error');
      }
    } catch {
      notify('Kesalahan jaringan saat menghapus.', 'error');
    }
  };

  const active = lists[tab];

  return (
    <div className="flex flex-col w-full space-y-6 pb-24">
      <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9] flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 text-[#785600] font-label-sm text-xs font-bold">
            <span className="material-symbols-outlined text-[16px]">edit_note</span>
            <span className="tracking-widest uppercase">Kelola Konten Jemaat</span>
          </div>
          <h1 className="font-headline-lg text-2xl md:text-3xl text-[#1f1b16] font-bold tracking-tight">Pengumuman, Kegiatan & Renungan</h1>
          <p className="mt-1 text-xs sm:text-sm text-[#665d52]">Satu tempat untuk konten yang tampil di dashboard Guru dan Jemaat.</p>
        </div>
        <button type="button" onClick={startCreate} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#785600] text-white text-xs font-bold hover:bg-[#986d00]">
          <span className="material-symbols-outlined text-[16px]">add</span> Tambah {CONFIG[tab].label}
        </button>
      </section>

      {toast && (
        <div className={`rounded-xl px-4 py-3 text-xs font-semibold ${toast.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'}`}>{toast.message}</div>
      )}

      <div className="flex flex-wrap gap-2">
        {ENTITIES.map((entity) => (
          <button
            key={entity}
            type="button"
            onClick={() => { setTab(entity); setForm(null); }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border ${tab === entity ? 'bg-[#785600] text-white border-[#785600]' : 'bg-white text-[#665d52] border-[#eae1d9] hover:border-[#785600]'}`}
          >
            <span className="material-symbols-outlined text-[16px]">{CONFIG[entity].icon}</span>
            {CONFIG[entity].label}
          </button>
        ))}
      </div>

      {form && (
        <section className="bg-white rounded-2xl p-5 md:p-6 shadow-sm border border-[#eae1d9] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">{form.id ? 'Edit' : 'Tambah'} {CONFIG[form.entity].label}</h2>
            <button type="button" onClick={() => setForm(null)} className="text-xs text-[#665d52] hover:underline">Tutup</button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {CONFIG[form.entity].fields.map((field) => (
              <div key={field.key} className={field.type === 'longtext' || field.type === 'image' ? 'sm:col-span-2 space-y-1' : 'space-y-1'}>
                <label className="text-[11px] font-semibold text-[#665d52]">{field.label}</label>
                {field.type === 'longtext' && (
                  <textarea rows={4} value={String(form.values[field.key] ?? '')} onChange={(e) => setForm({ ...form, values: { ...form.values, [field.key]: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]" />
                )}
                {field.type === 'text' && (
                  <input type="text" value={String(form.values[field.key] ?? '')} onChange={(e) => setForm({ ...form, values: { ...form.values, [field.key]: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]" />
                )}
                {field.type === 'date' && (
                  <input type="date" value={String(form.values[field.key] ?? '')} onChange={(e) => setForm({ ...form, values: { ...form.values, [field.key]: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]" />
                )}
                {field.type === 'checkbox' && (
                  <label className="flex items-center gap-2 text-xs text-[#1f1b16]">
                    <input type="checkbox" checked={form.values[field.key] === true} onChange={(e) => setForm({ ...form, values: { ...form.values, [field.key]: e.target.checked } })} className="h-4 w-4 accent-[#785600]" />
                    Tampilkan sebagai aktif
                  </label>
                )}
                {field.type === 'image' && (
                  <ImageUrlField id={`kelola-${field.key}`} value={String(form.values[field.key] ?? '')} onChange={(value) => setForm({ ...form, values: { ...form.values, [field.key]: value } })} onError={(message) => notify(message, 'error')} />
                )}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#785600] text-white text-xs font-bold disabled:opacity-40 hover:bg-[#986d00]">
              <span className="material-symbols-outlined text-[16px]">save</span>{saving ? 'Menyimpan…' : 'Simpan'}
            </button>
            <button type="button" onClick={() => setForm(null)} className="px-4 py-2.5 rounded-xl border border-[#d2c5b2] bg-white text-[#665d52] text-xs font-semibold">Batal</button>
          </div>
        </section>
      )}

      <section className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
        <div className="p-4 md:p-5 border-b border-[#eae1d9] flex items-center justify-between">
          <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Daftar {CONFIG[tab].label}</h2>
          <span className="text-[11px] text-[#807666] font-mono">{active.data?.length ?? 0} data</span>
        </div>
        {active.isLoading ? (
          <div className="p-6 text-xs text-[#665d52]">Memuat…</div>
        ) : active.error ? (
          <div className="p-6 text-xs text-[#c0392b]">{active.error}</div>
        ) : (active.data?.length ?? 0) === 0 ? (
          <div className="p-6 text-xs text-[#665d52]">Belum ada data.</div>
        ) : (
          <ul className="divide-y divide-[#eae1d9]">
            {active.data!.map((entry) => (
              <li key={String(entry.id)} className="p-4 md:p-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-[#1f1b16]">{String(entry.judul ?? '')}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#fbf2ea] text-[#785600]">{String(entry.tanggal ?? '')}</span>
                    {'aktif' in entry && (
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${entry.aktif ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-500'}`}>{entry.aktif ? 'aktif' : 'nonaktif'}</span>
                    )}
                  </div>
                  <p className="text-xs text-[#665d52] mt-1 break-words whitespace-pre-line line-clamp-3">
                    {String(entry.isi ?? entry.deskripsi ?? '')}
                    {entry.ayat ? ` · ${String(entry.ayat)}` : ''}
                    {entry.lokasi ? ` · ${String(entry.lokasi)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => startEdit(tab, entry)} className="px-3 py-1.5 rounded-lg border border-[#eae1d9] text-[#785600] text-xs font-semibold hover:border-[#785600]">Edit</button>
                  <button type="button" onClick={() => remove(tab, String(entry.id))} className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50">Hapus</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
