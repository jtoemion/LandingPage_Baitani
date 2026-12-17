import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { readSession, SESSION_COOKIE } from '@/lib/portal/session';

export async function GET() {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(SESSION_COOKIE)?.value;
  const session = readSession(cookieValue);

  if (!session) {
    return NextResponse.json(
      { success: false, authenticated: false, message: 'Sesi tidak valid atau telah kedaluwarsa. Silakan login kembali.' },
      { status: 200 }
    );
  }

  return NextResponse.json({
    success: true,
    authenticated: true,
    user: {
      uid: session.uid,
      nama: session.nama,
      role: session.role,
      no_whatsapp: session.no_whatsapp,
      kelas_asuhan: session.kelas_asuhan,
    },
  });
}