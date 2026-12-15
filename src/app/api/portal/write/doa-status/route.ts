import { NextRequest, NextResponse } from 'next/server';
import { requireSession, badRequestResponse, forbiddenResponse } from '@/lib/portal/guard';

const VALID_STATUSES = ['Dalam Doa', 'Sudah Dijawab', 'Ditunda'] as const;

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

  const data = body as Record<string, unknown>;

  // Validate id
  if (!data.id || typeof data.id !== 'string' || data.id.trim() === '') {
    return badRequestResponse('Field wajib "id" tidak ada atau kosong.');
  }

  // Validate status_terjawab
  const status = String(data.status_terjawab).trim();
  if (!VALID_STATUSES.includes(status as typeof VALID_STATUSES[number])) {
    return badRequestResponse(
      `status_terjawab tidak valid. Harus salah satu: ${VALID_STATUSES.join(', ')}.`
    );
  }

  // Role check: Gembala or Sekretariat only
  if (session.role !== 'Gembala' && session.role !== 'Sekretariat') {
    return forbiddenResponse('Hanya Gembala atau Sekretariat yang boleh mengupdate status doa.');
  }

  return NextResponse.json({
    success: true,
    message: `Status doa berhasil diupdate: ${status}`,
  });
}