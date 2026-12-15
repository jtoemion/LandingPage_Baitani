import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/portal/guard';

/** Which backend this build talks to. Every signed-in role may read it. */
export async function GET() {
  const access = await requireSession();
  if (!access.ok) return access.response;

  const demo = process.env.PORTAL_DEMO === '1';
  const source = demo ? 'stand-in' : 'apps-script';

  return NextResponse.json({ success: true, data: { demo, source } });
}
