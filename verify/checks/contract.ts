import { spawn, spawnSync, ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';

const SERVER_HOST = '127.0.0.1';
const MOCK_GAS_KEY = 'local-dev-key';
// The developer's own stand-in may hold 4100, so the check asks the OS for a free
// port and reads the real one back from the child's own banner.
let SERVER_PORT = 0;
let BASE_URL = '';

function adoptPort(banner: string): boolean {
  const match = banner.match(new RegExp(`http:\\/\\/${SERVER_HOST.replace(/\./g, '\\.')}:(\\d+)\\/exec`));
  if (!match) return false;
  SERVER_PORT = Number(match[1]);
  BASE_URL = `http://${SERVER_HOST}:${SERVER_PORT}/exec`;
  return true;
}

interface ServerResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp?: string;
  user?: {
    uid: string;
    nama: string;
    role: string;
    no_whatsapp: string;
    kelas_asuhan: string | null;
    title: string;
  };
  familyMembers?: unknown[];
  insertedCount?: number;
  id?: string;
}

let failCount = 0;
let serverProcess: ChildProcess | null = null;

function check(name: string, condition: boolean, detail = '') {
  if (condition) {
    console.log(`ok  ${name}`);
  } else {
    console.log(`FAIL ${name} — ${detail}`);
    failCount++;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<{ status: number; body: ServerResponse<T> }> {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const body = await res.json() as ServerResponse<T>;
  return { status: res.status, body };
}

async function startServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    serverProcess = spawn(process.execPath, ['scripts/mock-gas/server.mjs'], {
      cwd: process.cwd(),
      env: { ...process.env, MOCK_GAS_KEY, PORT: '0' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let output = '';
    serverProcess.stdout?.on('data', (data) => {
      output += data.toString();
      if (adoptPort(output)) {
        resolve();
      }
    });

    serverProcess.stderr?.on('data', (data) => {
      console.error(`[server stderr] ${data}`);
    });

    serverProcess.on('error', (err) => {
      reject(err);
    });

    serverProcess.on('exit', (code) => {
      if (code !== 0 && code !== null) {
        console.error(`Server exited with code ${code}`);
      }
    });

    // Timeout after 10 seconds
    setTimeout(() => reject(new Error('Server start timeout')), 10000);
  });
}

async function stopServer(): Promise<void> {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    await new Promise<void>((resolve) => {
      serverProcess?.on('exit', () => resolve());
      setTimeout(resolve, 1000);
    });
    serverProcess = null;
  }
}

async function main() {
  let serverProcess: ChildProcess | null = null;

  try {
    console.log('Starting mock GAS server...');
    serverProcess = spawn(process.execPath, ['scripts/mock-gas/server.mjs'], {
      cwd: process.cwd(),
      env: { ...process.env, PORT: '0', MOCK_GAS_KEY },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    await new Promise<void>((resolve, reject) => {
      let output = '';
      const timer = setTimeout(() => reject(new Error('Server start timeout')), 15000);
      serverProcess!.stdout!.on('data', (chunk: Buffer) => {
        output += chunk.toString();
        if (adoptPort(output)) {
          clearTimeout(timer);
          resolve();
        }
      });
      serverProcess!.stderr!.on('data', (chunk: Buffer) => {
        console.error(`[server stderr] ${chunk}`);
      });
      serverProcess!.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
      serverProcess!.on('exit', (code, signal) => {
        if (!BASE_URL) {
          clearTimeout(timer);
          reject(new Error(`server exited code=${code} signal=${signal} output=${output.slice(0, 200)}`));
        }
      });
    });
    console.log(`Server ready on port ${SERVER_PORT}`);

    // Test 1: ping works keyless
    {
      const { status, body } = await request('?action=ping');
      check('ping works keyless', status === 200 && body.success === true && typeof body.message === 'string', `status=${status}, body=${JSON.stringify(body)}`);
    }

    // Test 2: every other action 401s without the key
    const getActions = ['ping', 'getJemaat', 'getPresensi', 'getTamu', 'getPersembahan', 'getPokokDoa', 'getRoster', 'getBirthdays', 'getSummaryStats', 'getSiteContent', 'getPengumuman', 'getKegiatan', 'getRenungan'];
    const postActions = ['authLogin', 'updatePin', 'submitPresensi', 'submitTamu', 'submitPersembahan', 'submitDoa', 'confirmRoster', 'updateDoaStatus', 'updateSiteContent', 'savePengumuman', 'deletePengumuman', 'saveKegiatan', 'deleteKegiatan', 'saveRenungan', 'deleteRenungan'];
    // ping works keyless, so test other GET actions return 401 without key
    const getActionsNoKey = getActions.filter(a => a !== 'ping');
    for (const action of getActionsNoKey) {
      const { status, body } = await request(`?action=${action}`);
      check(`${action} without key → 401`, status === 401 && body.success === false, `status=${status}, body=${JSON.stringify(body)}`);
    }

    for (const action of postActions) {
      const { status, body } = await request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: '', action, data: {} }),
      });
      check(`${action} without key → 401`, status === 401 && body.success === false, `status=${status}, body=${JSON.stringify(body)}`);
    }

    // Test 3: each of the 9 GET + 7 POST actions returns the success keys named in Code.gs
    // Per-action success counters
    let getSuccessCount = 0;
    let postSuccessCount = 0;

    // GET actions
    {
      const { status, body } = await request(`?action=ping&apiKey=${MOCK_GAS_KEY}`);
      const ok = status === 200 && body.success === true && typeof body.message === 'string' && typeof body.timestamp === 'string';
      check('ping returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) getSuccessCount++;
    }

    {
      const { status, body } = await request(`?action=getJemaat&apiKey=${MOCK_GAS_KEY}`);
      const ok = status === 200 && body.success === true && Array.isArray(body.data);
      check('getJemaat returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) getSuccessCount++;
    }

    {
      const { status, body } = await request(`?action=getPresensi&apiKey=${MOCK_GAS_KEY}`);
      const ok = status === 200 && body.success === true && Array.isArray(body.data);
      check('getPresensi returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) getSuccessCount++;
    }

    {
      const { status, body } = await request(`?action=getTamu&apiKey=${MOCK_GAS_KEY}`);
      const ok = status === 200 && body.success === true && Array.isArray(body.data);
      check('getTamu returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) getSuccessCount++;
    }

    {
      const { status, body } = await request(`?action=getPersembahan&apiKey=${MOCK_GAS_KEY}`);
      const ok = status === 200 && body.success === true && Array.isArray(body.data);
      check('getPersembahan returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) getSuccessCount++;
    }

    {
      const { status, body } = await request(`?action=getPokokDoa&apiKey=${MOCK_GAS_KEY}&role=Gembala`);
      const ok = status === 200 && body.success === true && Array.isArray(body.data);
      check('getPokokDoa returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) getSuccessCount++;
    }

    {
      const { status, body } = await request(`?action=getRoster&apiKey=${MOCK_GAS_KEY}`);
      const ok = status === 200 && body.success === true && Array.isArray(body.data);
      check('getRoster returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) getSuccessCount++;
    }

    {
      const { status, body } = await request(`?action=getBirthdays&apiKey=${MOCK_GAS_KEY}`);
      const ok = status === 200 && body.success === true && Array.isArray(body.data);
      check('getBirthdays returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) getSuccessCount++;
    }

    {
      const { status, body } = await request(`?action=getSummaryStats&apiKey=${MOCK_GAS_KEY}`);
      const ok = status === 200 && body.success === true && !!body.data && typeof body.data === 'object';
      check('getSummaryStats returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) getSuccessCount++;
    }

    {
      const { status, body } = await request(`?action=getSiteContent&apiKey=${MOCK_GAS_KEY}`);
      const ok = status === 200 && body.success === true && !!body.data && typeof body.data === 'object' && !Array.isArray(body.data);
      check('getSiteContent returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) getSuccessCount++;
    }

    for (const [action, name] of [['getPengumuman', 'pengumuman'], ['getKegiatan', 'kegiatan'], ['getRenungan', 'renungan']] as const) {
      const { status, body } = await request(`?action=${action}&apiKey=${MOCK_GAS_KEY}`);
      const ok = status === 200 && body.success === true && Array.isArray(body.data) && (body.data as unknown[]).length > 0;
      check(`${action} returns success keys with seeded ${name}`, ok, `body=${JSON.stringify(body).slice(0, 160)}`);
      if (ok) getSuccessCount++;
    }

    // POST actions
    {
      const { status, body } = await request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'authLogin', data: { no_whatsapp: '081200000001', pin: '123456' } }),
      });
      const ok = status === 200 && body.success === true && !!body.user && typeof body.user === 'object';
      check('authLogin returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) postSuccessCount++;
      const validRoles = ['Gembala', 'Sekretariat', 'Guru', 'Jemaat'];
      check('authLogin with valid PIN returns user with valid role',
        status === 200 && body.success === true && !!body.user && typeof body.user === 'object' && validRoles.includes(body.user.role),
        `status=${status}, role=${body.user?.role}, body=${JSON.stringify(body)}`
      );
    }

    {
      const { status, body } = await request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'updatePin', data: { no_whatsapp: '081200000001', old_pin: '123456', new_pin: '654321' } }),
      });
      const ok = status === 200 && body.success === true && typeof body.message === 'string';
      check('updatePin returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) postSuccessCount++;
    }

    {
      const { status, body } = await request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'submitPresensi', data: { tanggal_ibadah: '2026-01-18', kelas_kategorial: 'Anak-Anak', guru_pencatat: 'Bpk. Agus Prasetyo', records: [] } }),
      });
      const ok = status === 200 && body.success === true && typeof body.insertedCount === 'number' && typeof body.message === 'string';
      check('submitPresensi returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) postSuccessCount++;
    }

    {
      const { status, body } = await request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'submitTamu', data: { tanggal_ibadah: '2026-01-18', kelas_kategorial: 'Anak-Anak', nama_tamu: 'Test Tamu' } }),
      });
      const ok = status === 200 && body.success === true && typeof body.id === 'string' && typeof body.message === 'string';
      check('submitTamu returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) postSuccessCount++;
    }

    {
      const { status, body } = await request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'submitPersembahan', data: { tanggal_ibadah: '2026-01-18', kelas_kategorial: 'Anak-Anak', nominal_rupiah: 50000, guru_pencatat: 'Bpk. Agus Prasetyo' } }),
      });
      const ok = status === 200 && body.success === true && typeof body.id === 'string' && typeof body.message === 'string';
      check('submitPersembahan returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) postSuccessCount++;
    }

    {
      const { status, body } = await request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'submitDoa', data: { nama_pemohon: 'Test', no_hp: '081234567890', kategori_doa: 'Umum', isi_doa: 'Test doa' } }),
      });
      const ok = status === 200 && body.success === true && typeof body.id === 'string' && typeof body.message === 'string';
      check('submitDoa returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) postSuccessCount++;
    }

    // Exercise the stand-in through its real HTTP interface.
    {
      type Prayer = { id: string; nama_pemohon: string; no_hp: string; anonymous: boolean; catatan_pastoral?: string };
      const submit = async (anonymous: unknown) => request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'submitDoa', data: {
          nama_pemohon: 'Private Person', no_hp: '0800000000', kategori_doa: 'Umum',
          isi_doa: 'Prayer', catatan_pastoral: 'Private note', anonymous,
        } }),
      });
      const privateResult = await submit(true);
      const publicResult = await submit(false);
      const badResult = await submit('true');
      check('mock rejects non-boolean anonymous', badResult.body.success === false);
      const identified = await request<Prayer[]>(`?action=getPokokDoa&role=Gembala&apiKey=${MOCK_GAS_KEY}`);
      const communal = await request<Prayer[]>(`?action=getPokokDoa&apiKey=${MOCK_GAS_KEY}`);
      const privateRow = identified.body.data?.find(row => row.id === privateResult.body.id);
      const publicRow = identified.body.data?.find(row => row.id === publicResult.body.id);
      const redacted = communal.body.data?.find(row => row.id === privateResult.body.id);
      const visible = communal.body.data?.find(row => row.id === publicResult.body.id);
      check('mock stores true and false for Gembala', privateResult.body.success && publicResult.body.success &&
        privateRow?.anonymous === true && privateRow.nama_pemohon === 'Private Person' && privateRow.no_hp === '0800000000' &&
        publicRow?.anonymous === false);
      check('mock communal read redacts anonymous identity only',
        redacted?.nama_pemohon === 'Anonim' && redacted.no_hp === '' && !('catatan_pastoral' in redacted) &&
        visible?.nama_pemohon === 'Private Person' && visible.no_hp === '0800000000');
    }

    // Point these at a running portal and an authenticated non-Gembala session.
    // Do not replace this with a direct mock-GAS request: the portal enforces roles.
    if (process.env.VERIFY_PORTAL_URL && process.env.VERIFY_PORTAL_JEMAAT_COOKIE) {
      const response = await fetch(new URL('/api/portal/data/doa?role=Gembala', process.env.VERIFY_PORTAL_URL), {
        headers: { cookie: process.env.VERIFY_PORTAL_JEMAAT_COOKIE },
        redirect: 'manual',
      });
      check('portal rejects non-Gembala prayer reader even with forged role', response.status === 403, `status=${response.status}`);
    } else {
      console.log('SKIP portal 403: set VERIFY_PORTAL_URL and VERIFY_PORTAL_JEMAAT_COOKIE for runtime verification');
    }

    {
      const { status, body } = await request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'confirmRoster', data: { roster_id: 'ROS-00000001', status_konfirmasi: 'Hadir' } }),
      });
      const ok = status === 200 && body.success === true && typeof body.message === 'string';
      check('confirmRoster returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) postSuccessCount++;
    }

    {
      const saved = await request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'updateSiteContent', data: { content: { 'hero.title': 'Mock Title' } } }),
      });
      const updatedCount = 'updatedCount' in saved.body && typeof saved.body.updatedCount === 'number' ? saved.body.updatedCount : undefined;
      const ok = saved.status === 200 && saved.body.success === true && updatedCount === 1;
      check('updateSiteContent returns success keys', ok, `body=${JSON.stringify(saved.body)}`);
      if (ok) postSuccessCount++;
      const got = await request<Record<string, string>>(`?action=getSiteContent&apiKey=${MOCK_GAS_KEY}`);
      check('mock site content roundtrip', got.body.data?.['hero.title'] === 'Mock Title', `data=${JSON.stringify(got.body.data)}`);
      const bad = await request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'updateSiteContent', data: { content: null } }),
      });
      check('mock rejects non-object site content', bad.body.success === false);
    }

    for (const [name, seedValue] of [['pengumuman', { judul: 'Uji', isi: 'Isi uji', tanggal: '2099-01-01', aktif: true }], ['kegiatan', { judul: 'Uji', deskripsi: 'Deskripsi uji', tanggal: '2099-01-01', lokasi: 'Lokasi uji' }], ['renungan', { tanggal: '2099-01-01', judul: 'Uji', ayat: 'Ayat uji', isi: 'Isi uji' }]] as const) {
      const Action = name.charAt(0).toUpperCase() + name.slice(1);
      const created = await request('', { method: 'POST', body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: `save${Action}`, data: seedValue }) });
      if (created.body.success === true) postSuccessCount++;
      const id = String(created.body.id ?? '');
      const updated = await request('', { method: 'POST', body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: `save${Action}`, data: { ...seedValue, id, judul: 'Uji Edit' } }) });
      const listed = await request<Array<Record<string, unknown>>>(`?action=get${Action}&apiKey=${MOCK_GAS_KEY}`);
      const row = (listed.body.data ?? []).find(r => String(r.id) === id);
      check(`${name} create then edit persists one row`, created.body.success === true && updated.body.success === true && row?.judul === 'Uji Edit', `id=${id} judul=${String(row?.judul)}`);
      const removed = await request('', { method: 'POST', body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: `delete${Action}`, data: { id } }) });
      const afterDelete = await request<Array<Record<string, unknown>>>(`?action=get${Action}&apiKey=${MOCK_GAS_KEY}`);
      if (removed.body.success === true) postSuccessCount++;
      check(`${name} delete removes row`, removed.body.success === true && !(afterDelete.body.data ?? []).some(r => String(r.id) === id));
    }

    const prayerContract = JSON.parse(readFileSync('src/lib/portal/prayer-status.json', 'utf8')) as {
      canonical: Record<string, string>;
      legacy: Record<string, string>;
    };
    const before = await request<Array<{ id: string; status_terjawab: string }>>(`?action=getPokokDoa&role=Gembala&apiKey=${MOCK_GAS_KEY}`);
    check('mock reads legacy active and answered sheet values',
      before.body.data?.some(row => row.id === 'DOA-00000001' && row.status_terjawab === 'Baru') === true &&
      before.body.data?.some(row => row.id === 'DOA-00000002' && row.status_terjawab === 'Tertjawab') === true);

    {
      const { status, body } = await request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'updateDoaStatus', data: { id: 'DOA-00000001', status_terjawab: 'Sudah Dijawab' } }),
      });
      const ok = status === 200 && body.success === true && typeof body.message === 'string';
      check('updateDoaStatus returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) postSuccessCount++;
    }
    const after = await request<Array<{ id: string; status_terjawab: string }>>(`?action=getPokokDoa&role=Gembala&apiKey=${MOCK_GAS_KEY}`);
    check('mock persists answered status over legacy active value',
      after.body.data?.find(row => row.id === 'DOA-00000001')?.status_terjawab === prayerContract.canonical.answered);
    for (const value of [...Object.values(prayerContract.canonical), 'Tertjawab', 'Konseling', 'invalid']) {
      const result = await request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'updateDoaStatus', data: { id: 'DOA-00000001', status_terjawab: value } }),
      });
      check(`mock status acceptance: ${value}`, result.body.success === Object.values(prayerContract.canonical).includes(value));
    }


    console.log(`GET actions passed: ${getSuccessCount}/${getActions.length}`);
    console.log(`POST actions passed: ${postSuccessCount}/${postActions.length}`);
    check(`All ${getActions.length} GET actions succeed`, getSuccessCount === getActions.length, `got ${getSuccessCount}/${getActions.length}`);
    check(`All ${postActions.length} POST actions succeed`, postSuccessCount === postActions.length, `got ${postSuccessCount}/${postActions.length}`);

    // Test 6: getSummaryStats.total_jemaat_terdata equals the seed's jemaat length (14)
    {
      const { status, body } = await request(`?action=getSummaryStats&apiKey=${MOCK_GAS_KEY}`);
      check('getSummaryStats.total_jemaat_terdata equals 14',
        !!(status === 200 && body.success === true && body.data && typeof body.data === 'object' && 'total_jemaat_terdata' in body.data && (body.data as Record<string, unknown>).total_jemaat_terdata === 14),
        `body=${JSON.stringify(body)}`
      );
    }

    // Test 7: Code.gs parses and declares exactly the expected action names
    // Derive action sets from Code.gs case labels rather than literal lists
    const codeGsPath = 'google-apps-script/Code.gs';
    const codeGs = readFileSync(codeGsPath, 'utf-8');
    
    // Quick parse check — throws if syntax error
    new Function(codeGs);
    const generated = spawnSync(process.execPath, ['scripts/mock-gas/generate-prayer-status.mjs', '--check'], { encoding: 'utf8' });
    check('generated Code.gs prayer contract matches source', generated.status === 0, generated.stderr);
    // Duplicate generated block must be rejected (mutation survivor: deleting the
    // duplicate-operand check in generate-prayer-status.mjs passed --check).
    {
      const tmp = mkdtempSync('/tmp/baitani-contract-dup-');
      try {
        mkdirSync(`${tmp}/scripts/mock-gas`, { recursive: true });
        mkdirSync(`${tmp}/src/lib/portal`, { recursive: true });
        mkdirSync(`${tmp}/google-apps-script`, { recursive: true });
        copyFileSync('scripts/mock-gas/generate-prayer-status.mjs', `${tmp}/scripts/mock-gas/generate-prayer-status.mjs`);
        copyFileSync('src/lib/portal/prayer-status.json', `${tmp}/src/lib/portal/prayer-status.json`);
        const blockStart = codeGs.indexOf('// BEGIN GENERATED PRAYER STATUS CONTRACT');
        const blockEnd = codeGs.indexOf('// END GENERATED PRAYER STATUS CONTRACT', blockStart) + '// END GENERATED PRAYER STATUS CONTRACT'.length;
        const block = codeGs.slice(blockStart, blockEnd);
        writeFileSync(`${tmp}/google-apps-script/Code.gs`, codeGs + '\n' + block + '\n');
        const dup = spawnSync(process.execPath, [`${tmp}/scripts/mock-gas/generate-prayer-status.mjs`, '--check'], { encoding: 'utf8' });
        check('duplicate generated prayer block rejected', dup.status !== 0 && /exactly one/.test(dup.stderr || dup.stdout || ''), `status=${dup.status} out=${dup.stderr}`);
      } finally {
        rmSync(tmp, { recursive: true, force: true });
      }
    }
    const rows = [
      ['id', 'status_terjawab', 'kategori_doa'],
      ['legacy', 'Baru', 'Umum'],
    ];
    const sheet = {
      getDataRange: () => ({ getValues: () => rows }),
      getRange: (row: number, column: number) => ({ setValue: (value: string) => { rows[row - 1][column - 1] = value; } }),
    };
    const ss = { getSheetByName: () => sheet };
    const gas = runInNewContext(codeGs + '\n;({ handleUpdateDoaStatus, fetchPokokDoa })') as {
      handleUpdateDoaStatus: (ss: unknown, data: { id: string; status_terjawab: string }) => { success: boolean };
      fetchPokokDoa: (ss: unknown, gembala: boolean) => Array<{ id: string; status_terjawab: string }>;
    };
    for (const value of [...Object.values(prayerContract.canonical), 'Tertjawab', 'Konseling', 'invalid']) {
      const result = gas.handleUpdateDoaStatus(ss, { id: 'legacy', status_terjawab: value });
      check(`Code.gs status acceptance: ${value}`, result.success === Object.values(prayerContract.canonical).includes(value));
    }
    rows[1][1] = 'Baru';
    const updated = gas.handleUpdateDoaStatus(ss, { id: 'legacy', status_terjawab: prayerContract.canonical.answered });
    check('Code.gs persists answered status over legacy active value',
      updated.success && gas.fetchPokokDoa(ss, true)[0].status_terjawab === prayerContract.canonical.answered);
    check('legacy sheet spellings map to answered',
      ['Diajabat', 'Dijawab', 'Terjawab', 'Tertjawab', 'Terkabul'].every(value => prayerContract.legacy[value] === 'answered'));

    // Run the actual Apps Script against a mutable legacy sheet fixture.
    {
      const legacyHeaders = ['id', 'tanggal_submit', 'nama_pemohon', 'no_hp', 'kategori_doa', 'isi_doa', 'status_terjawab', 'catatan_pastoral'];
      function makeSheet(headers: string[], rejectHeader = false) {
        const cells: unknown[][] = [headers.slice()];
        let maxColumns = headers.length;
        return {
          cells,
          getDataRange: () => ({ getValues: () => cells.map(row => row.slice()) }),
          getMaxColumns: () => maxColumns,
          insertColumnAfter: () => { maxColumns++; },
          getRange: (row: number, column: number) => ({
            setValue: (value: unknown) => {
              if (rejectHeader) throw new Error('header write denied');
              cells[row - 1][column - 1] = value;
            },
          }),
          appendRow: (row: unknown[]) => { cells.push(Array.from(row)); },
        };
      }
      const script = runInNewContext(codeGs + '\n;({ handleSubmitDoa, fetchPokokDoa })', {
        Utilities: { getUuid: () => '12345678-abcd' },
      }) as {
        handleSubmitDoa: (ss: unknown, data: Record<string, unknown>) => { success: boolean };
        fetchPokokDoa: (ss: unknown, gembala: boolean) => Array<Record<string, unknown>>;
      };
      const legacy = makeSheet(legacyHeaders);
      const legacySS = { getSheetByName: () => legacy };
      const input = { nama_pemohon: 'Private Person', no_hp: '0800000000', kategori_doa: 'Umum', isi_doa: 'Prayer', catatan_pastoral: 'Private note' };
      const first = script.handleSubmitDoa(legacySS, { ...input, anonymous: true });
      const second = script.handleSubmitDoa(legacySS, { ...input, anonymous: false });
      const invalid = script.handleSubmitDoa(legacySS, { ...input, anonymous: 'true' });
      check('Code.gs migrates legacy header and stores both booleans',
        first.success && second.success && !invalid.success && legacy.cells.length === 3 &&
        legacy.cells[0][8] === 'anonymous' && legacy.cells[1][8] === true && legacy.cells[2][8] === false);
      const pastorRows = script.fetchPokokDoa(legacySS, true);
      const communalRows = script.fetchPokokDoa(legacySS, false);
      check('Code.gs keeps identity for Gembala and redacts communal anonymous identity',
        pastorRows[1]?.nama_pemohon === 'Private Person' && pastorRows[1]?.no_hp === '0800000000' &&
        communalRows[1]?.nama_pemohon === 'Anonim' && communalRows[1]?.no_hp === '' &&
        !('catatan_pastoral' in communalRows[1]) && communalRows[0]?.nama_pemohon === 'Private Person');
      const denied = makeSheet(legacyHeaders, true);
      let failedClosed = false;
      try {
        failedClosed = !script.handleSubmitDoa({ getSheetByName: () => denied }, { ...input, anonymous: true }).success;
      } catch {
        failedClosed = true;
      }
      check('Code.gs never appends if header migration fails', failedClosed && denied.cells.length === 1);
      const malformed = makeSheet(legacyHeaders.filter(header => header !== 'no_hp'));
      check('Code.gs rejects malformed sheet without appending',
        !script.handleSubmitDoa({ getSheetByName: () => malformed }, { ...input, anonymous: true }).success &&
        malformed.cells.length === 1);
    }

    // Round 7: presensi upsert (mock), communal classification (mock),
    // inactive login + birthday age across New Year + Code.gs presensi upsert.
    {
      const pres = (status: string) => request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'submitPresensi', data: { tanggal_ibadah: '2099-01-03', kelas_kategorial: 'Anak-Anak', guru_pencatat: 'Test', records: [{ jemaat_id: 'JMT-R7', nama_jemaat: 'Round Seven', status_kehadiran: status }] } }),
      });
      await pres('Hadir');
      const second = await pres('Sakit');
      const all = await request<Array<Record<string, string>>>(`?action=getPresensi&apiKey=${MOCK_GAS_KEY}`);
      const mine = (all.body.data ?? []).filter(r => String(r.tanggal_ibadah) === '2099-01-03' && String(r.jemaat_id) === 'JMT-R7');
      check('mock presensi re-save updates instead of duplicating', second.body.success === true && mine.length === 1 && mine[0]?.status_kehadiran === 'Sakit', `rows=${mine.length} status=${mine[0]?.status_kehadiran}`);

      const submitDoa = (kategori_doa: string, isi_doa: string) => request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'submitDoa', data: { nama_pemohon: 'Round Seven', no_hp: '0800000001', kategori_doa, isi_doa, anonymous: false } }),
      });
      const kes = await submitDoa('Kesehatan & Pemulihan', 'round7 kesehatan');
      const khs = await submitDoa('Khusus Gembala', 'round7 khusus');
      const communalNow = await request<Array<Record<string, unknown>>>(`?action=getPokokDoa&apiKey=${MOCK_GAS_KEY}`);
      const communalIds = (communalNow.body.data ?? []).map(r => r.id);
      check('mock communal read includes non-Khusus categories, excludes Khusus Gembala',
        communalIds.includes(kes.body.id) && !communalIds.includes(khs.body.id), `kes=${kes.body.success} khs=${khs.body.success}`);

      type FakeRows = unknown[][];
      const fakeSheet = (rows: FakeRows) => ({
        getDataRange: () => ({ getValues: () => rows.map(r => [...r]) }),
        getRange: (row: number, column: number) => ({ setValue: (v: unknown) => { rows[row - 1][column - 1] = v; } }),
        getLastRow: () => rows.length,
        appendRow: (row: unknown[]) => { rows.push([...row]); },
        deleteRow: (row: number) => { rows.splice(row - 1, 1); },
      });
      const doaRows: FakeRows = [
        ['id', 'tanggal_submit', 'nama_pemohon', 'no_hp', 'kategori_doa', 'isi_doa', 'status_terjawab', 'catatan_pastoral', 'anonymous'],
        ['D1', '2026-12-01', 'Kes Person', '0801', 'Kesehatan & Pemulihan', 'kes', 'Aktif', 'note', false],
        ['D2', '2026-12-01', 'Pastor Person', '0802', 'Khusus Gembala', 'khs', 'Aktif', 'note', false],
      ];
      const presRows: FakeRows = [
        ['id', 'tanggal_ibadah', 'kelas_kategorial', 'jemaat_id', 'nama_jemaat', 'status_kehadiran', 'guru_pencatat', 'waktu_submit'],
        ['PRS-1', '2099-01-03', 'Anak-Anak', 'JMT-R7', 'Round Seven', 'Hadir', 'Test', '2026-01-01'],
      ];
      const jemaatRows: FakeRows = [
        ['id', 'nama_lengkap', 'nama_panggilan', 'tanggal_lahir', 'jenis_kelamin', 'kelas_kategorial', 'no_hp', 'nama_wali', 'hp_wali', 'alamat', 'status_keanggotaan', 'is_baptis', 'catatan_pastoral'],
        ['J1', 'New Year Baby', 'Baby', '2000-01-02', '', 'Dewasa', '0812', '', '', '', '', '', ''],
      ];
      const RealDate = Date;
      class FixedDate extends RealDate {
        constructor(...args: never[]) {
          super(...((args.length ? args : [new RealDate('2026-12-28T00:00:00').getTime()]) as [number]));
        }
        static now() { return new RealDate('2026-12-28T00:00:00').getTime(); }
      }
      const ctx = runInNewContext(codeGs + '\n;({ handleAuthLogin, fetchPokokDoa, fetchUpcomingBirthdays, handleSubmitPresensi, hashString, fetchSiteContent, handleUpdateSiteContent, fetchJemaatContent, saveJemaatContent, deleteJemaatContent })', {
        Date: FixedDate,
        Utilities: { getUuid: () => '12345678-abcd', formatDate: (d: Date) => d.toISOString().slice(0, 10), DigestAlgorithm: { SHA_256: 'SHA_256' }, Charset: { UTF_8: 'UTF_8' }, computeDigest: (_alg: string, s: string) => Array.from(createHash('sha256').update(String(s)).digest()) },
        Session: { getScriptTimeZone: () => 'Asia/Jakarta' },
      }) as {
        handleAuthLogin: (ss: unknown, wa: string, pin: string) => { success: boolean; error?: string };
        fetchPokokDoa: (ss: unknown, g: boolean) => Array<Record<string, unknown>>;
        fetchUpcomingBirthdays: (ss: unknown, days: number) => Array<Record<string, unknown>>;
        handleSubmitPresensi: (ss: unknown, data: Record<string, unknown>) => { success: boolean; updatedCount?: number };
        hashString: (s: string) => string;
        fetchSiteContent: (ss: unknown) => Record<string, unknown>;
        handleUpdateSiteContent: (ss: unknown, data: { content: unknown }) => { success: boolean };
        fetchJemaatContent: (ss: unknown, name: string) => Array<Record<string, unknown>>;
        saveJemaatContent: (ss: unknown, name: string, data: Record<string, unknown>) => { success: boolean; id?: string; updated?: boolean };
        deleteJemaatContent: (ss: unknown, name: string, id: string) => { success: boolean };
      };
      const pinHash = ctx.hashString('123456');
      const usersRows: FakeRows = [
        ['id', 'no_whatsapp', 'pin_hash', 'nama', 'role', 'kelas_asuhan', 'is_active', 'last_login'],
        ['U1', '081200000009', pinHash, 'Inactive Staff', 'Gembala', '', 'FALSE', ''],
        ['U2', '081200000010', pinHash, 'Active Staff', 'Guru', '', 'TRUE', ''],
      ];
      interface FakeSheet {
        getDataRange: () => { getValues: () => unknown[][] };
        getRange: (row: number, column: number) => { setValue: (v: unknown) => void };
        getLastRow: () => number;
        appendRow: (row: unknown[]) => void;
        deleteRow: (row: number) => void;
      }
      const siteContentRows: FakeRows = [['key', 'value']];
      const pengumumanRows: FakeRows = [['id', 'judul', 'isi', 'tanggal', 'aktif'], ['PGM-SEED', 'Seed', 'Isi seed', '2026-12-16', true]];
      const sheets: Record<string, FakeSheet> = {
        Pokok_Doa: fakeSheet(doaRows), Presensi: fakeSheet(presRows), Jemaat: fakeSheet(jemaatRows), Users: fakeSheet(usersRows), SiteContent: fakeSheet(siteContentRows), Pengumuman: fakeSheet(pengumumanRows),
      };
      const ss = { getSheetByName: (n: string) => sheets[n] };
      check('Code.gs rejects inactive account login', ctx.handleAuthLogin(ss, '081200000009', '123456').success === false);
      check('Code.gs accepts active account login', ctx.handleAuthLogin(ss, '081200000010', '123456').success === true);
      const communal = ctx.fetchPokokDoa(ss, false);
      check('Code.gs communal read excludes Khusus Gembala only', communal.length === 1 && communal[0]?.id === 'D1', `ids=${communal.map(r => r.id)}`);
      const bdays = ctx.fetchUpcomingBirthdays(ss, 30);
      check('Code.gs birthday age across New Year (2000-01-02 at 2026-12-28 turns 27 in 5 days)',
        bdays.length === 1 && bdays[0]?.ulang_tahun_ke === 27 && bdays[0]?.sisa_hari === 5, JSON.stringify(bdays));
      const up = ctx.handleSubmitPresensi(ss, { tanggal_ibadah: '2099-01-03', kelas_kategorial: 'Anak-Anak', guru_pencatat: 'Test', records: [{ jemaat_id: 'JMT-R7', nama_jemaat: 'Round Seven', status_kehadiran: 'Izin' }] });
      check('Code.gs presensi re-save updates in place', up.success && up.updatedCount === 1 && presRows.length === 2 && presRows[1][5] === 'Izin', `rows=${presRows.length} status=${presRows[1][5]}`);
      const siteRows = siteContentRows;
      const firstSave = ctx.handleUpdateSiteContent(ss, { content: { 'hero.title': 'X' } });
      const secondSave = ctx.handleUpdateSiteContent(ss, { content: { 'hero.title': 'Y' } });
      check('Code.gs site content upserts and updates in place',
        firstSave.success && secondSave.success && siteRows.length === 2 && ctx.fetchSiteContent(ss)['hero.title'] === 'Y',
        `rows=${siteRows.length} value=${ctx.fetchSiteContent(ss)['hero.title']}`);
      check('Code.gs rejects non-object site content', ctx.handleUpdateSiteContent(ss, { content: null }).success === false);
      const created = ctx.saveJemaatContent(ss, 'pengumuman', { judul: 'Baru', isi: 'Isi', tanggal: '2026-12-17', aktif: true });
      const edited = ctx.saveJemaatContent(ss, 'pengumuman', { id: created.id, judul: 'Edit', isi: 'Isi', tanggal: '2026-12-17', aktif: false });
      const contentRows = ctx.fetchJemaatContent(ss, 'pengumuman');
      check('Code.gs content create/edit keeps one row',
        created.success && edited.success === true && edited.updated === true && pengumumanRows.length === 3 &&
        contentRows.filter(r => r.id === created.id).length === 1 && contentRows[0]?.judul === 'Edit' && contentRows[0]?.aktif === false,
        `rows=${pengumumanRows.length}`);
      const deleted = ctx.deleteJemaatContent(ss, 'pengumuman', String(created.id));
      check('Code.gs content delete removes row', deleted.success && pengumumanRows.length === 2);
      check('Code.gs content rejects missing date', ctx.saveJemaatContent(ss, 'pengumuman', { judul: 'X', tanggal: 'nope' }).success === false);
    }

    
    // Extract case labels from doGet (GET actions)
    const doGetMatch = codeGs.match(/function doGet\([^)]*\)\s*{[\s\S]*?^}/m);
    const getCaseLabels = [];
    if (doGetMatch) {
      const caseRegex = /case\s+['"]([^'"]+)['"]\s*:/g;
      let match;
      while ((match = caseRegex.exec(doGetMatch[0])) !== null) {
        getCaseLabels.push(match[1]);
      }
    }
    
    // Extract case labels from doPost (POST actions)
    const doPostMatch = codeGs.match(/function doPost\([^)]*\)\s*{[\s\S]*?^}/m);
    const postCaseLabels = [];
    if (doPostMatch) {
      const caseRegex = /case\s+['"]([^'"]+)['"]\s*:/g;
      let match;
      while ((match = caseRegex.exec(doPostMatch[0])) !== null) {
        postCaseLabels.push(match[1]);
      }
    }
    
    // Derive expected action sets from Code.gs case labels
    const actualGet = new Set(getCaseLabels);
    const actualPost = new Set(postCaseLabels);
    
    // Print parsed action names from Code.gs
    console.log('GET actions declared in Code.gs:', [...actualGet].sort().join(', '));
    console.log('POST actions declared in Code.gs:', [...actualPost].sort().join(', '));
    
    // Compute missing/extra by comparing derived sets
    const getMissing = getActions.filter(a => !actualGet.has(a));
    const getExtra = [...actualGet].filter(a => !getActions.includes(a));
    const postMissing = postActions.filter(a => !actualPost.has(a));
    const postExtra = [...actualPost].filter(a => !postActions.includes(a));
    
    check('Code.gs GET actions match contract', getMissing.length === 0 && getExtra.length === 0,
      `missing=${getMissing.join(',')}, extra=${getExtra.join(',')}, actual=[${[...actualGet].join(',')}]`);
    check('Code.gs POST actions match contract', postMissing.length === 0 && postExtra.length === 0,
      `missing=${postMissing.join(',')}, extra=${postExtra.join(',')}, actual=[${[...actualPost].join(',')}]`);
    
    // Print summary counts
    console.log(`GET n/${getActions.length}: ${getSuccessCount}/${getActions.length}`);
    console.log(`POST n/${postActions.length}: ${postSuccessCount}/${postActions.length}`);
    
    // Prove parity fails when one case is renamed in a copy
    {
      const codeGs = readFileSync(codeGsPath, 'utf-8');
      // Create a copy with one case renamed
      const codeGsCopy = codeGs.replace(
        /case 'confirmRoster':/g,
        "case 'confirmRosterModified':"
      );
      
      // Parse the copy's case labels
      const doPostMatchCopy = codeGsCopy.match(/function doPost\([^)]*\)\s*{[\s\S]*?^}/m);
      const postCaseLabelsCopy = [];
      if (doPostMatchCopy) {
        const caseRegex = /case\s+['"]([^'"]+)['"]\s*:/g;
        let match;
        while ((match = caseRegex.exec(doPostMatchCopy[0])) !== null) {
          postCaseLabelsCopy.push(match[1]);
        }
      }
      const actualPostCopy = new Set(postCaseLabelsCopy);
      
      const postExpected = new Set(postActions);
      const postMissingCopy = [...postExpected].filter(a => !actualPostCopy.has(a));
      const postExtraCopy = [...actualPostCopy].filter(a => !postExpected.has(a));
      
      check('Parity fails when case renamed', postExtraCopy.length > 0 || postMissingCopy.length > 0,
        `rename test - missing=${postMissingCopy.join(',')}, extra=${postExtraCopy.join(',')}`);
      
    }

  } catch (err) {
    console.error('Error during checks:', err);
    failCount++;
  } finally {
    console.log('Stopping server...');
    if (serverProcess) {
      serverProcess.kill();
      await once(serverProcess, 'exit');
    }
  }

  if (failCount > 0) {
    console.log(`${failCount} check(s) failed`);
    process.exit(1);
  }
  console.log('all contract properties held');
}

main();