'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { usePortalData } from '@/lib/portal/usePortalData';
import { MAX_IMAGE_CHARS } from '@/lib/site-content/registry';
import type { ItemField, SiteField } from '@/lib/site-content/registry';
import { groupSiteFields, type SiteContent } from '@/lib/site-content/content';

type Row = Record<string, string>;

function readImageFile(file: File, onDone: (value: string) => void, onError: (message: string) => void) {
  if (!file.type.startsWith('image/')) {
    onError('File harus berupa gambar.');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const value = String(reader.result || '');
    if (value.length > MAX_IMAGE_CHARS) {
      onError('Gambar terlalu besar (maks ~512 KB). Kompres dulu atau gunakan URL.');
      return;
    }
    onDone(value);
  };
  reader.onerror = () => onError('Gagal membaca file gambar.');
  reader.readAsDataURL(file);
}

function ImageInput({ value, onChange, onError, id }: { value: string; onChange: (value: string) => void; onError: (message: string) => void; id: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-2">
      <input
        id={id}
        type="text"
        value={value.startsWith('data:') ? '(gambar unggahan)' : value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="/images/... atau https://... atau unggah file"
        className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#fbf2ea] text-[#785600] border border-[#eae1d9] text-xs font-semibold hover:border-[#785600]">
          <span className="material-symbols-outlined text-[16px]">upload</span> Unggah gambar
        </button>
        {value.startsWith('data:') && (
          <button type="button" onClick={() => onChange('')} className="text-xs text-[#c0392b] hover:underline">Hapus unggahan</button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) readImageFile(file, onChange, onError);
            e.target.value = '';
          }}
        />
      </div>
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element -- preview can be a data URL from an upload
        <img src={value} alt="Pratinjau" className="max-h-40 w-auto rounded-lg border border-[#eae1d9] object-contain bg-[#fbf9f6]" />
      ) : (
        <div className="h-16 rounded-lg border border-dashed border-[#d2c5b2] text-[11px] text-[#807666] flex items-center justify-center">Belum ada gambar</div>
      )}
    </div>
  );
}

function ScalarInput({ field, value, onChange, onError }: { field: ItemField; value: string; onChange: (value: string) => void; onError: (message: string) => void }) {
  const id = `field-${field.key}`;
  if (field.type === 'image') return <ImageInput id={id} value={value} onChange={onChange} onError={onError} />;
  if (field.type === 'longtext') {
    return <textarea id={id} rows={3} value={value} onChange={(e) => onChange(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]" />;
  }
  return <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]" />;
}

export default function PortalKontenPage() {
  const { data, isLoading, error, reload } = usePortalData<SiteContent>('/api/portal/data/site-content');
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const current = draft ?? data;
  const groups = useMemo(() => groupSiteFields(), []);

  const setValue = useCallback((key: string, value: unknown) => {
    setDraft((prev) => ({ ...(prev ?? data ?? {}), [key]: value }) as SiteContent);
  }, [data]);

  const changedKeys = useMemo(() => {
    if (!draft || !data) return [];
    return Object.keys(draft).filter((key) => JSON.stringify(draft[key]) !== JSON.stringify(data[key]));
  }, [draft, data]);

  const handleSave = useCallback(async () => {
    if (!draft || changedKeys.length === 0) return;
    setSaving(true);
    try {
      const patch: Record<string, unknown> = {};
      for (const key of changedKeys) patch[key] = draft[key];
      const res = await fetch('/api/portal/write/site-content', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.success) {
        notify(`${changedKeys.length} field konten disimpan.`);
        setDraft(null);
        await reload();
      } else {
        notify(result?.message || `Gagal menyimpan (HTTP ${res.status}).`, 'error');
      }
    } catch {
      notify('Kesalahan jaringan saat menyimpan.', 'error');
    } finally {
      setSaving(false);
    }
  }, [draft, changedKeys, notify, reload]);

  const handleReset = useCallback(() => setDraft(null), []);

  if (isLoading) {
    return <div className="flex flex-col w-full space-y-4"><div className="h-24 rounded-2xl bg-white border border-[#eae1d9] animate-pulse" /><div className="h-64 rounded-2xl bg-white border border-[#eae1d9] animate-pulse" /></div>;
  }
  if (error) {
    return <div className="rounded-2xl bg-white border border-[#eae1d9] p-6 text-sm text-[#c0392b]">Gagal memuat konten: {error}</div>;
  }
  if (!current) return null;

  return (
    <div className="flex flex-col w-full space-y-6 pb-24">
      <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9] flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 text-[#785600] font-label-sm text-xs font-bold">
            <span className="material-symbols-outlined text-[16px]">edit_square</span>
            <span className="tracking-widest uppercase">Konten Landing Page</span>
          </div>
          <h1 className="font-headline-lg text-2xl md:text-3xl text-[#1f1b16] font-bold tracking-tight">Kelola Konten Situs Publik</h1>
          <p className="mt-1 text-xs sm:text-sm text-[#665d52]">
            Ubah teks, tautan, dan gambar yang tampil di landing page. Kosongkan dengan hati-hati: perubahan tersimpan hanya setelah tombol Simpan.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleReset} disabled={!draft || saving} className="px-4 py-2.5 rounded-xl border border-[#d2c5b2] bg-white text-[#665d52] text-xs font-semibold disabled:opacity-40">
            Batalkan perubahan
          </button>
          <button type="button" onClick={handleSave} disabled={!draft || saving || changedKeys.length === 0} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#785600] text-white text-xs font-bold disabled:opacity-40 hover:bg-[#986d00]">
            <span className="material-symbols-outlined text-[16px]">save</span>
            {saving ? 'Menyimpan…' : `Simpan${changedKeys.length ? ` (${changedKeys.length})` : ''}`}
          </button>
        </div>
      </section>

      {toast && (
        <div className={`rounded-xl px-4 py-3 text-xs font-semibold ${toast.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'}`}>
          {toast.message}
        </div>
      )}

      {groups.map(({ group, fields }) => (
        <section key={group} className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
          <div className="p-4 md:p-5 border-b border-[#eae1d9] flex items-center justify-between gap-3">
            <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">{group}</h2>
            <span className="text-[11px] text-[#807666] font-mono">{fields.length} field</span>
          </div>
          <div className="p-4 md:p-5 space-y-5">
            {fields.map((field) => (
              <FieldEditor key={field.key} field={field} value={current[field.key]} onChange={(value) => setValue(field.key, value)} onError={(message) => notify(message, 'error')} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function FieldEditor({ field, value, onChange, onError }: { field: SiteField; value: unknown; onChange: (value: unknown) => void; onError: (message: string) => void }) {
  const label = (
    <div className="flex items-center justify-between gap-3">
      <label className="text-xs font-semibold text-[#1f1b16]">{field.label}</label>
      <span className="text-[10px] font-mono text-[#807666]">{field.key}</span>
    </div>
  );

  if (field.type === 'list') {
    const list = Array.isArray(value) ? (value as string[]) : [];
    return (
      <div className="space-y-2">
        {label}
        {list.map((item, index) => (
          <div key={index} className="flex items-center gap-2">
            <input
              type="text"
              value={item}
              onChange={(e) => { const next = [...list]; next[index] = e.target.value; onChange(next); }}
              className="flex-1 px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]"
            />
            <button type="button" onClick={() => onChange(list.filter((_, i) => i !== index))} className="text-[#c0392b] text-xs font-semibold px-2">Hapus</button>
          </div>
        ))}
        <button type="button" onClick={() => onChange([...list, field.itemDefault ?? ''])} className="text-xs font-semibold text-[#785600] hover:underline">+ Tambah baris</button>
      </div>
    );
  }

  if (field.type === 'items') {
    const rows = Array.isArray(value) ? (value as Row[]) : [];
    const itemFields = field.itemFields ?? [];
    return (
      <div className="space-y-3">
        {label}
        {rows.map((row, index) => (
          <details key={index} open={rows.length <= 2} className="rounded-xl border border-[#eae1d9] bg-[#fbf9f6] p-3">
            <summary className="cursor-pointer text-xs font-bold text-[#1f1b16]">
              #{index + 1} {row.title || row.label || row.name || row.nama || ''}
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {itemFields.map((itemField) => (
                <div key={itemField.key} className={itemField.type === 'image' || itemField.type === 'longtext' ? 'sm:col-span-2 space-y-1' : 'space-y-1'}>
                  <label className="text-[11px] font-semibold text-[#665d52]">{itemField.label}</label>
                  <ScalarInput
                    field={{ ...itemField, key: `${field.key}-${index}-${itemField.key}` }}
                    value={row[itemField.key] ?? ''}
                    onError={onError}
                    onChange={(next) => { const copy = [...rows]; copy[index] = { ...row, [itemField.key]: next }; onChange(copy); }}
                  />
                </div>
              ))}
            </div>
            <button type="button" onClick={() => onChange(rows.filter((_, i) => i !== index))} className="mt-3 text-xs font-semibold text-[#c0392b] hover:underline">Hapus item</button>
          </details>
        ))}
        <button
          type="button"
          onClick={() => {
            const empty: Row = {};
            for (const itemField of itemFields) empty[itemField.key] = '';
            onChange([...rows, empty]);
          }}
          className="text-xs font-semibold text-[#785600] hover:underline"
        >+ Tambah item</button>
      </div>
    );
  }

  const scalar = typeof value === 'string' ? value : '';
  return (
    <div className="space-y-1">
      {label}
      <ScalarInput field={{ key: field.key, label: field.label, type: field.type as ItemField['type'] }} value={scalar} onError={onError} onChange={(next) => onChange(next)} />
    </div>
  );
}
