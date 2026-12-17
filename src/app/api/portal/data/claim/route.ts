import { NextRequest, NextResponse } from 'next/server';
import { gasGet } from '@/lib/portal/gas';
import { requireSession, badRequestResponse, forbiddenResponse, mapGasError } from '@/lib/portal/guard';

const VALID_SCOPE_PREFIXES = ['presensi:', 'tamu:', 'persembahan:', 'roster:'];
const ALLOWED_ROLES = ['Gembala', 'Sekretariat', 'Guru'];

function validateScope(scope: string): boolean {
  return VALID_SCOPE_PREFIXES.some(prefix => scope.startsWith(prefix));
}

export async function GET(request: NextRequest) {
  const sessionResult = await requireSession();
  if (!sessionResult.ok) return sessionResult.response;

  const session = sessionResult.session;

  // Role check: only Gembala, Sekretariat, Guru can check claims
  if (!ALLOWED_ROLES.includes(session.role)) {
    return forbiddenResponse('Peran tidak berhak mengecek klaim.');
  }

  const scope = request.nextUrl.searchParams.get('scope');
  if (!scope || scope.trim() === '') {
    return badRequestResponse('Query scope wajib diisi.');
  }

  if (!validateScope(scope)) {
    return badRequestResponse('Scope tidak valid. Harus diawali presensi:, tamu:, persembahan:, atau roster:.');
  }

  const result = await gasGet('getClaim', { scope });

  if (!result.ok) {
    return mapGasError(result);
  }

  return NextResponse.json({ success: true, data: result.data });
}