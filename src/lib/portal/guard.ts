import type { READ_ROLES, WRITE_ROLES } from './roles';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { readSession, SessionPayload, SESSION_COOKIE } from './session';
import { Role, getReadRoles, getWriteRoles } from './roles';

export async function requireSession(): Promise<
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse }
> {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(SESSION_COOKIE)?.value;
  const session = readSession(cookieValue);

  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: 'Sesi tidak valid atau telah kedaluwarsa. Silakan login kembali.' },
        { status: 401 }
      ),
    };
  }

  return { ok: true, session };
}

export async function requireRole(
  allowedRoles: Role[],
  sessionOverride?: SessionPayload
): Promise<
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse }
> {
  const sessionResult = sessionOverride
    ? { ok: true as const, session: sessionOverride }
    : await requireSession();

  if (!sessionResult.ok) return sessionResult;

  if (!allowedRoles.includes(sessionResult.session.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: 'Peran akun ini tidak berhak membuka data tersebut.' },
        { status: 403 }
      ),
    };
  }

  return sessionResult;
}

export async function requireReadAccess(
  resource: keyof typeof READ_ROLES,
  sessionOverride?: SessionPayload
) {
  const allowed = getReadRoles(resource);
  return requireRole(allowed, sessionOverride);
}

export async function requireWriteAccess(
  action: keyof typeof WRITE_ROLES,
  sessionOverride?: SessionPayload
) {
  const allowed = getWriteRoles(action);
  return requireRole(allowed, sessionOverride);
}

export function unauthorizedResponse(message = 'Tidak diizinkan.'): NextResponse {
  return NextResponse.json({ success: false, message }, { status: 401 });
}

export function forbiddenResponse(message = 'Peran akun ini tidak berhak membuka data tersebut.'): NextResponse {
  return NextResponse.json({ success: false, message }, { status: 403 });
}

export function configErrorResponse(): NextResponse {
  return NextResponse.json(
    { success: false, message: 'Portal backend belum dikonfigurasi.' },
    { status: 503 }
  );
}

export function upstreamErrorResponse(message = 'Portal backend tidak dapat dihubungi.'): NextResponse {
  return NextResponse.json({ success: false, message }, { status: 502 });
}


export function badRequestResponse(message = 'Permintaan tidak valid.'): NextResponse {
  return NextResponse.json({ success: false, message }, { status: 400 });
}

export function actorRequiredResponse(message = 'Actor diperlukan untuk operasi ini.'): NextResponse {
  return NextResponse.json({ success: false, code: 'ACTOR_REQUIRED', message }, { status: 400 });
}

export function claimConflictResponse(
  code: string,
  message: string,
  claim?: unknown
): NextResponse {
  return NextResponse.json({ success: false, code, message, claim }, { status: 409 });
}

export function mapGasError(result: { ok: false; kind: string; message: string; code?: string; claim?: unknown }): NextResponse {
  if (result.kind === 'config') return configErrorResponse();
  if (result.kind === 'network') return upstreamErrorResponse();
  // upstream errors with codes
  const claimCodes = ['CLAIM_REQUIRED', 'CLAIM_CONFLICT', 'CLAIM_EXPIRED', 'CLAIM_LOST'];
  if (result.code && claimCodes.includes(result.code)) {
    return claimConflictResponse(result.code, result.message, result.claim);
  }
  if (result.code === 'ACTOR_REQUIRED') {
    return actorRequiredResponse(result.message);
  }
  if (result.code === 'PRESENSI_LOCKED') {
    return claimConflictResponse(result.code, result.message, result.claim);
  }
  if (result.code) {
    return NextResponse.json(
      { success: false, code: result.code, message: result.message || 'Permintaan gagal diproses.' },
      { status: result.code === 'FORBIDDEN' ? 403 : 400 }
    );
  }
  return badRequestResponse(result.message);
}
export function validateAmount(value: unknown, fieldName: string): { ok: true; value: number } | { ok: false; response: NextResponse } {
  if (value === undefined || value === null) {
    return { ok: false, response: badRequestResponse(`Field wajib '${fieldName}' tidak ada atau kosong.`) };
  }
  let num: number;
  if (typeof value === 'number') {
    num = value;
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') {
      return { ok: false, response: badRequestResponse(`Field wajib '${fieldName}' tidak ada atau kosong.`) };
    }
    num = Number(trimmed);
    if (!Number.isFinite(num)) {
      return { ok: false, response: badRequestResponse(`${fieldName} harus angka non-negatif.`) };
    }
  } else {
    return { ok: false, response: badRequestResponse(`${fieldName} harus angka non-negatif.`) };
  }
  if (!Number.isFinite(num) || num < 0) {
    return { ok: false, response: badRequestResponse(`${fieldName} harus angka non-negatif.`) };
  }
  return { ok: true, value: num };
}

export function validateRequiredString(value: unknown, fieldName: string): { ok: true; value: string } | { ok: false; response: NextResponse } {
  if (value === undefined || value === null) {
    return { ok: false, response: badRequestResponse(`Field wajib '${fieldName}' tidak ada atau kosong.`) };
  }
  if (typeof value !== 'string') {
    return { ok: false, response: badRequestResponse(`Field wajib '${fieldName}' harus berupa string.`) };
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    return { ok: false, response: badRequestResponse(`Field wajib '${fieldName}' tidak ada atau kosong.`) };
  }
  return { ok: true, value: trimmed };
}