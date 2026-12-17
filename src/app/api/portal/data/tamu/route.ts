import { NextRequest, NextResponse } from 'next/server';
import { gasGet } from '@/lib/portal/gas';
import { requireReadAccess, upstreamErrorResponse, configErrorResponse, forbiddenResponse } from '@/lib/portal/guard';

export async function GET(request: NextRequest) {
  const access = await requireReadAccess('tamu');
  if (!access.ok) return access.response;

  const { searchParams } = new URL(request.url);
  let kelas = searchParams.get('kelas') ?? undefined;
  const limit = searchParams.get('limit') ? Number(searchParams.get('limit')) : undefined;

  // F4: Guru can only access their own kelas_asuhan
  if (access.session.role === 'Guru') {
    if (kelas && kelas !== access.session.kelas_asuhan) {
      return forbiddenResponse('Guru hanya boleh mengakses kelas asuhannya sendiri.');
    }
    kelas = access.session.kelas_asuhan;
  }

  const result = await gasGet('getTamu', { kelas, limit });

  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    return NextResponse.json({ success: false, message: 'Gagal mengambil data.' }, { status: 400 });
  }

  return NextResponse.json({ success: true, data: result.data });
}