import { NextRequest, NextResponse } from 'next/server';
import { gasPost } from '@/lib/portal/gas';
import { requireWriteAccess, configErrorResponse, badRequestResponse, forbiddenResponse, mapGasError, validateAmount, validateRequiredString } from '@/lib/portal/guard';
import { actorFromSession } from '@/lib/portal/actor';

function isValidDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const date = new Date(dateStr);
  return date instanceof Date && !isNaN(date.getTime()) && dateStr === date.toISOString().split('T')[0];
}

export async function POST(request: NextRequest) {
  const access = await requireWriteAccess('persembahan');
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
  
  // Validate required string fields
  const tanggalValidation = validateRequiredString(data.tanggal_ibadah, 'tanggal_ibadah');
  if (!tanggalValidation.ok) return tanggalValidation.response;
  
  const kelasValidation = validateRequiredString(data.kelas_kategorial, 'kelas_kategorial');
  if (!kelasValidation.ok) return kelasValidation.response;
  
  const guruValidation = validateRequiredString(data.guru_pencatat, 'guru_pencatat');
  if (!guruValidation.ok) return guruValidation.response;

  // Validate nominal_rupiah as amount (allows 0)
  const nominalValidation = validateAmount(data.nominal_rupiah, 'nominal_rupiah');
  if (!nominalValidation.ok) return nominalValidation.response;

  const optionalStringFields = ['kategori', 'metode', 'bukti_url', 'catatan'] as const;
  const optionalPayload: Record<string, string> = {};
  for (const field of optionalStringFields) {
    const value = data[field];
    if (value === undefined || value === null || value === '') continue;
    if (typeof value !== 'string') {
      return badRequestResponse(`Field '${field}' harus berupa string.`);
    }
    optionalPayload[field] = value.trim();
  }

  // F4: Guru can only write to their own kelas_asuhan
  if (access.session.role === 'Guru') {
    if (kelasValidation.value !== access.session.kelas_asuhan) {
      return forbiddenResponse('Guru hanya boleh mencatat persembahan untuk kelas asuhannya sendiri.');
    }
  }

  if (!isValidDate(tanggalValidation.value)) {
    return badRequestResponse('tanggal_ibadah harus format YYYY-MM-DD dan tanggal valid.');
  }

  const actor = actorFromSession(access.session);
  const result = await gasPost('submitPersembahan', {
    ...data,
    ...optionalPayload,
    nominal_rupiah: nominalValidation.value,
    actor,
  });

  if (!result.ok) {
    return mapGasError(result);
  }

  return NextResponse.json({ success: true, data: result.data });
}