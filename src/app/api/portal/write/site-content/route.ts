import { NextRequest, NextResponse } from 'next/server';
import { gasPost } from '@/lib/portal/gas';
import { requireWriteAccess, upstreamErrorResponse, configErrorResponse, badRequestResponse } from '@/lib/portal/guard';
import { validateSiteContentPatch } from '@/lib/site-content/content';

export async function POST(request: NextRequest) {
  const access = await requireWriteAccess('siteContent');
  if (!access.ok) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequestResponse('Body JSON tidak valid.');
  }

  const validated = validateSiteContentPatch(body);
  if (!validated.ok) return badRequestResponse(validated.message);

  const result = await gasPost('updateSiteContent', { content: validated.patch });

  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    return NextResponse.json({ success: false, message: 'Gagal menyimpan konten.' }, { status: 400 });
  }

  return NextResponse.json({ success: true, data: result.data });
}
