import { spawn } from 'node:child_process';
const c = spawn(process.execPath, ['scripts/mock-gas/server.mjs'], { cwd: process.cwd(), env: { ...process.env, PORT: '0', MOCK_GAS_KEY: 'k' }, stdio: ['ignore','pipe','pipe'] });
c.stdout.on('data', d => { console.log('OUT', d.toString().trim()); c.kill(); });
c.stderr.on('data', d => console.log('ERR', d.toString().trim()));
c.on('error', e => console.log('error', e.message));
c.on('exit', (code) => console.log('exit', code));
setTimeout(() => { console.log('timeout'); c.kill(); }, 6000);
