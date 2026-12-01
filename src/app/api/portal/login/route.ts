import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

interface AppsScriptUser {
  id: string;
  nama: string;
  no_whatsapp: string;
  role: string;
  kelas_asuhan?: string;
  title?: string;
}

interface AppsScriptResponse {
  success?: boolean;
  error?: string;
  user?: AppsScriptUser;
  familyMembers?: unknown[];
}

const VALIDATION_MESSAGE = 'Nomor WhatsApp atau PIN tidak valid.';
const CONFIG_MESSAGE = 'Portal backend belum dikonfigurasi.';

export async function POST(request: Request) {
  let body: { no_whatsapp?: unknown; pin?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: VALIDATION_MESSAGE }, { status: 400 });
  }

  const phone = String(body?.no_whatsapp ?? '').replace(/\D/g, '');
  const pin = String(body?.pin ?? '');

  if (phone.length < 8 || !/^\d{6}$/.test(pin)) {
    return NextResponse.json({ success: false, message: VALIDATION_MESSAGE }, { status: 400 });
  }

  const apiUrl = process.env.PORTAL_API_URL;
  const apiKey = process.env.PORTAL_API_KEY;

  if (!apiUrl || !apiKey) {
    return NextResponse.json(
      { success: false, code: 'PORTAL_API_URL_MISSING', message: CONFIG_MESSAGE },
      { status: 503 },
    );
  }

  let upstream: Response;
  try {
    upstream = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ apiKey, action: 'authLogin', data: { no_whatsapp: phone, pin } }),
      signal: AbortSignal.timeout(15000),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Portal backend tidak dapat dihubungi.' },
      { status: 502 },
    );
  }

  let payload: AppsScriptResponse;
  try {
    payload = (await upstream.json()) as AppsScriptResponse;
  } catch {
    return NextResponse.json(
      { success: false, message: 'Portal backend tidak dapat dihubungi.' },
      { status: 502 },
    );
  }

  if (!payload?.success || !payload.user) {
    return NextResponse.json(
      { success: false, message: payload?.error || 'Nomor WhatsApp atau PIN tidak cocok.' },
      { status: 200 },
    );
  }

  const { id, nama, no_whatsapp, role, kelas_asuhan, title } = payload.user;

  return NextResponse.json({
    success: true,
    user: { id, nama, no_whatsapp, role, kelas_asuhan, title },
    familyMembers: payload.familyMembers ?? [],
  });
}
