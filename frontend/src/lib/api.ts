// Access token lives in memory only; the refresh token is an httpOnly cookie managed by the API.
let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;

export const setToken = (t: string | null) => { accessToken = t; };
export const getToken = () => accessToken;

export class ApiError extends Error {
  status: number;
  details?: any;
  constructor(status: number, message: string, details?: any) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function doRefresh(): Promise<boolean> {
  try {
    const r = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
    if (!r.ok) return false;
    accessToken = (await r.json()).accessToken;
    return true;
  } catch { return false; }
}
export function refreshSession() {
  if (!refreshing) refreshing = doRefresh().finally(() => { refreshing = null; });
  return refreshing;
}

type Opts = { method?: string; body?: unknown; query?: Record<string, any> };

const qs = (query?: Record<string, any>) => {
  if (!query) return '';
  const p = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.set(k, String(v)); });
  const s = p.toString();
  return s ? `?${s}` : '';
};

async function request(path: string, opts: Opts, retry = true): Promise<Response> {
  const res = await fetch(`/api${path}${qs(opts.query)}`, {
    method: opts.method || 'GET',
    credentials: 'include',
    headers: { ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  if (res.status === 401 && retry && !path.startsWith('/auth/login')) {
    if (await refreshSession()) return request(path, opts, false);
    accessToken = null;
    if (typeof window !== 'undefined' && !location.pathname.startsWith('/login')) location.href = '/login';
  }
  return res;
}

export async function api<T = any>(path: string, opts: Opts = {}): Promise<T> {
  const res = await request(path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.message || 'Request failed', data.details);
  return data as T;
}

export async function downloadFile(path: string, query: Record<string, any>, filename: string) {
  const res = await request(path, { query });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new ApiError(res.status, d.message || 'Download failed');
  }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
