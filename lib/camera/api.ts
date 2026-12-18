// Talks to /api/camera, and remembers who this guest or host is on this phone.
export interface CamEvent {
  code: string; name: string; event_date: string; shots_per_guest: number;
  reveal_mode: 'live' | 'timed'; reveal_at: string | null; is_open: boolean; sell_film: boolean; view_code: string; photo_count?: number;
}
export interface CamPhoto { id: string; name: string; at: string; mine: boolean; url: string; thumb: string; hd?: string }
export interface FilmPack { id: string; photos: number; kes: number }
export interface Paybill { number: string; account: string; bank: string }
export interface Album { viewOnly: boolean; extra: number; packs: FilmPack[]; pay: 'paystack' | 'mpesa'; paybill: Paybill; sales?: { orders: number; kes: number; codes: { code: string; kes: number; at: string }[] }; event: CamEvent; locked: boolean; now: string; total: number; used: number; photos: CamPhoto[] }

export class ApiError extends Error {
  constructor(public status: number, message: string, public reason?: string) { super(message); }
}

// Some browsers block storage in private mode; the camera should still work there
const fallback = new Map<string, string>();
export const store = {
  get: (k: string) => { try { return localStorage.getItem(k) ?? fallback.get(k) ?? ''; } catch { return fallback.get(k) ?? ''; } },
  set: (k: string, v: string) => { fallback.set(k, v); try { localStorage.setItem(k, v); } catch { /* kept in memory */ } },
  remove: (k: string) => { fallback.delete(k); try { localStorage.removeItem(k); } catch { /* nothing to do */ } }
};

const uuid = () => {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};
export const newId = uuid;

export const guestId = () => {
  let g = store.get('cca-cam-guest');
  if (!g) { g = uuid(); store.set('cca-cam-guest', g); }
  return g;
};

const HOST_KEY = 'cca-cam-host';
// Kept only until the browser tab is closed, so nobody finds the next visitor already signed in
store.remove(HOST_KEY); // sign-ins saved for a week by an earlier version
let heldToken = '';
export const hostToken = () => { try { return sessionStorage.getItem(HOST_KEY) || heldToken; } catch { return heldToken; } };
export const setHostToken = (t: string) => {
  heldToken = t;
  try { if (t) sessionStorage.setItem(HOST_KEY, t); else sessionStorage.removeItem(HOST_KEY); } catch { /* kept in memory */ }
};

const request = async <T,>(action: string, opts: { body?: unknown; form?: FormData; query?: string; host?: boolean } = {}): Promise<T> => {
  const headers: Record<string, string> = { 'x-guest': guestId() };
  if (opts.host) headers.Authorization = `Bearer ${hostToken()}`;
  if (opts.body) headers['Content-Type'] = 'application/json';
  // A stuck upload must not hold up the photos behind it; it is tried again with the same id
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), opts.form ? 120_000 : 30_000);
  let res: Response;
  try {
    res = await fetch(`/api/camera?action=${action}${opts.query || ''}`, {
      method: opts.body || opts.form ? 'POST' : 'GET',
      headers,
      signal: stop.signal,
      body: opts.form ?? (opts.body ? JSON.stringify(opts.body) : undefined)
    });
  } catch {
    throw new ApiError(0, 'No internet connection. Check your signal and try again.');
  } finally { clearTimeout(timer); }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ApiError(res.ok ? 500 : res.status, data?.error || 'Something went wrong. Please try again.', data?.reason);
  return data as T;
};

export const getAlbum = (code: string, host = false) => request<Album>('album', { query: `&code=${encodeURIComponent(code)}`, host });
export const deletePhoto = (id: string, host = false) => request('delete-photo', { body: { id }, host });
export const buyFilm = (code: string, pack: string) => request<{ url: string; reference: string }>('buy', { body: { code, pack } });
export const filmByMpesa = (code: string, pack: string, mpesa: string) => request<{ photos: number }>('film-mpesa', { body: { code, pack, mpesa } });
export const confirmPayment = (reference: string) => request<{ state: 'paid' | 'waiting' | 'failed'; photos: number }>('confirm', { body: { reference } });
// Payments this phone has started but not seen finish, so a guest who closes the page still gets their film
const PENDING = 'cca-cam-pending';
type Pending = { reference: string; code: string; at: number };
const readPending = (): Pending[] => {
  try { return (JSON.parse(store.get(PENDING) || '[]') as Pending[]).filter(p => Date.now() - p.at < 24 * 36e5); } catch { return []; }
};
export const pendingPayments = (code: string, minutes: number) => readPending().filter(p => p.code === code && Date.now() - p.at < minutes * 60_000).map(p => p.reference);
export const rememberPayment = (reference: string, code: string) => store.set(PENDING, JSON.stringify([...readPending(), { reference, code, at: Date.now() }]));
export const forgetPayment = (reference: string) => store.set(PENDING, JSON.stringify(readPending().filter(p => p.reference !== reference)));
export const login = (password: string) => request<{ token: string }>('login', { body: { password } });
export const listEvents = () => request<{ events: CamEvent[] }>('events', { host: true });
export const createEvent = (e: Partial<CamEvent>) => request<{ event: CamEvent }>('create', { body: e, host: true });
export const updateEvent = (code: string, patch: Partial<CamEvent> & { new_invite?: boolean }) => request<{ event: CamEvent }>('update', { body: { ...patch, code }, host: true });
export const deleteEvent = (code: string) => request('delete-event', { body: { code }, host: true });
export const sendPhoto = (p: { id: string; code: string; name: string; full: ArrayBuffer; thumb: ArrayBuffer; hd?: ArrayBuffer }) => {
  const form = new FormData();
  form.set('id', p.id); form.set('code', p.code); form.set('name', p.name);
  form.set('full', new Blob([p.full], { type: 'image/jpeg' }), 'full.jpg');
  form.set('thumb', new Blob([p.thumb], { type: 'image/jpeg' }), 'thumb.jpg');
  if (p.hd) form.set('hd', new Blob([p.hd], { type: 'image/jpeg' }), 'hd.jpg');
  return request('upload', { form });
};

export const cleanCode = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16);
export const prettyCode = (c: string) => (/^(?=.*\d).{8}$/.test(c) ? `${c.slice(0, 4)}-${c.slice(4)}` : c).toUpperCase();
export const eventUrl = (code: string) => {
  const local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
  return `${local ? location.origin : 'https://www.crossconnectafrica.co.ke'}/camera/${code}`;
};
// Shares an album link: the phone's share sheet (WhatsApp and so on), or copied on a computer
export const shareInvite = async (e: CamEvent): Promise<'shared' | 'copied' | 'cancelled'> => {
  const url = eventUrl(e.view_code);
  const text = `See the photos from ${e.name}`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: e.name, text, url }); return 'shared'; }
    catch (err: any) { if (err?.name === 'AbortError') return 'cancelled'; }
  }
  await navigator.clipboard.writeText(url);
  return 'copied';
};
export const longDate = (d: string) =>
  new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const dateAndTime = (d: string) =>
  new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
