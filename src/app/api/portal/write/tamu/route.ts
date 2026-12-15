import { NextRequest, NextResponse } from 'next/server';
import { gasPost } from '@/lib/portal/gas';
import { requireWriteAccess, upstreamErrorResponse, configErrorResponse, badRequestResponse, forbiddenResponse } from '@/lib/portal/guard';

function isValidDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const date = new Date(dateStr);
  return date instanceof Date && !isNaN(date.getTime()) && dateStr === date.toISOString().split('T')[0];
}

export async function POST(request: NextRequest) {
  const access = await requireWriteAccess('tamu');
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
  const required = ['tanggal_ibadah', 'kelas_kategorial', 'nama_tamu'];
  for (const field of required) {
    if (!data[field] || typeof data[field] !== 'string' || String(data[field]).trim() === '') {
      return badRequestResponse(`Field wajib '${field}' tidak ada atau kosong.`);
    }
  }

  // F4: Guru can only write to their own kelas_asuhan
  if (access.session.role === 'Guru') {
    const kelas = String(data.kelas_kategorial).trim();
    if (kelas !== access.session.kelas_asuhan) {
      return forbiddenResponse('Guru hanya boleh mencatat tamu untuk kelas asuhannya sendiri.');
    }
  }

  if (!isValidDate(String(data.tanggal_ibadah).trim())) {
    return badRequestResponse('tanggal_ibadah harus format YYYY-MM-DD dan tanggal valid.');
  }

  const result = await gasPost('submitTamu', data);

  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    return NextResponse.json({ success: false, message: 'Gagal memproses permintaan.' }, { status: 400 });
  }

  return NextResponse.json({ success: true, data: result.data });
}