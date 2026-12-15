// F5 manual proof (no 100x CLI): authenticated portal screens x 15 widths.
// Runs against prod server :3100 + mock GAS :4100. Synthetic accounts only.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = 'http://localhost:3100';
const WIDTHS = [280, 320, 360, 390, 430, 480, 600, 640, 768, 820, 1024, 1180, 1280, 1440, 1920];
const SCREENS = [
  { path: '/portal', wa: '081200000001', role: 'Gembala' },
  { path: '/portal', wa: '081200000004', role: 'Jemaat' },
  { path: '/portal/sensus', wa: '081200000002', role: 'Sekretariat' },
  { path: '/portal/presensi', wa: '081200000002', role: 'Sekretariat' },
  { path: '/portal/doa', wa: '081200000001', role: 'Gembala' },
  { path: '/portal/pastoral', wa: '081200000001', role: 'Gembala' },
  { path: '/portal/roster', wa: '081200000003', role: 'Guru' },
];
const SHOTS = '/home/juju43x/Repo/LandingPage_Baitani-100x-work/.100x/shots/manual-round2';
mkdirSync(SHOTS, { recursive: true });
mkdirSync('/home/juju43x/Repo/LandingPage_Baitani-100x-work/.100x/must-not-break', { recursive: true });

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const lines = [];
const totals = { states: 0, elements: 0, broken: 0, consoleErrors: 0 };

for (const s of SCREENS) {
  let elements = 0, broken = 0, errors = 0;
  const brokenNotes = [];
  for (const w of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
    const login = await ctx.request.post(`${BASE}/api/portal/login`, {
      data: { no_whatsapp: s.wa, pin: '123456' },
    });
    if (!login.ok()) { brokenNotes.push(`${w}px:LOGIN_FAIL(${login.status()})`); broken++; await ctx.close(); continue; }
    const page = await ctx.newPage();
    const consoleErrors = [];
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 120)); });
    page.on('pageerror', e => consoleErrors.push(String(e).slice(0, 120)));
    await page.goto(`${BASE}${s.path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1800);
    const m = await page.evaluate(() => {
      const de = document.documentElement;
      const bodyText = document.body ? document.body.innerText : '';
      return {
        elements: document.querySelectorAll('*').length,
        overflow: Math.max(0, de.scrollWidth - window.innerWidth),
        errorBanner: /Gagal memuat|Terjadi kesalahan|tidak dapat dimuat/i.test(bodyText),
        url: location.pathname,
      };
    });
    elements += m.elements;
    const bad = m.overflow > 2 || m.errorBanner || consoleErrors.length > 0 || (m.url !== s.path && !m.url.startsWith(s.path));
    if (bad) {
      broken++;
      brokenNotes.push(`${w}px:overflow=${m.overflow},errorBanner=${m.errorBanner},console=${consoleErrors.length},url=${m.url}${consoleErrors.length ? ' | ' + consoleErrors[0] : ''}`);
    }
    errors += consoleErrors.length;
    if (w === 360 || w === 1440) {
      await page.screenshot({ path: `${SHOTS}/${s.path.replaceAll('/', '_') || '_root'}-${s.role}-${w}.png` });
    }
    totals.states++;
    await ctx.close();
  }
  totals.elements += elements; totals.broken += broken; totals.consoleErrors += errors;
  const label = `${s.path} as ${s.role}`;
  lines.push(`${label}, viewports=${WIDTHS.length}, elements=${elements}, broken=${broken}, weak=consoleErrors:${errors}`);
  for (const n of brokenNotes) lines.push(`  BROKEN ${label} ${n}`);
  console.log(lines[lines.length - 1]);
}
await browser.close();

const header = [
  'F5 screen-size proof (manual, no 100x CLI on this machine)',
  `date: ${new Date().toISOString()}`,
  'command: node .100x/review/f5-proof.mjs (playwright-core 1.66.0 + /usr/bin/google-chrome, prod server :3100, mock GAS :4100)',
  'method: real API login per screen role, cookie in browser context, 15 widths 280..1920, domcontentloaded + 1800ms settle',
  'broken = horizontal overflow >2px OR error banner text (Gagal memuat/Terjadi kesalahan) OR console/page errors OR redirect away from target screen',
  `screenshots: .100x/shots/manual-round2/ at 360px and 1440px per screen`,
  '',
];
const out = [...header, ...lines, '', `TOTAL states=${totals.states}, elements=${totals.elements}, broken=${totals.broken}, consoleErrors=${totals.consoleErrors}`].join('\n') + '\n';
writeFileSync('/home/juju43x/Repo/LandingPage_Baitani-100x-work/.100x/must-not-break/screen-sizes.txt', out);
console.log(out);
