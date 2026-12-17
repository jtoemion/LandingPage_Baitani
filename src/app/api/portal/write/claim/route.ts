import { NextRequest, NextResponse } from 'next/server';
import { gasPost } from '@/lib/portal/gas';
import { requireSession, badRequestResponse, forbiddenResponse, mapGasError, actorRequiredResponse } from '@/lib/portal/guard';
import { actorFromSession } from '@/lib/portal/actor';

const VALID_OPS = ['claim', 'heartbeat', 'release', 'takeover'] as const;
const VALID_SCOPE_PREFIXES = ['presensi:', 'tamu:', 'persembahan:', 'roster:'];
const ALLOWED_ROLES = ['Gembala', 'Sekretariat', 'Guru'];

function validateScope(scope: string): boolean {
  return VALID_SCOPE_PREFIXES.some(prefix => scope.startsWith(prefix));
}

export async function POST(request: NextRequest) {
  const sessionResult = await requireSession();
  if (!sessionResult.ok) return sessionResult.response;

  const session = sessionResult.session;

  // Role check
  if (!ALLOWED_ROLES.includes(session.role)) {
    return forbiddenResponse('Peran tidak berhak mengelola klaim.');
  }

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

  const op = data.op;
  if (typeof op !== 'string' || !VALID_OPS.includes(op as typeof VALID_OPS[number])) {
    return badRequestResponse(`Field 'op' wajib salah satu: ${VALID_OPS.join(', ')}.`);
  }

  const scope = data.scope;
  if (!scope || typeof scope !== 'string' || scope.trim() === '') {
    return badRequestResponse('Field scope wajib diisi.');
  }

  if (!validateScope(scope)) {
    return badRequestResponse('Scope tidak valid. Harus diawali presensi:, tamu:, persembahan:, atau roster:.');
  }

  const scope_label = typeof data.scope_label === 'string' && data.scope_label.trim() !== ''
    ? data.scope_label.trim()
    : scope;

  const actor = actorFromSession(session);

  let action: string;
  const gasData: Record<string, unknown> = { scope_key: scope, scope_label, actor };

  switch (op) {
    case 'claim':
      action = 'claimWrite';
      break;
    case 'heartbeat':
      action = 'heartbeatClaim';
      break;
    case 'release':
      action = 'releaseClaim';
      break;
    case 'takeover':
      action = 'takeoverClaim';
      break;
    default:
      return badRequestResponse(`Operasi tidak dikenal: ${op}`);
  }

  const result = await gasPost(action, gasData);

  if (!result.ok) {
    return mapGasError(result);
  }

  return NextResponse.json({ success: true, data: result.data });
}