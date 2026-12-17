import { NextRequest, NextResponse } from 'next/server';
import { gasPost } from '@/lib/portal/gas';
import { requireWriteAccess, requireSession, configErrorResponse, badRequestResponse, forbiddenResponse, mapGasError } from '@/lib/portal/guard';
import { actorFromSession } from '@/lib/portal/actor';
import { bumpSessionVersion } from '@/lib/portal/session';

export async function POST(request: NextRequest) {
  const sessionResult = await requireSession();
  if (!sessionResult.ok) return sessionResult.response;

  const access = await requireWriteAccess('pin', sessionResult.session);
  if (!access.ok) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequestResponse('Body JSON tidak valid.');
  }

  const data = body as Record<string, unknown>;
  const required = ['old_pin', 'new_pin'];
  for (const field of required) {
    if (!data[field] || typeof data[field] !== 'string') {
      return badRequestResponse(`Field wajib '${field}' tidak ada atau bukan string.`);
    }
  }

  const oldPin = String(data.old_pin);
  const newPin = String(data.new_pin);

  if (!/^\d{6}$/.test(oldPin) || !/^\d{6}$/.test(newPin)) {
    return badRequestResponse('PIN harus 6 digit angka.');
  }

  if (data.no_whatsapp && String(data.no_whatsapp) !== sessionResult.session.no_whatsapp) {
    return forbiddenResponse('Tidak boleh mengubah PIN nomor lain.');
  }

  const actor = actorFromSession(sessionResult.session);
  const result = await gasPost('updatePin', {
    no_whatsapp: sessionResult.session.no_whatsapp,
    old_pin: oldPin,
    new_pin: newPin,
    actor,
  });

  if (!result.ok) {
    return mapGasError(result);
  }

  // Bump session version to invalidate old cookies
  bumpSessionVersion(sessionResult.session.uid);

  return NextResponse.json({ success: true, data: result.data });
}