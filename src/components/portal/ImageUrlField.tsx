'use client';

import React, { useRef } from 'react';
import { MAX_IMAGE_CHARS } from '@/lib/site-content/registry';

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

export default function ImageUrlField({ value, onChange, onError, id }: { value: string; onChange: (value: string) => void; onError: (message: string) => void; id: string }) {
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
