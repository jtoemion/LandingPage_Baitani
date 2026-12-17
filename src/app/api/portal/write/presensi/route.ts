import { NextRequest, NextResponse } from 'next/server';
import { gasPost } from '@/lib/portal/gas';
import { requireWriteAccess, upstreamErrorResponse, configErrorResponse, badRequestResponse, forbiddenResponse } from '@/lib/portal/guard';

const VALID_STATUSES = ['Hadir', 'Izin', 'Sakit', 'Alpa'] as const;

function isValidDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const date = new Date(dateStr);
  return date instanceof Date && !isNaN(date.getTime()) && dateStr === date.toISOString().split('T')[0];
}

export async function POST(request: NextRequest) {
  const access = await requireWriteAccess('presensi');
  if (!access.ok) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequestResponse('Body JSON tidak valid.');
  }

  // F9: body must be a JSON object (not null, not array)
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequestResponse('Body harus berupa objek JSON.');
  }

  const data = body as Record<string, unknown>;
  const required = ['tanggal_ibadah', 'kelas_kategorial', 'guru_pencatat'];
  for (const field of required) {
    if (!data[field] || typeof data[field] !== 'string' || String(data[field]).trim() === '') {
      return badRequestResponse(`Field wajib '${field}' tidak ada atau kosong.`);
    }
  }

  // F4: Guru can only write to their own kelas_asuhan
  if (access.session.role === 'Guru') {
    const kelas = String(data.kelas_kategorial).trim();
    if (kelas !== access.session.kelas_asuhan) {
      return forbiddenResponse('Guru hanya boleh mencatat presensi untuk kelas asuhannya sendiri.');
    }
  }

  if (!isValidDate(String(data.tanggal_ibadah).trim())) {
    return badRequestResponse('tanggal_ibadah harus format YYYY-MM-DD dan tanggal valid.');
  }

  if (!Array.isArray(data.records) || data.records.length === 0) {
    return badRequestResponse('Records harus berupa array non-kosong.');
  }

  for (const rec of data.records) {
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) {
      return badRequestResponse('Setiap record harus berupa objek.');
    }
    const r = rec as Record<string, unknown>;
    if (!r.jemaat_id || !r.nama_jemaat || !r.status_kehadiran) {
      return badRequestResponse('Setiap record butuh jemaat_id, nama_jemaat, status_kehadiran.');
    }
    const status = String(r.status_kehadiran).trim();
    if (!VALID_STATUSES.includes(status as typeof VALID_STATUSES[number])) {
      return badRequestResponse(`status_kehadiran tidak valid. Harus salah satu: ${VALID_STATUSES.join(', ')}.`);
    }
  }

  const result = await gasPost('submitPresensi', data);

  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    return NextResponse.json({ success: false, message: 'Gagal memproses permintaan.' }, { status: 400 });
  }

  return NextResponse.json({ success: true, data: result.data });
}