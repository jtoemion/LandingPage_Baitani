import { NextRequest, NextResponse } from 'next/server';
import { gasPost } from '@/lib/portal/gas';
import { requireSession, badRequestResponse, forbiddenResponse, configErrorResponse, upstreamErrorResponse } from '@/lib/portal/guard';

import { isPrayerStatus, prayerStatuses } from '@/lib/portal/prayer-status';

export async function POST(request: NextRequest) {
  const sessionResult = await requireSession();
  if (!sessionResult.ok) return sessionResult.response;

  const session = sessionResult.session;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequestResponse('Body JSON tidak valid.');
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequestResponse('Body harus berupa objek JSON.');
  }

  const data = body as Record<string, unknown>;

  // Validate id
  if (!data.id || typeof data.id !== 'string' || data.id.trim() === '') {
    return badRequestResponse('Field wajib "id" tidak ada atau kosong.');
  }

  // Validate status_terjawab
  const status = typeof data.status_terjawab === 'string' ? data.status_terjawab.trim() : '';
  if (!isPrayerStatus(status)) {
    return badRequestResponse(
      `status_terjawab tidak valid. Harus salah satu: ${Object.values(prayerStatuses).join(', ')}.`
    );
  }

  // Role check: Gembala or Sekretariat only
  if (session.role !== 'Gembala' && session.role !== 'Sekretariat') {
    return forbiddenResponse('Hanya Gembala atau Sekretariat yang boleh mengupdate status doa.');
  }

  const result = await gasPost('updateDoaStatus', { id: String(data.id).trim(), status_terjawab: status });

  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    return NextResponse.json({ success: false, message: 'Gagal memproses permintaan.' }, { status: 400 });
  }

  return NextResponse.json({
    success: true,
    message: `Status doa berhasil diupdate: ${status}`,
    data: result.data,
  });
}