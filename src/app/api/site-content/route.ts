import { NextResponse } from 'next/server';
import { loadSiteContent } from '@/lib/site-content/server';

// Public: the landing page reads its content here. No session, no jemaat data.
export async function GET() {
  const content = await loadSiteContent();
  return NextResponse.json({ success: true, data: content });
}
