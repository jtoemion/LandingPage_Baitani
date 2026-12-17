import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { gasPost } from '@/lib/portal/gas';
import { createSessionPayload, sessionCookie, SESSION_COOKIE, readSession } from '@/lib/portal/session';
import { configErrorResponse, upstreamErrorResponse, badRequestResponse, unauthorizedResponse } from '@/lib/portal/guard';

const VALIDATION_MESSAGE = 'Nomor WhatsApp atau PIN tidak valid.';

// Login rate limiting: per no_whatsapp and per client IP
const loginFailures = new Map<string, number[]>();
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
const PHONE_MAX_FAILURES = 5;
const IP_MAX_FAILURES = 30;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') ?? 'unknown';
}

function checkRateLimit(key: string, maxFailures: number): boolean {
  const now = Date.now();
  const attempts = loginFailures.get(key) ?? [];
  const recent = attempts.filter(ts => now - ts < WINDOW_MS);
  if (recent.length !== attempts.length) loginFailures.set(key, recent);
  // Read-only: a successful attempt must never consume the failure budget.
  return recent.length < maxFailures;
}

function recordFailure(key: string) {
  const now = Date.now();
  const attempts = loginFailures.get(key) ?? [];
  attempts.push(now);
  loginFailures.set(key, attempts);
}

function clearFailures(key: string) {
  loginFailures.delete(key);
}

// Periodic cleanup
setInterval(() => {
  const now = Date.now();
  for (const [key, attempts] of loginFailures.entries()) {
    const recent = attempts.filter(ts => now - ts < WINDOW_MS);
    if (recent.length === 0) loginFailures.delete(key);
    else loginFailures.set(key, recent);
  }
}, CLEANUP_INTERVAL_MS);
export async function POST(request: NextRequest) {
  let body: { no_whatsapp?: unknown; pin?: unknown };
  try {
    body = await request.json();
  } catch {
    return badRequestResponse(VALIDATION_MESSAGE);
  }

  const phone = String(body?.no_whatsapp ?? '').replace(/\D/g, '');
  const pin = String(body?.pin ?? '');

  if (phone.length < 8 || !/^\d{6}$/.test(pin)) {
    return badRequestResponse(VALIDATION_MESSAGE);
  }

  // Rate limiting: check per no_whatsapp and per client IP
  const clientIp = getClientIp(request);
  const phoneKey = `phone:${phone}`;
  const ipKey = `ip:${clientIp}`;

  if (!checkRateLimit(phoneKey, PHONE_MAX_FAILURES) || !checkRateLimit(ipKey, IP_MAX_FAILURES)) {
    return NextResponse.json(
      { success: false, message: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.' },
      { status: 429 }
    );
  }

  interface GasAuthUser {
    id: string;
    nama: string;
    no_whatsapp: string;
    role: string;
    kelas_asuhan?: string;
    title?: string;
  }

  interface GasAuthResponse {
    success: boolean;
    user?: GasAuthUser;
    familyMembers?: unknown[];
  }

  const result = await gasPost<GasAuthResponse>('authLogin', { no_whatsapp: phone, pin });

  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    // kind === 'upstream': backend responded with success: false (invalid credentials)
    recordFailure(phoneKey);
    recordFailure(ipKey);
    return unauthorizedResponse('Nomor WhatsApp atau PIN tidak valid.');
  }

  if (!result.data?.user) {
    recordFailure(phoneKey);
    recordFailure(ipKey);
    return unauthorizedResponse('Nomor WhatsApp atau PIN tidak valid.');
  }

  // Success: clear failures for this account only; IP counter is separate (30 failures / 15 min, failures only)
  clearFailures(phoneKey);

  const { id, nama, no_whatsapp, role, kelas_asuhan, title } = result.data.user;

  const cookie = sessionCookie(
    createSessionPayload({ uid: id, nama, role: role as 'Gembala' | 'Sekretariat' | 'Guru' | 'Jemaat', no_whatsapp, kelas_asuhan })
  );

  const response = NextResponse.json({
    success: true,
    user: { id, nama, no_whatsapp, role, kelas_asuhan, title },
  });

  // F10: Fail closed if no session secret
  if (!cookie) {
    return configErrorResponse();
  }
  response.cookies.set(cookie.name, cookie.value, cookie.options);

  return response;
}
export async function GET() {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(SESSION_COOKIE)?.value;
  const session = readSession(cookieValue);

  if (!session) {
    return NextResponse.json({ success: false, message: 'Tidak ada sesi aktif.' }, { status: 401 });
  }

  return NextResponse.json({
    success: true,
    user: {
      uid: session.uid,
      nama: session.nama,
      role: session.role,
      no_whatsapp: session.no_whatsapp,
      kelas_asuhan: session.kelas_asuhan,
    },
  });
}