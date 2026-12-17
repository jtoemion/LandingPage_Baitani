import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';

// Logout revocation is guaranteed only within one long-lived server process
// using a writable, persistent store. Process-local caches and file writes are
// not coordinated across processes or instances; serverless/multi-instance
// deployments require a shared, atomic revocation store before use.

const DEFAULT_STORE_PATH = join(process.cwd(), 'data', 'runtime', 'session-versions.json');
const TMP_FALLBACK_PATH = join(tmpdir(), 'baitani-portal-session-versions.json');

let storePath = process.env.PORTAL_SESSION_STORE_PATH || DEFAULT_STORE_PATH;

interface SessionVersions {
  [uid: string]: number;
}

let cache: SessionVersions = {};
let lastMtime = 0;

function ensureDirFor(path: string) {
  const dir = dirname(path);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

function readFromDisk(): SessionVersions {
  try {
    const raw = readFileSync(/* turbopackIgnore: true */ storePath, 'utf-8');
    return JSON.parse(raw) as SessionVersions;
  } catch {
    return {};
  }
}

function writeToDisk(versions: SessionVersions): boolean {
  const raw = JSON.stringify(versions);
  const tryWrite = (path: string): boolean => {
    try {
      ensureDirFor(path);
      const tmpPath = path + '.tmp';
      writeFileSync(tmpPath, raw, 'utf-8');
      renameSync(tmpPath, path);
      return true;
    } catch {
      return false;
    }
  };

  if (tryWrite(storePath)) return true;
  // Netlify/Lambda filesystems can be read-only outside /tmp.
  if (storePath !== TMP_FALLBACK_PATH) {
    storePath = TMP_FALLBACK_PATH;
    if (tryWrite(storePath)) return true;
  }
  return false;
}

function getMtime(): number {
  try {
    return statSync(/* turbopackIgnore: true */ storePath).mtimeMs;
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
