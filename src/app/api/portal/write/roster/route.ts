import { NextRequest, NextResponse } from 'next/server';
import { gasPost } from '@/lib/portal/gas';
import { requireWriteAccess, configErrorResponse, badRequestResponse, mapGasError } from '@/lib/portal/guard';
import { actorFromSession } from '@/lib/portal/actor';

export async function POST(request: NextRequest) {
  const access = await requireWriteAccess('roster');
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
  const required = ['roster_id', 'status_konfirmasi'];
  for (const field of required) {
    if (!data[field] || typeof data[field] !== 'string' || String(data[field]).trim() === '') {
      return badRequestResponse(`Field wajib '${field}' tidak ada atau kosong.`);
    }
  }

  const actor = actorFromSession(access.session);
  const result = await gasPost('confirmRoster', { ...data, actor });

  if (!result.ok) {
    return mapGasError(result);
  }

  return NextResponse.json({ success: true, data: result.data });
}