import { NextRequest, NextResponse } from 'next/server';
import { gasGet } from '@/lib/portal/gas';
import { requireReadAccess, upstreamErrorResponse, configErrorResponse } from '@/lib/portal/guard';

export async function GET(request: NextRequest) {
  const access = await requireReadAccess('users');
  if (!access.ok) return access.response;

  const result = await gasGet('getUsers');

  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    return NextResponse.json({ success: false, message: 'Gagal mengambil data.' }, { status: 400 });
  }

  return NextResponse.json({ success: true, data: result.data });
}