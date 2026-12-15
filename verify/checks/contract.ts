import { spawn, ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { join as joinPath } from 'node:path';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';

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
    const getActions = ['ping', 'getJemaat', 'getPresensi', 'getTamu', 'getPersembahan', 'getPokokDoa', 'getRoster', 'getBirthdays', 'getSummaryStats'];
    const postActions = ['authLogin', 'updatePin', 'submitPresensi', 'submitTamu', 'submitPersembahan', 'submitDoa', 'confirmRoster', 'updateDoaStatus'];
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
      const { status, body } = await request('', {
        method: 'POST',
        body: JSON.stringify({ apiKey: MOCK_GAS_KEY, action: 'updateDoaStatus', data: { id: 'DOA-00000001', status_terjawab: 'Sudah Dijawab' } }),
      });
      const ok = status === 200 && body.success === true && typeof body.message === 'string';
      check('updateDoaStatus returns success keys', ok, `body=${JSON.stringify(body)}`);
      if (ok) postSuccessCount++;
    }

    console.log(`GET actions passed: ${getSuccessCount}/${getActions.length}`);
    console.log(`POST actions passed: ${postSuccessCount}/${postActions.length}`);
    check('All 9 GET actions succeed', getSuccessCount === getActions.length, `got ${getSuccessCount}/${getActions.length}`);
    check('All 8 POST actions succeed', postSuccessCount === postActions.length, `got ${postSuccessCount}/${postActions.length}`);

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
    const getMissing = [...actualGet].filter(a => !getActions.includes(a));
    const getExtra = [...actualGet].filter(a => !getActions.includes(a) && !a.startsWith('case ') && a !== 'ping');
    const postMissing = [...actualPost].filter(a => !postActions.includes(a));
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
      const fsCopyPath = joinPath(process.cwd(), 'google-apps-script/Code.gs.copy');
      writeFileSync(fsCopyPath, codeGsCopy);
      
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
      
      // Clean up
      try { unlinkSync(fsCopyPath); } catch {}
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