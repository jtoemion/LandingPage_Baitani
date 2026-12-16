import { NextRequest, NextResponse } from 'next/server';
import { gasGet, gasPost } from './gas';
import { requireReadAccess, requireWriteAccess, upstreamErrorResponse, configErrorResponse, badRequestResponse } from './guard';
import { MAX_IMAGE_CHARS } from '@/lib/site-content/registry';

export type ContentName = 'pengumuman' | 'kegiatan' | 'renungan';

const GAS_PREFIX: Record<ContentName, string> = { pengumuman: 'Pengumuman', kegiatan: 'Kegiatan', renungan: 'Renungan' };
const REQUIRED: Record<ContentName, string[]> = {
  pengumuman: ['judul', 'isi', 'tanggal'],
  kegiatan: ['judul', 'deskripsi', 'tanggal', 'lokasi'],
  renungan: ['tanggal', 'judul', 'ayat', 'isi'],
};
const OPTIONAL: Record<ContentName, string[]> = {
  pengumuman: ['aktif'],
  kegiatan: ['gambar'],
  renungan: [],
};
const DATE = /^\d{4}-\d{2}-\d{2}$/;

type Row = Record<string, unknown>;

export async function getContent(name: ContentName) {
  const access = await requireReadAccess(name);
  if (!access.ok) return access.response;

  const result = await gasGet<unknown>(`get${GAS_PREFIX[name]}`);
  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    return NextResponse.json({ success: false, message: 'Gagal mengambil data.' }, { status: 400 });
  }

  const rows = Array.isArray(result.data) ? (result.data as Row[]) : [];
  // Inactive announcements are editorial state for Sekretariat only.
  const visible = name === 'pengumuman' && access.session.role !== 'Sekretariat'
    ? rows.filter((row) => row.aktif !== false && String(row.aktif).toLowerCase() !== 'false')
    : rows;
  return NextResponse.json({ success: true, data: visible });
}

export async function saveContent(name: ContentName, request: NextRequest) {
  const access = await requireWriteAccess(name);
  if (!access.ok) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequestResponse('Body JSON tidak valid.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return badRequestResponse('Body harus berupa objek JSON.');
  const data = body as Row;

  if (data.id !== undefined && typeof data.id !== 'string') return badRequestResponse('Field id harus berupa string.');
  for (const field of REQUIRED[name]) {
    if (typeof data[field] !== 'string' || data[field].trim() === '') return badRequestResponse(`Field wajib '${field}' tidak ada atau kosong.`);
  }
  if (!DATE.test(String(data.tanggal))) return badRequestResponse('Field tanggal harus berformat YYYY-MM-DD.');
  for (const field of OPTIONAL[name]) {
    if (data[field] === undefined) continue;
    if (field === 'aktif' && typeof data.aktif !== 'boolean') return badRequestResponse('Field aktif harus boolean.');
    if (field === 'gambar' && typeof data.gambar !== 'string') return badRequestResponse('Field gambar harus string.');
    if (field === 'gambar' && String(data.gambar).length > MAX_IMAGE_CHARS) return badRequestResponse('Gambar terlalu besar (maks ~512 KB).');
  }

  const payload: Row = {};
  for (const field of [...REQUIRED[name], ...OPTIONAL[name]]) if (data[field] !== undefined) payload[field] = data[field];
  if (data.id) payload.id = data.id;

  const result = await gasPost(`save${GAS_PREFIX[name]}`, payload);
  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    return NextResponse.json({ success: false, message: 'Gagal menyimpan data.' }, { status: 400 });
  }
  return NextResponse.json({ success: true, data: result.data });
}

export async function deleteContent(name: ContentName, request: NextRequest) {
  const access = await requireWriteAccess(name);
  if (!access.ok) return access.response;

  const id = new URL(request.url).searchParams.get('id');
  if (!id || id.trim() === '') return badRequestResponse('Query id wajib diisi.');

  const result = await gasPost(`delete${GAS_PREFIX[name]}`, { id });
  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    return NextResponse.json({ success: false, message: 'Gagal menghapus data.' }, { status: 400 });
  }
  return NextResponse.json({ success: true, data: result.data });
}
