import { createHmac, timingSafeEqual } from 'node:crypto';
import { getStoredVersion, bumpStoredVersion } from './session-store.ts';

export const SESSION_COOKIE = 'gbi_portal_session';

export interface SessionPayload {
  v: 1;
  sv: number;
  uid: string;
  nama: string;
  role: 'Gembala' | 'Sekretariat' | 'Guru' | 'Jemaat';
  no_whatsapp: string;
  kelas_asuhan?: string;
  iat: number;
  exp: number;
}

// Session version map: uid -> current version. Incremented on logout and PIN change.
// Per-process only; multi-instance deployment needs a shared store (Redis, DB).
// Same machine only: file-based store survives restarts but not multi-host.
export const sessionVersionMap = new Map<string, number>();

export function getSessionVersion(uid: string): number {
  return getStoredVersion(uid);
}

export function bumpSessionVersion(uid: string): number {
  return bumpStoredVersion(uid);
}

function base64urlEncode(data: string | Uint8Array): string {
  const buf = typeof data === 'string' ? Buffer.from(data) : Buffer.from(data);
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function base64urlDecode(str: string): Buffer | null {
  try {
    const padded = str + '='.repeat((4 - (str.length % 4)) % 4);
    const buf = Buffer.from(padded.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
    return buf;
  } catch {
    return null;
  }
}

function getSecret(): string | null {
  return process.env.PORTAL_SESSION_SECRET ?? null;
}

export function signSession(payload: SessionPayload): string | null {
  const secret = getSecret();
  if (!secret) return null;

  const payloadPart = base64urlEncode(JSON.stringify(payload));
  const hmac = createHmac('sha256', secret).update(payloadPart).digest();
  const sig = base64urlEncode(hmac);
  return `${payloadPart}.${sig}`;
}

export function readSession(cookieValue: string | undefined): SessionPayload | null {
  const secret = getSecret();
  if (!secret || !cookieValue) return null;

  const parts = cookieValue.split('.');
  if (parts.length !== 2) return null;

  const [payloadPart, sigPart] = parts;
  const payloadBuf = base64urlDecode(payloadPart);
  const sigBuf = base64urlDecode(sigPart);
  if (!payloadBuf || !sigBuf || sigBuf.length !== 32) return null;

  const expectedSig = createHmac('sha256', secret).update(payloadPart).digest();
  if (!timingSafeEqual(sigBuf, expectedSig)) return null;

  let payload: SessionPayload;
  try {
    payload = JSON.parse(payloadBuf.toString('utf-8'));
  } catch {
    return null;
  }

  if (payload.v !== 1 || typeof payload.iat !== 'number' || typeof payload.exp !== 'number' || typeof payload.sv !== 'number') return null;
  if (Date.now() >= payload.exp * 1000) return null;

  const validRoles = ['Gembala', 'Sekretariat', 'Guru', 'Jemaat'] as const;
  if (!validRoles.includes(payload.role)) return null;

  // Validate session version (sv) against persistent store
  const currentVersion = getStoredVersion(payload.uid);
  if (payload.sv !== currentVersion) {
    return null; // Stale session version
  }

  return payload;
}

export function sessionCookie(payload: SessionPayload): { name: string; value: string; options: Record<string, unknown> } | null {
  const value = signSession(payload);
  if (!value) return null;

  const isProd = process.env.NODE_ENV === 'production';
  return {
    name: SESSION_COOKIE,
    value,
    options: {
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
      maxAge: 28800,
      secure: isProd,
    },
  };
}

export function clearCookie(): { name: string; value: string; options: Record<string, unknown> } {
  return {
    name: SESSION_COOKIE,
    value: '',
    options: {
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
      maxAge: 0,
      secure: process.env.NODE_ENV === 'production',
    },
  };
}

export function createSessionPayload(
  user: { uid: string; nama: string; role: SessionPayload['role']; no_whatsapp: string; kelas_asuhan?: string }
): SessionPayload {
  const iat = Math.floor(Date.now() / 1000);
  return {
    v: 1,
    sv: getStoredVersion(user.uid),
    uid: user.uid,
    nama: user.nama,
    role: user.role,
    no_whatsapp: user.no_whatsapp,
    kelas_asuhan: user.kelas_asuhan,
    iat,
    exp: iat + 8 * 60 * 60,
  };
}