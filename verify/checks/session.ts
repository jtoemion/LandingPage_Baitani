import { join } from 'node:path';
import * as os from 'node:os';
import { existsSync, unlinkSync } from 'node:fs';

process.env.PORTAL_SESSION_STORE_PATH = join(os.tmpdir(), 'x100-session-' + process.pid + '.json');

const { readSession, signSession, createSessionPayload, SESSION_COOKIE } = await import('../../src/lib/portal/session.ts');

let failCount = 0;

function check(name: string, condition: boolean, detail = '') {
  if (condition) {
    console.log(`ok  ${name}`);
  } else {
    console.log(`FAIL ${name} — ${detail}`);
    failCount++;
  }
}

function makePayload(expOffset = 8 * 60 * 60) {
  const iat = Math.floor(Date.now() / 1000);
  return {
    v: 1 as const,
    sv: 1 as const,
    uid: 'USR-00000001',
    nama: 'Pdt. Budi Santoso',
    role: 'Gembala' as const,
    no_whatsapp: '081200000001',
    iat,
    exp: iat + expOffset,
  };
}

// Set secret for checks 1-11, 13-15
process.env.PORTAL_SESSION_SECRET = 'check-secret-0123456789abcdef';
const payload = makePayload();

// 1. signSession returns a string containing exactly one '.'
{
  const token = signSession(payload);
  check('signSession returns string with exactly one dot', token !== null && token.split('.').length === 2, `got: ${token}`);
}

// 2. roundtrip: readSession(signSession(p)) keeps uid and role, and the object has no extra claim besides the payload keys
{
  const token = signSession(payload);
  const roundtrip = readSession(token!);
  const expectedKeys = Object.keys(payload).sort();
  const actualKeys = roundtrip ? Object.keys(roundtrip).sort() : [];
  check('roundtrip keeps uid and role, no extra claims', 
    roundtrip !== null && 
    roundtrip.uid === payload.uid && 
    roundtrip.role === payload.role && 
    JSON.stringify(actualKeys) === JSON.stringify(expectedKeys),
    `roundtrip: ${JSON.stringify(roundtrip)}`
  );
}

// 3. tampered payload byte → null
{
  const token = signSession(payload);
  const parts = token!.split('.');
  const tamperedPayload = parts[0].slice(0, -1) + (parts[0].slice(-1) === 'a' ? 'b' : 'a');
  const tampered = `${tamperedPayload}.${parts[1]}`;
  check('tampered payload byte → null', readSession(tampered) === null, 'expected null');
}

// 4. tampered signature → null
{
  const token = signSession(payload);
  const parts = token!.split('.');
  const tamperedSig = parts[1].slice(0, -1) + (parts[1].slice(-1) === 'a' ? 'b' : 'a');
  const tampered = `${parts[0]}.${tamperedSig}`;
  check('tampered signature → null', readSession(tampered) === null, 'expected null');
}

// 5. empty signature (body.) → null
{
  const token = signSession(payload);
  const parts = token!.split('.');
  check('empty signature (body.) → null', readSession(`${parts[0]}.`) === null, 'expected null');
}

// 6. undefined cookie → null
{
  check('undefined cookie → null', readSession(undefined) === null, 'expected null');
}

// 7. no dot → null
{
  check('no dot → null', readSession('nodotatall') === null, 'expected null');
}

// 8. three parts → null
{
  check('three parts → null', readSession('part1.part2.part3') === null, 'expected null');
}

// 9. same token under a different PORTAL_SESSION_SECRET → null
{
  const token = signSession(payload);
  process.env.PORTAL_SESSION_SECRET = 'different-secret-0123456789abcdef';
  check('different secret → null', readSession(token!) === null, 'expected null');
  process.env.PORTAL_SESSION_SECRET = 'check-secret-0123456789abcdef';
}

// 10. expired session (exp one second in the past) → null
{
  const expiredPayload = makePayload(-1);
  const token = signSession(expiredPayload);
  check('expired session (exp -1s) → null', readSession(token!) === null, 'expected null');
}

// 11. live session (exp +60s) → accepted
{
  const livePayload = makePayload(60);
  const token = signSession(livePayload);
  check('live session (exp +60s) → accepted', readSession(token!) !== null, 'expected payload');
}

// 12. PORTAL_SESSION_SECRET unset → signSession returns null and readSession returns null
{
  delete process.env.PORTAL_SESSION_SECRET;
  const noSecretSign = signSession(payload);
  const noSecretRead = readSession('anything');
  check('PORTAL_SESSION_SECRET unset → signSession returns null', noSecretSign === null, `got: ${noSecretSign}`);
  check('PORTAL_SESSION_SECRET unset → readSession returns null', noSecretRead === null, `got: ${noSecretRead}`);
  process.env.PORTAL_SESSION_SECRET = 'check-secret-0123456789abcdef';
}

// 13. signing the same payload twice gives the same string (deterministic)
{
  const token1 = signSession(payload);
  const token2 = signSession(payload);
  check('signing same payload twice gives same string (deterministic)', token1 === token2, `token1: ${token1}, token2: ${token2}`);
}

// 14. a correctly signed payload with role: 'Admin' → null
{
  const adminPayload = { ...payload, role: 'Admin' as any };
  const token = signSession(adminPayload);
  check("role 'Admin' → null", readSession(token!) === null, 'expected null');
}

// 15. SESSION_COOKIE === 'gbi_portal_session'
{
  check('SESSION_COOKIE === gbi_portal_session', SESSION_COOKIE === 'gbi_portal_session', `got: ${SESSION_COOKIE}`);
}

try {
  if (failCount > 0) {
    console.log(`${failCount} check(s) failed`);
    process.exit(1);
  }
  console.log('all session properties held');
} finally {
  const tempPath = process.env.PORTAL_SESSION_STORE_PATH;
  if (tempPath && existsSync(tempPath)) {
    unlinkSync(tempPath);
  }
}