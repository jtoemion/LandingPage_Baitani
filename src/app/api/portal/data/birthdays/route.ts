import { NextRequest, NextResponse } from 'next/server';
import { gasGet } from '@/lib/portal/gas';
import { requireReadAccess, upstreamErrorResponse, configErrorResponse } from '@/lib/portal/guard';

export async function GET(request: NextRequest) {
  const access = await requireReadAccess('birthdays');
  if (!access.ok) return access.response;

  const { searchParams } = new URL(request.url);
  const days = searchParams.get('days') ? Number(searchParams.get('days')) : undefined;

  const result = await gasGet('getBirthdays', { days });

  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    // kind === 'upstream': backend responded with success: false
    return NextResponse.json({ success: false, message: 'Gagal mengambil data.' }, { status: 400 });
  }

  return NextResponse.json({ success: true, data: result.data });
}