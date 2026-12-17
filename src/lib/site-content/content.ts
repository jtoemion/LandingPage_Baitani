import { MAX_IMAGE_CHARS, SITE_FIELDS, SITE_FIELD_BY_KEY, type SiteField } from './registry';

export type SiteContentValue = string | string[] | Record<string, string>[];
export type SiteContent = Record<string, SiteContentValue>;

/** The seed: exactly what the landing page showed before this feature. */
export function defaultSiteContent(): SiteContent {
  const out: SiteContent = {};
  for (const field of SITE_FIELDS) out[field.key] = structuredClone(field.default);
  return out;
}

function isScalar(value: unknown): value is string {
  return typeof value === 'string';
}

function validImage(value: string): boolean {
  if (value.length > MAX_IMAGE_CHARS) return false;
  return value.startsWith('data:image/') || /^https?:\/\//.test(value) || value.startsWith('/');
}

function validFieldValue(field: SiteField, value: unknown): value is SiteContentValue {
  if (field.type === 'list') {
    return Array.isArray(value) && value.every((item) => isScalar(item) && item.length <= 2000);
  }
  if (field.type === 'items') {
    if (!Array.isArray(value) || value.length > 50) return false;
    return value.every((item) => item && typeof item === 'object' && !Array.isArray(item) &&
      Object.entries(item as Record<string, unknown>).every(([key, v]) => {
        const schema = field.itemFields?.find((f) => f.key === key);
        if (!schema || !isScalar(v)) return false;
        if (schema.type === 'image') return validImage(v);
        return v.length <= 4000;
      }));
  }
  if (!isScalar(value)) return false;
  if (field.type === 'image') return validImage(value);
  return value.length <= 8000;
}

/** Stored overrides merged over the seed; unknown or malformed keys fall back to the seed. */
export function mergeSiteContent(stored: unknown): SiteContent {
  const out = defaultSiteContent();
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return out;
  for (const [key, value] of Object.entries(stored as Record<string, unknown>)) {
    const field = SITE_FIELD_BY_KEY.get(key);
    if (field && validFieldValue(field, value)) out[key] = value;
  }
  return out;
}

export type PatchResult = { ok: true; patch: SiteContent } | { ok: false; message: string };

/** Only known keys with well-formed values may be written. */
export function validateSiteContentPatch(input: unknown): PatchResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, message: 'Body harus berupa objek JSON.' };
  }
  const entries = Object.entries(input as Record<string, unknown>);
  if (entries.length === 0) return { ok: false, message: 'Tidak ada konten yang dikirim.' };
  if (entries.length > SITE_FIELDS.length) return { ok: false, message: 'Terlalu banyak field konten.' };
  const patch: SiteContent = {};
  for (const [key, value] of entries) {
    const field = SITE_FIELD_BY_KEY.get(key);
    if (!field) return { ok: false, message: `Field konten tidak dikenal: ${key}.` };
    if (!validFieldValue(field, value)) {
      if (field.type === 'image') return { ok: false, message: `Gambar tidak valid untuk: ${key} (URL/data URL gambar, maks ~512 KB).` };
      return { ok: false, message: `Nilai tidak valid untuk: ${key}.` };
    }
    patch[key] = value;
  }
  return { ok: true, patch };
}

export function groupSiteFields(): { group: string; fields: SiteField[] }[] {
  const groups = new Map<string, SiteField[]>();
  for (const field of SITE_FIELDS) {
    if (!groups.has(field.group)) groups.set(field.group, []);
    groups.get(field.group)!.push(field);
  }
  return [...groups.entries()].map(([group, fields]) => ({ group, fields }));
}
