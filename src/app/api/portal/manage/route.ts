import { NextRequest, NextResponse } from 'next/server';
import { gasGet, gasPost } from '@/lib/portal/gas';
import { badRequestResponse, mapGasError, requireSession, forbiddenResponse } from '@/lib/portal/guard';
import { actorFromSession } from '@/lib/portal/actor';
import { canManageRead, canManageWrite, isManageReadEntity, isManageWriteOp } from '@/lib/portal/manage';
import { bumpSessionVersion } from '@/lib/portal/session';

const USER_SESSION_BUMP_OPS = new Set(['users:update', 'users:delete', 'users:bulkReset', 'users:revoke']);

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function extractTargetUserIds(op: string, payload: Record<string, unknown>): string[] {
  if (op === 'users:bulkReset') {
    const ids = payload.ids;
    if (!Array.isArray(ids)) return [];
    return ids.filter((id): id is string => typeof id === 'string' && id.trim() !== '').map((id) => id.trim());
  }

  const raw = payload.id ?? payload.user_id;
  if (typeof raw === 'string' && raw.trim() !== '') return [raw.trim()];
  return [];
}

export async function GET(request: NextRequest) {
  const access = await requireSession();
  if (!access.ok) return access.response;

  const { searchParams } = new URL(request.url);
  const entity = searchParams.get('entity');
  if (!entity || entity.trim() === '') {
    return badRequestResponse("Query 'entity' wajib diisi.");
  }

  if (!isManageReadEntity(entity)) {
    return badRequestResponse(`Entity tidak dikenal: ${entity}`);
  }

  if (!canManageRead(access.session.role, entity)) {
    return forbiddenResponse('Peran akun ini tidak berhak membuka data tersebut.');
  }

  const params: Record<string, string> = { entity };
  searchParams.forEach((value, key) => {
    if (key === 'entity') return;
    params[key] = value;
  });
  // Never trust a caller-supplied role for prayer privacy.
  if (entity === 'doa') {
    params.role = access.session.role;
  }

  const result = await gasGet('getManage', params);
  if (!result.ok) return mapGasError(result);

  return NextResponse.json({ success: true, data: result.data });
}

export async function POST(request: NextRequest) {
  const access = await requireSession();
  if (!access.ok) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequestResponse('Body JSON tidak valid.');
  }

  const data = asRecord(body);
  if (!data) {
    return badRequestResponse('Body harus berupa objek JSON.');
  }

  const entity = data.entity;
  const op = data.op;
  if (typeof entity !== 'string' || entity.trim() === '') {
    return badRequestResponse("Field 'entity' wajib ada dan berupa string.");
  }
  if (typeof op !== 'string' || op.trim() === '') {
    return badRequestResponse("Field 'op' wajib ada dan berupa string.");
  }

  const entityName = entity.trim();
  const opName = op.trim();
  if (!isManageWriteOp(opName)) {
    return badRequestResponse(`Operasi tidak dikenal: ${opName}`);
  }

  // Op must belong to declared entity (e.g. jemaat:save -> entity jemaat)
  const opEntity = opName.split(':')[0];
  if (opEntity !== entityName) {
    return badRequestResponse(`Operasi '${opName}' tidak sesuai entity '${entityName}'.`);
  }

  if (!canManageWrite(access.session.role, opName)) {
    return forbiddenResponse('Peran akun ini tidak berhak melakukan operasi ini.');
  }

  // Construct payload without actor fields from client. Support both flat fields
  // and a nested `payload` object (some UI pages send `{entity, op, payload:{...}}`).
  const payload: Record<string, unknown> = {};
  const nested = asRecord(data.payload);
  if (nested) {
    for (const [key, value] of Object.entries(nested)) {
      if (key === 'actor') continue;
      payload[key] = value;
    }
  }
  for (const [key, value] of Object.entries(data)) {
    if (key === 'entity' || key === 'op' || key === 'actor' || key === 'payload') continue;
    payload[key] = value;
  }

  if (opName === 'users:update') {
    if (payload.role !== undefined) {
      const role = String(payload.role);
      if (!['Jemaat', 'Guru', 'Sekretariat', 'Gembala'].includes(role)) {
        return badRequestResponse('Role tidak valid.');
      }
    }
    if (payload.no_whatsapp !== undefined && String(payload.no_whatsapp).replace(/\D/g, '') === '') {
      return badRequestResponse('Nomor WhatsApp tidak boleh kosong.');
    }
  }
  if (opName === 'notifikasi:create') {
    if (!String(payload.judul ?? '').trim() || !String(payload.pesan ?? '').trim()) {
      return badRequestResponse('Judul dan pesan notifikasi wajib diisi.');
    }
  }

  const actor = actorFromSession(access.session);
  // GAS handleManage dispatches on the op suffix (e.g. entity:'jemaat', op:'save').
  const opSuffix = opName.slice(opEntity.length + 1);
  const result = await gasPost('manage', { entity: entityName, op: opSuffix, payload, actor });
  if (!result.ok) return mapGasError(result);

  if (USER_SESSION_BUMP_OPS.has(opName)) {
    const targetIds = extractTargetUserIds(opName, payload);
    for (const uid of targetIds) {
      // Revoke related user sessions; skip self to avoid locking the current actor out.
      if (uid && uid !== access.session.uid) {
        bumpSessionVersion(uid);
      }
    }
  }

  return NextResponse.json({ success: true, data: result.data });
}
