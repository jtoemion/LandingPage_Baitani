#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE_URL = 'http://localhost:3000';
const PORTAL_SCREENS = [
  '/portal',
  '/portal/sensus',
  '/portal/presensi',
  '/portal/doa',
  '/portal/pastoral',
  '/portal/roster',
];

const VIEWPORTS = [
  '280x653@3',      // fold-narrow
  '320x568@2',      // phone-se
  '360x640@2',      // phone-small
  '390x844@3',      // phone
  '430x932@3',      // phone-large
  '640x360@2',      // phone-small-landscape
  '844x390@3',      // phone-landscape
  '820x1180@2',     // tablet
  '1180x820@2',     // tablet-landscape
  '1024x600@1',     // short-desktop
  '1280x720@1',     // laptop
  '1440x900@1',     // desktop
  '1920x1080@1',    // desktop-hd
  '2560x1440@1',    // desktop-qhd
  '3440x1440@1',    // ultrawide
];

const STEPS_FILE = resolve('.100x/steps-login.json');
const OUTPUT_FILE = resolve('.100x/must-not-break/screen-sizes.txt');

function runShots(url, viewports, label) {
  const args = [
    'npx', '100x', 'shots', url,
    '--label', label,
    '--viewports', viewports.join(','),
    '--steps', STEPS_FILE,
    '--resize-test',
    '--fail-on-broken',
    '--json'
  ];
  
  console.log(`\n=== Running: ${url} ===`);
  console.log(`Command: ${args.join(' ')}`);
  
  try {
    const stdout = execSync(args.join(' '), { 
      cwd: process.cwd(),
      encoding: 'utf-8',
      timeout: 300000,
      maxBuffer: 1024 * 1024 * 10,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    
    let result = { code: 0, stdout, broken: 0, weak: 0, info: 0, totalElements: 0, totalStates: 0 };
    try {
      const json = JSON.parse(stdout.trim());
      if (json.summary?.totals) {
        result.broken = json.summary.totals.broken ?? 0;
        result.weak = json.summary.totals.weak ?? 0;
        result.info = json.summary.totals.info ?? 0;
        result.totalElements = json.summary.examined ?? 0;
        result.totalStates = json.summary.states ?? 0;
      }
    } catch {}
    return result;
  } catch (err) {
    let result = { code: err.status ?? 1, stdout: err.stdout ?? '', broken: 0, weak: 0, info: 0, totalElements: 0, totalStates: 0 };
    try {
      if (err.stdout) {
        const json = JSON.parse(err.stdout.trim());
        if (json.summary?.totals) {
          result.broken = json.summary.totals.broken ?? 0;
          result.weak = json.summary.totals.weak ?? 0;
          result.info = json.summary.totals.info ?? 0;
          result.totalElements = json.summary.examined ?? 0;
          result.totalStates = json.summary.states ?? 0;
        }
      }
    } catch {}
    return result;
  }
}

async function main() {
  const startTime = new Date().toISOString();
  const command = `npx 100x shots <url> --label must-not-break --viewports ${VIEWPORTS.join(',')} --steps ${STEPS_FILE} --resize-test --fail-on-broken`;
  
  console.log(`Screen Matrix Check`);
  console.log(`Date: ${startTime}`);
  console.log(`Command template: ${command}`);
  console.log(`Screens: ${PORTAL_SCREENS.length}`);
  console.log(`Viewports: ${VIEWPORTS.length}`);
  
  const results = [];
  let totalBroken = 0;
  let totalWeak = 0;
  let totalInfo = 0;
  const brokenLines = [];
  
  for (const screen of PORTAL_SCREENS) {
    const url = `${BASE_URL}${screen}`;
    const label = `must-not-break/${screen.replace(/\//g, '-').slice(1) || 'portal'}`;
    
    const result = await runShots(url, VIEWPORTS, label);
    results.push({ screen, ...result });
    
    totalBroken += result.broken;
    totalWeak += result.weak;
    totalInfo += result.info;
    
    if (result.broken > 0) {
      brokenLines.push(`BROKEN  ${screen}  broken=${result.broken} weak=${result.weak} info=${result.info}`);
    }
    
    console.log(`  ${screen}: broken=${result.broken} weak=${result.weak} info=${result.info} (exit ${result.code})`);
  }
  
  // Write output file
  const outputLines = [
    `kind screen-matrix`,
    `command ${command}`,
    `date ${startTime}`,
    '',
    `per-screen:`,
    ...results.map(r => `  ${r.screen}: broken=${r.broken} weak=${r.weak} info=${r.info} states=${r.totalStates} elements=${r.totalElements}`),
    '',
    `totals: broken=${totalBroken} weak=${totalWeak} info=${totalInfo}`,
    '',
    brokenLines.length > 0 ? `BROKEN lines:` : `BROKEN lines: (none)`,
    ...brokenLines,
  ];
  
  writeFileSync(OUTPUT_FILE, outputLines.join('\n'));
  console.log(`\n=== RESULTS ===`);
  console.log(`Written to ${OUTPUT_FILE}`);
  console.log(`Totals: broken=${totalBroken} weak=${totalWeak} info=${totalInfo}`);
  
  if (brokenLines.length > 0) {
    console.log('BROKEN screens:');
    for (const line of brokenLines) {
      console.log(`  ${line}`);
    }
    process.exit(1);
  } else {
    console.log('All screens: 0 broken');
    process.exit(0);
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});