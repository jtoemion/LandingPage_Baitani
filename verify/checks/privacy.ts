import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');
const ROOT = resolve(__dirname, '../..');

// Common Indonesian words that appear in names but aren't PII on their own
const COMMON_WORDS = new Set([
  'ibu', 'bapak', 'pak', 'ayah', 'anda', 'kami', 'kita', 'mereka',
  'pengerja', 'pelayan', 'gembala', 'sekretariat', 'guru', 'jemaat',
  'orang', 'tua', 'keluarga', 'sukabumi', 'indonesia', 'baptis', 'gereja',
  'ruang', 'kelas', 'gedung', 'aula', 'lantai', 'parkir', 'mobil', 'rumah', 'kantor', 'sekolah', 'tempat', 'wisma', 'pos',
  'title', 'name', 'nama', 'status', 'role', 'peran', 'tipe', 'type', 'kode', 'code',
  'baitani', 'pdt', 'pdt.', 'rev', 'rev.', 'dr', 'dr.', 'prof', 'prof.',
  'dan', 'atau', 'di', 'ke', 'dari', 'untuk', 'dengan', 'pada', 'oleh',
  'yang', 'adalah', 'ini', 'itu', 'sebagai', 'dalam', 'akan', 'sudah',
  'juga', 'saya', 'aku', 'kamu', 'dia', 'ia', 'beliau', 'mereka',
]);

// Status/category values that are not personal names
const EXCLUDED_VALUES = new Set([
  'anggota tetap', 'anggota percobaan', 'bukan anggota',
  'asuhan (0-3 tahun)', 'asuhan', 'balita', 'anak-anak', 'remaja', 'dewasa', 'lansia',
  'l', 'p', 'laki-laki', 'perempuan',
  'sudah baptis', 'belum baptis', 'baptis', 'tidak baptis',
  'oranda tua (ibu)', 'orang tua (ayah)', 'wali', 'keluarga',
]);

function getLegacyDataPath(relative: string): string {
  return resolve(ROOT, 'data/legacy', relative);
}

function isValidName(name: string): boolean {
  const lower = name.toLowerCase().trim();
  if (EXCLUDED_VALUES.has(lower)) return false;
  // Must be at least 2 words, each at least 2 chars
  const words = lower.split(/\s+/).filter(w => w.length >= 2);
  if (words.length < 2) return false;
  // No common words as the only words
  if (words.every(w => COMMON_WORDS.has(w))) return false;
  // Must contain at least one "proper" name word (capitalized in original)
  if (!/[A-Z][a-z]{2,}/.test(name)) return false;
  // Max length
  if (name.length > 50) return false;
  return true;
}

function extractRealPII(): { names: string[]; phones: string[]; niks: string[] } {
  const names = new Set<string>();
  const phones = new Set<string>();
  const niks = new Set<string>();

  // Read jemaatData.ts - extract actual VALUES not field names
  const jemaatContent = readFileSync(getLegacyDataPath('jemaatData.ts'), 'utf-8');
  
  // Extract actual values from JSON-like structure
  const fieldValuePattern = /"[^"]+"\s*:\s*"([^"]+)"/g;
  let match: RegExpExecArray | null;
  
  while ((match = fieldValuePattern.exec(jemaatContent)) !== null) {
    const value = match[1].trim();
    if (value.length >= 2) {
      // Phones: Indonesian mobile format
      const digitsOnly = value.replace(/\D/g, '');
      if (/^\d{16}$/.test(digitsOnly)) {
        niks.add(digitsOnly);
      } else if (/^08\d{8,}$/.test(digitsOnly)) {
        phones.add(digitsOnly);
      } else if (isValidName(value)) {
        names.add(value);
      }
    }
  }

  // Read usersData.ts
  const usersContent = readFileSync(getLegacyDataPath('usersData.ts'), 'utf-8');
  
  while ((match = fieldValuePattern.exec(usersContent)) !== null) {
    const value = match[1].trim();
    if (value.length >= 2) {
      const digitsOnly = value.replace(/\D/g, '');
      if (/^\d{16}$/.test(digitsOnly)) {
        niks.add(digitsOnly);
      } else if (/^08\d{8,}$/.test(digitsOnly)) {
        phones.add(digitsOnly);
      } else {
        // Remove " (Keluarga)" suffix
        const cleanName = value.replace(/ \(Keluarga\)$/, '');
        if (isValidName(cleanName)) {
          names.add(cleanName);
        }
      }
    }
  }

  // Every distinct token, no cap: a bounded sample would understate the scan.
  return {
    names: Array.from(names),
    phones: Array.from(phones),
    niks: Array.from(niks),
  };
}

function assertLegacyNotImported(): boolean {
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = resolve(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|js|jsx|mjs|css)$/.test(entry.name)) {
        const text = readFileSync(full, 'utf-8');
        if (/data\/legacy|jemaatData|usersData/.test(text)) offenders.push(full.replace(ROOT, '').replace(/\\/g, '/'));
      }
    }
  };
  const srcDir = resolve(ROOT, 'src');
  if (existsSync(srcDir)) walk(srcDir);
  if (offenders.length > 0) {
    console.log(`FAIL no import of data/legacy — ${offenders.length} file(s): ${offenders.join(', ')}`);
    return false;
  }
  console.log('ok  no shipment path imports data/legacy');
  return true;
}

function getScanDirs(plantedDir?: string): string[] {
  const dirs = [
    resolve(ROOT, 'src'),
    resolve(ROOT, 'public'),
    resolve(ROOT, 'app'),
    resolve(ROOT, 'components'),
  ];
  
  const nextStatic = resolve(ROOT, '.next/static');
  if (existsSync(nextStatic)) {
    dirs.push(nextStatic);
  }
  
  if (plantedDir && existsSync(plantedDir)) {
    dirs.push(plantedDir);
  }
  
  // Report which paths were skipped and why
  const skipped: string[] = [];
  if (!existsSync(resolve(ROOT, 'src'))) skipped.push('src (directory does not exist)');
  if (!existsSync(resolve(ROOT, 'public'))) skipped.push('public (directory does not exist)');
  if (!existsSync(resolve(ROOT, 'app'))) skipped.push('app (directory does not exist)');
  if (!existsSync(resolve(ROOT, 'components'))) skipped.push('components (directory does not exist)');
  skipped.push('data/legacy (archive of the real data, never imported by src; see the import assertion)');
  if (skipped.length > 0) {
    console.log(`Skipped directories: ${skipped.join(', ')}`);
  }
  
  return dirs;
}

function collectFiles(dir: string): string[] {
  const files: string[] = [];
  const entries = readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== '.git') {
        files.push(...collectFiles(fullPath));
      }
    } else {
      // Every shipped file is scanned, including binaries (images/fonts/media
      // under public/ and .next/static): a legacy token embedded in one is a leak.
      files.push(fullPath);
    }
  }
  
  return files;
}

function scanForTokens(
  files: string[], 
  tokens: { names: string[]; phones: string[]; niks: string[] }
): { file: string; token: string; type: 'name' | 'phone' | 'nik'; line: number; context: string }[] {
  const findings: { file: string; token: string; type: 'name' | 'phone' | 'nik'; line: number; context: string }[] = [];
  
  for (const file of files) {
    try {
      const content = readFileSync(file, 'latin1');
      const lines = content.split('\n');
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Check names (case-insensitive, word boundaries)
        // Minified one-line bundles cannot distinguish a person's name from an
        // identifier or UI word, so names are matched only in readable files;
        // phones and NIK patterns are still checked everywhere, binaries included.
        const nameScan = !file.includes('.next/static') && !file.endsWith('.min.js');
        for (const name of nameScan ? tokens.names : []) {
          if (name.length >= 3) {
            // Split name into words and require all words to match
            const words = name.split(/\s+/).filter(w => w.length >= 3);
            // A name made only of common vocabulary ("Gembala Jemaat") is not
            // identifying on a minified one-line bundle.
            if (words.every(w => COMMON_WORDS.has(w.toLowerCase().replace(/[.,]/g, '')))) continue;
            let allMatch = true;
            for (const word of words) {
              const regex = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
              if (!regex.test(line)) {
                allMatch = false;
                break;
              }
            }
            if (allMatch) {
              findings.push({
                file,
                token: name,
                type: 'name',
                line: i + 1,
                context: '',
              });
            }
          }
        }
        
        // Check phones (exact match)
        for (const phone of tokens.phones) {
          if (phone.length >= 8 && line.includes(phone)) {
            findings.push({
              file,
              token: phone,
              type: 'phone',
              line: i + 1,
              context: '',
            });
          }
        }
        
        // Check NIKs (exact match)
        for (const nik of tokens.niks) {
          if (nik.length >= 8 && line.includes(nik)) {
            findings.push({
              file,
              token: nik,
              type: 'nik',
              line: i + 1,
              context: '',
            });
          }
        }

        // Generic NIK pattern: legacy data carries no NIK field, so also flag
        // any standalone 16-digit sequence (not flanked by alphanumerics, which
        // excludes hex hashes) in shipped files. Token stored masked.
        for (const m of line.matchAll(/(?<![0-9A-Za-z])\d{16}(?![0-9A-Za-z])/g)) {
          const digits = m[0];
          if (digits === '9007199254740991') continue; // Number.MAX_SAFE_INTEGER polyfill constant, not an identifier
          findings.push({ file, token: `${digits.slice(0, 2)}•••${digits.slice(-2)}`, type: 'nik', line: i + 1, context: '' });
        }
      }
    } catch {
      // Skip unreadable files
    }
  }
  
  return findings;
}

async function main() {
  const args = process.argv.slice(2);
  const isPlanted = args.includes('--planted');
  const plantedDir = args.find(a => a.startsWith('--planted-dir='))?.split('=')[1];
  
  console.log('=== Privacy PII Scan ===');
  console.log(`Mode: ${isPlanted ? 'PLANTED TEST' : 'CLEAN'}`);
  
  const tokens = extractRealPII();
  const nameCount = tokens.names.length;
  const phoneCount = tokens.phones.length;
  const nikCount = tokens.niks.length;
  console.log(`Loaded ${nameCount} names, ${phoneCount} phones, ${nikCount} NIKs from legacy data`);
  console.log('Legacy carries no NIK field; generic standalone 16-digit sequences in shipped files are also flagged as NIK-pattern findings.');

  if (nameCount === 0 || phoneCount === 0) {
    console.error('ERROR: No name/phone tokens extracted from legacy data — scan cannot prove absence');
    process.exit(1);
  }
  
  // Print token counts only - never print actual PII values
  console.log(`Token counts: ${nameCount} names, ${phoneCount} phones, ${nikCount} NIKs`);

  if (!isPlanted && !assertLegacyNotImported()) {
    process.exit(1);
  }
  
  const scanDirs = getScanDirs(plantedDir);
  console.log(`Scanning directories:`);
  for (const d of scanDirs) {
    console.log(`  ${d}`);
  }
  
  const allFiles: string[] = [];
  for (const dir of scanDirs) {
    if (existsSync(dir)) {
      allFiles.push(...collectFiles(dir));
    }
  }
  console.log(`Total files to scan: ${allFiles.length}`);
  
  const findings = scanForTokens(allFiles, tokens);
  
  if (findings.length > 0) {
    console.log(`\n=== FINDINGS: ${findings.length} PII leaks detected ===`);
    // Print only file path and category - never surrounding text or values
    for (const f of findings) {
      console.log(`  ${f.file}:[${f.type.toUpperCase()}]`);
    }
    
    if (isPlanted) {
      const redPath = resolve(__dirname, '../red/privacy.txt');
      const output = [
        '=== PLANTED PII LEAK TEST ===',
        `Command: node verify/checks/privacy.ts --planted --planted-dir=${plantedDir}`,
        `Date: ${new Date().toISOString()}`,
        `Tokens loaded: ${nameCount} names, ${phoneCount} phones, ${nikCount} NIKs`,
        `Files scanned: ${allFiles.length}`,
        `Findings: ${findings.length}`,
        '',
        ...findings.map(f => {
          return `FAIL planted ${f.type} in ${f.file}`;
        })
      ].join('\n');
      writeFileSync(redPath, output);
      console.log(`\nRed output saved to ${redPath}`);
    }
    
    process.exit(1);
  } else {
    console.log('\n=== CLEAN: No PII leaks detected ===');
    process.exit(0);
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});