import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { clearCookie, readSession, bumpSessionVersion } from '@/lib/portal/session';

export async function POST() {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get('gbi_portal_session')?.value;
  const session = readSession(cookieValue);

  if (session) {
    bumpSessionVersion(session.uid);
  }

  const cookie = clearCookie();
  const response = NextResponse.json({ success: true });
  response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}