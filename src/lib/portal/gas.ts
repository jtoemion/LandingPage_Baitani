export type GasResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; kind: 'config' | 'network' | 'upstream'; message: string; code?: string; claim?: unknown };

function getConfig(): { url: string; key: string } | null {
  const url = process.env.PORTAL_API_URL;
  const key = process.env.PORTAL_API_KEY;
  if (!url || !key) return null;
  return { url, key };
}

export async function gasGet<T = unknown>(
  action: string,
  params?: Record<string, string | number | undefined>
): Promise<GasResult<T>> {
  const cfg = getConfig();
  if (!cfg) return { ok: false, kind: 'config', message: 'Portal backend belum dikonfigurasi.' };

  const search = new URLSearchParams({ action, apiKey: cfg.key });
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) search.set(k, String(v));
    }
  }

  const url = `${cfg.url}?${search.toString()}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(15000),
      cache: 'no-store',
    });
  } catch {
    return { ok: false, kind: 'network', message: 'Portal backend tidak dapat dihubungi.' };
  }

  let json: { success?: boolean; data?: T; error?: string; code?: string; claim?: unknown };
  try {
    json = await res.json();
  } catch {
    return { ok: false, kind: 'upstream', message: 'Portal backend tidak dapat dihubungi.' };
  }
  if (!res.ok || !json?.success) {
    return { ok: false, kind: 'upstream', message: json?.error || 'Portal backend tidak dapat dihubungi.', code: json?.code, claim: json?.claim };
  }

  return { ok: true, data: json.data as T };
}

export async function gasPost<T = unknown>(
  action: string,
  data: Record<string, unknown>
): Promise<GasResult<T>> {
  const cfg = getConfig();
  if (!cfg) return { ok: false, kind: 'config', message: 'Portal backend belum dikonfigurasi.' };

  const body = JSON.stringify({ apiKey: cfg.key, action, data });

  let res: Response;
  try {
    res = await fetch(cfg.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body,
      signal: AbortSignal.timeout(15000),
      cache: 'no-store',
    });
  } catch {
    return { ok: false, kind: 'network', message: 'Portal backend tidak dapat dihubungi.' };
  }

  let json: { success?: boolean; data?: T; error?: string; message?: string; code?: string; claim?: unknown; user?: unknown; familyMembers?: unknown };
  try {
    json = await res.json();
  } catch {
    return { ok: false, kind: 'upstream', message: 'Portal backend tidak dapat dihubungi.' };
  }

  if (!res.ok || !json?.success) {
    return { ok: false, kind: 'upstream', message: json?.error || json?.message || 'Portal backend tidak dapat dihubungi.', code: json?.code, claim: json?.claim };
  }

  // GAS returns data at top level (user, familyMembers, etc.) or wrapped in data
  const resultData = json.data ?? json;
  return { ok: true, data: resultData as T };
}