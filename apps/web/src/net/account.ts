import { create } from 'zustand';
import type { Lang } from '../lib/i18n.ts';

export interface User { id: string; name: string; email: string | null; guest: boolean; lang: Lang; games: number; wins: number; best: number }
/** Where the server is. Empty means the same address as this page. */
export const API = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';
export class ApiError extends Error { readonly key: string; readonly status: number; constructor(status: number, key: string) { super(key); this.status = status; this.key = key; } }

interface Account { user: User | null; token: string | null; server: 'unknown' | 'up' | 'down' }
export const useAccount = create<Account>()(() => ({ user: null, token: null, server: 'unknown' }));
const SIGNED = 'lj-signed';

async function call(path: string, init: { method?: string; body?: unknown } = {}): Promise<unknown> {
  const { token } = useAccount.getState(); let r: Response;
  try {
    r = await fetch(`${API}/api/v1${path}`, { method: init.method ?? 'GET', credentials: 'include', headers: { 'X-Life-Journey': '1', ...(init.body !== undefined && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) }, ...(init.body !== undefined && { body: JSON.stringify(init.body) }), signal: AbortSignal.timeout(12_000) });
  } catch { useAccount.setState({ server: 'down' }); throw new ApiError(0, 'neterr.offline'); }
  // a static host answers with a page of its own instead of the game's server
  const data = r.headers.get('content-type')?.includes('json') ? ((await r.json()) as { error?: string }) : null;
  if (!data && r.status !== 204) { useAccount.setState({ server: 'down' }); throw new ApiError(r.status, 'neterr.offline'); }
  useAccount.setState({ server: 'up' });
  if (!r.ok) throw new ApiError(r.status, `neterr.${data?.error ?? 'unknown'}`);
  return data;
}
interface Signed { accessToken: string; user: User }
const keep = (s: Signed) => { localStorage.setItem(SIGNED, '1'); useAccount.setState({ user: s.user, token: s.accessToken }); return s.user; };
let renewing: Promise<boolean> | null = null;
/** Swaps the refresh cookie for a new pair. Several callers at once share one request, because each cookie works only once. */
export const renew = () => (renewing ??= (call('/auth/refresh', { method: 'POST' }) as Promise<Signed>).then((s) => { keep(s); return true; }, (e: ApiError) => { if (e.status === 401) { localStorage.removeItem(SIGNED); useAccount.setState({ user: null, token: null }); } return false; }).finally(() => { renewing = null; }));

export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  try { return (await call(path, init)) as T; } catch (e) { if (e instanceof ApiError && e.status === 401 && useAccount.getState().user && (await renew())) return (await call(path, init)) as T; throw e; }
}
export const signIn = async (kind: 'login' | 'register' | 'guest', body: object) => keep((await call(`/auth/${kind}`, { method: 'POST', body })) as Signed);
export async function signOut() { try { await call('/auth/logout', { method: 'POST' }); } finally { localStorage.removeItem(SIGNED); useAccount.setState({ user: null, token: null }); } }
/** Picks up an earlier sign-in, if there was one on this device. */
export async function restore() { if (localStorage.getItem(SIGNED) && !useAccount.getState().user) await renew(); else if (useAccount.getState().server === 'unknown') await call('/health').catch(() => undefined); }
export async function updateMe(p: { name?: string; lang?: Lang }) { const user = await api<User>('/players/me', { method: 'PATCH', body: p }); useAccount.setState({ user }); }
