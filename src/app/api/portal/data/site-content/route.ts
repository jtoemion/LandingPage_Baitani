import { NextResponse } from 'next/server';
import { requireReadAccess, upstreamErrorResponse, configErrorResponse } from '@/lib/portal/guard';
import { gasGet } from '@/lib/portal/gas';
import { mergeSiteContent } from '@/lib/site-content/content';

export async function GET() {
  const access = await requireReadAccess('siteContent');
  if (!access.ok) return access.response;

  const result = await gasGet<unknown>('getSiteContent');
  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    return NextResponse.json({ success: false, message: 'Gagal mengambil konten.' }, { status: 400 });
  }

  return NextResponse.json({ success: true, data: mergeSiteContent(result.data) });
}
