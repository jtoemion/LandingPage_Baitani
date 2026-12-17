import { NextRequest, NextResponse } from 'next/server';
import { gasPost } from '@/lib/portal/gas';
import { requireWriteAccess, upstreamErrorResponse, configErrorResponse, badRequestResponse } from '@/lib/portal/guard';

export async function POST(request: NextRequest) {
  const access = await requireWriteAccess('doa');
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
  const required = ['nama_pemohon', 'isi_doa'];
  for (const field of required) {
    if (!data[field] || typeof data[field] !== 'string' || String(data[field]).trim() === '') {
      return badRequestResponse(`Field wajib '${field}' tidak ada atau kosong.`);
    }
  }

  if (data.anonymous !== undefined && typeof data.anonymous !== 'boolean') {
    return badRequestResponse('Field anonymous harus berupa boolean.');
  }
  data.anonymous = data.anonymous ?? false;

  const result = await gasPost('submitDoa', data);

  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    return NextResponse.json({ success: false, message: 'Gagal memproses permintaan.' }, { status: 400 });
  }

  return NextResponse.json({ success: true, data: result.data });
}