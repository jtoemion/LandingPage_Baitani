import { NextRequest, NextResponse } from 'next/server';
import { gasPost } from '@/lib/portal/gas';
import { requireWriteAccess, configErrorResponse, badRequestResponse, forbiddenResponse, mapGasError } from '@/lib/portal/guard';
import { actorFromSession } from '@/lib/portal/actor';
import { bumpSessionVersion } from '@/lib/portal/session';
export async function POST(request: NextRequest) {
  const access = await requireWriteAccess('users');
  if (!access.ok) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequestResponse('Body JSON tidak valid.');
  }

  // Body must be a JSON object (not null, not array)
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequestResponse('Body harus berupa objek JSON.');
  }

  const data = body as Record<string, unknown>;

  const op = data.op;
  if (typeof op !== 'string') {
    return badRequestResponse("Field 'op' wajib ada dan berupa string.");
  }

  if (op === 'create') {
    const required = ['nama', 'no_whatsapp', 'role', 'pin'];
    for (const field of required) {
      if (!data[field] || typeof data[field] !== 'string' || String(data[field]).trim() === '') {
        return badRequestResponse(`Field wajib '${field}' tidak ada atau kosong.`);
      }
    }

    const nama = String(data.nama).trim();
    const no_whatsapp = String(data.no_whatsapp).trim();
    const role = String(data.role).trim();
    const pin = String(data.pin).trim();

    // Validate role
    const validRoles = ['Jemaat', 'Guru', 'Sekretariat', 'Gembala'];
    if (!validRoles.includes(role)) {
      return badRequestResponse("Role harus salah satu dari: Jemaat, Guru, Sekretariat, Gembala.");
    }

    // Validate PIN 6 digits
    if (!/^\d{6}$/.test(pin)) {
      return badRequestResponse('PIN harus 6 digit angka.');
    }

    const kelas_asuhan = data.kelas_asuhan ? String(data.kelas_asuhan).trim() : '';

    const actor = actorFromSession(access.session);
    const result = await gasPost('createUser', { nama, no_whatsapp, role, pin, kelas_asuhan, actor });

    if (!result.ok) {
      return mapGasError(result);
    }

    return NextResponse.json({ success: true, data: result.data });
  }

  if (op === 'resetPin') {
    const required = ['user_id', 'new_pin'];
    for (const field of required) {
      if (!data[field] || typeof data[field] !== 'string' || String(data[field]).trim() === '') {
        return badRequestResponse(`Field wajib '${field}' tidak ada atau kosong.`);
      }
    }

    const user_id = String(data.user_id).trim();
    const new_pin = String(data.new_pin).trim();

    // Validate PIN 6 digits
    if (!/^\d{6}$/.test(new_pin)) {
      return badRequestResponse('PIN harus 6 digit angka.');
    }

    const actor = actorFromSession(access.session);
    const result = await gasPost('resetPin', { user_id, new_pin, actor });

    if (!result.ok) {
      return mapGasError(result);
    }

    if (user_id !== access.session.uid) bumpSessionVersion(user_id);

    return NextResponse.json({ success: true, data: result.data });
  }

  if (op === 'setActive') {
    const required = ['user_id', 'is_active'];
    for (const field of required) {
      if (!data.hasOwnProperty(field)) {
        return badRequestResponse(`Field wajib '${field}' tidak ada.`);
      }
    }

    // Validate user_id: must be non-empty string
    if (typeof data.user_id !== 'string') {
      return badRequestResponse("Field 'user_id' harus berupa string.");
    }
    const user_id = data.user_id.trim();
    if (user_id === '') {
      return badRequestResponse("Field 'user_id' tidak boleh kosong.");
    }

    // Validate is_active: must be boolean (not string "true"/"false")
    if (typeof data.is_active !== 'boolean') {
      return badRequestResponse("Field 'is_active' harus berupa boolean (true/false).");
    }
    const is_active = data.is_active;

    const actor = actorFromSession(access.session);
    const result = await gasPost('setUserActive', { user_id, is_active, actor });

    if (!result.ok) {
      return mapGasError(result);
    }

    if (user_id !== access.session.uid) bumpSessionVersion(user_id);

    return NextResponse.json({ success: true, data: result.data });
  }

  if (op === 'generateFromJemaat') {
    const actor = actorFromSession(access.session);
    const result = await gasPost('generateUsersFromJemaat', { actor });

    if (!result.ok) {
      return mapGasError(result);
    }

    return NextResponse.json({ success: true, data: result.data });
  }

  return badRequestResponse(`Operasi tidak dikenal: ${op}`);
}