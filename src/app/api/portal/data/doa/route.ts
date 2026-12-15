import { NextResponse } from 'next/server';
import { gasGet } from '@/lib/portal/gas';
import { requireReadAccess, upstreamErrorResponse, configErrorResponse } from '@/lib/portal/guard';

export async function GET() {
  const access = await requireReadAccess('doa');
  if (!access.ok) return access.response;

  // F8: Use session role only; ignore caller-supplied role parameter
  const role = access.session.role;

  const result = await gasGet('getPokokDoa', { role });

  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    return NextResponse.json({ success: false, message: 'Gagal mengambil data.' }, { status: 400 });
  }

  return NextResponse.json({ success: true, data: result.data });
}