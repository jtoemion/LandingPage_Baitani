#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE_URL = 'http://localhost:3000';
const PORTAL_SCREENS = [
  '/portal/pastoral',
  '/portal/roster',
];

const VIEWPORTS = [
  '280x653@3',
  '320x568@2',
  '360x640@2',
  '390x844@3',
  '430x932@3',
  '640x360@2',
  '844x390@3',
  '820x1180@2',
  '1180x820@2',
  '1024x600@1',
  '1280x720@1',
  '1440x900@1',
  '1920x1080@1',
  '2560x1440@1',
  '3440x1440@1',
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
  // Read existing results
  const existingContent = readFileSync(OUTPUT_FILE, 'utf-8');
  console.log('Existing output:');
  console.log(existingContent);
  
  // Parse existing totals
  let totalBroken = 143 + 42 + 16; // from /portal, /portal/sensus, /portal/presensi
  let totalWeak = 43 + 140 + 157;
  let totalInfo = 2 + 0 + 0;
  const brokenLines = [
    'BROKEN  /portal  broken=143 weak=43 info=2',
    'BROKEN  /portal/sensus  broken=42 weak=140 info=0',
    'BROKEN  /portal/presensi  broken=16 weak=157 info=0',
  ];
  const perScreenResults = [
    { screen: '/portal', broken: 143, weak: 43, info: 2, totalStates: 0, totalElements: 0 },
    { screen: '/portal/sensus', broken: 42, weak: 140, info: 0, totalStates: 0, totalElements: 0 },
    { screen: '/portal/presensi', broken: 16, weak: 157, info: 0, totalStates: 0, totalElements: 0 },
  ];
  
  for (const screen of PORTAL_SCREENS) {
    const url = `${BASE_URL}${screen}`;
    const label = `must-not-break/${screen.replace(/\//g, '-').slice(1) || 'portal'}`;
    
    const result = await runShots(url, VIEWPORTS, label);
    perScreenResults.push({ screen, ...result });
    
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
    `command npx 100x shots <url> --label must-not-break --viewports ${VIEWPORTS.join(',')} --steps ${STEPS_FILE} --resize-test --fail-on-broken`,
    `date ${new Date().toISOString()}`,
    '',
    `per-screen:`,
    ...perScreenResults.map(r => `  ${r.screen}: broken=${r.broken} weak=${r.weak} info=${r.info} states=${r.totalStates} elements=${r.totalElements}`),
    '',
    `totals: broken=${totalBroken} weak=${totalWeak} info=${totalInfo}`,
    '',
    brokenLines.length > 0 ? `BROKEN lines:` : `BROKEN lines: (none)`,
    ...brokenLines,
  ];
  
  writeFileSync(OUTPUT_FILE, outputLines.join('\n'));
  console.log(`\n=== FINAL RESULTS ===`);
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