import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Logout revocation is guaranteed only within one long-lived server process
// using a writable, persistent store. Process-local caches and file writes are
// not coordinated across processes or instances; serverless/multi-instance
// deployments require a shared, atomic revocation store before use.

const DATA_DIR = join(process.cwd(), 'data', 'runtime');
const STORE_PATH = process.env.PORTAL_SESSION_STORE_PATH || join(DATA_DIR, 'session-versions.json');
const TEMP_PATH = process.env.PORTAL_SESSION_STORE_PATH 
  ? process.env.PORTAL_SESSION_STORE_PATH + '.tmp' 
  : join(DATA_DIR, 'session-versions.json.tmp');

interface SessionVersions {
  [uid: string]: number;
}

let cache: SessionVersions = {};
let lastMtime = 0;

function ensureDir() {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readFromDisk(): SessionVersions {
  ensureDir();
  try {
    const raw = readFileSync(STORE_PATH, 'utf-8');
    return JSON.parse(raw) as SessionVersions;
  } catch {
    return {};
  }
}

function writeToDisk(versions: SessionVersions) {
  ensureDir();
  writeFileSync(TEMP_PATH, JSON.stringify(versions), 'utf-8');
  renameSync(TEMP_PATH, STORE_PATH);
}

function getMtime(): number {
  try {
    return statSync(STORE_PATH).mtimeMs;
  } catch {
    return 0;
  }
}

function refreshIfNeeded(): SessionVersions {
  const mtime = getMtime();
  if (mtime > lastMtime) {
    cache = readFromDisk();
    lastMtime = mtime;
  }
  return cache;
}

export function getStoredVersion(uid: string): number {
  return refreshIfNeeded()[uid] ?? 1;
}

export function bumpStoredVersion(uid: string): number {
  const versions = refreshIfNeeded();
  const next = (versions[uid] ?? 1) + 1;
  versions[uid] = next;
  writeToDisk(versions);
  cache = versions;
  lastMtime = Date.now();
  return next;
}
