import { NextRequest, NextResponse } from 'next/server';
import { gasGet } from '@/lib/portal/gas';
import { requireReadAccess, upstreamErrorResponse, configErrorResponse } from '@/lib/portal/guard';

export async function GET(request: NextRequest) {
  const access = await requireReadAccess('birthdays');
  if (!access.ok) return access.response;

  const { searchParams } = new URL(request.url);
  const rawDays = searchParams.get('days') ? Number(searchParams.get('days')) : undefined;
  const days = rawDays === undefined || Number.isNaN(rawDays) ? undefined : Math.min(90, Math.max(1, Math.floor(rawDays)));

  const result = await gasGet('getBirthdays', { days });

  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    // kind === 'upstream': backend responded with success: false
    return NextResponse.json({ success: false, message: 'Gagal mengambil data.' }, { status: 400 });
  }

  const isGembala = access.session.role === 'Gembala';
  const rows = Array.isArray(result.data)
    ? result.data.map((row) => {
        if (isGembala || !row || typeof row !== 'object') return row;
        const rest = { ...(row as Record<string, unknown>) };
        delete rest.no_hp;
        return rest;
      })
    : result.data;
  return NextResponse.json({ success: true, data: rows });
}