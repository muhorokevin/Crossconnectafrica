// Stand-in used only on this computer when Supabase keys are missing. Everything is lost on restart.
import type { CameraEvent, CameraPhoto, FilmOrder, ShopOrder, Store } from './types.js';

const events = new Map<string, CameraEvent>();
const photos = new Map<string, CameraPhoto>();
const orders = new Map<string, FilmOrder>();
const shopOrders = new Map<string, ShopOrder>();
const invoices = new Map<string, string>();
const hits = new Map<string, { n: number; until: number }>();
const bought = (code: string, guest: string) =>
  [...orders.values()].filter(o => o.event_code === code && o.guest_id === guest && o.status === 'paid').reduce((n, o) => n + o.photos, 0);
export const localFiles = new Map<string, Uint8Array>();

export const memoryStore: Store = {
  ping: async () => {},
  listEvents: async () => [...events.values()].reverse().map(e => ({
    ...e, photo_count: [...photos.values()].filter(p => p.event_code === e.code && p.status === 'ready').length
  })),
  getEvent: async code => events.get(code) ?? null,
  getEventByInvite: async v => [...events.values()].find(e => e.view_code === v) ?? null,
  createEvent: async e => { events.set(e.code, e); },
  updateEvent: async (code, patch) => { events.set(code, { ...events.get(code)!, ...patch }); },
  deleteEvent: async code => {
    events.delete(code);
    for (const p of [...photos.values()]) if (p.event_code === code) {
      photos.delete(p.id);
      for (const f of ['.jpg', '_t.jpg', '_hd.jpg']) localFiles.delete(`photos/${p.id}${f}`);
    }
  },
  reserve: async p => {
    const ev = events.get(p.code);
    if (!ev) return 'missing';
    const old = photos.get(p.id);
    if (old) return old.guest_id !== p.guest || old.event_code !== p.code ? 'conflict' : old.status === 'ready' ? 'done' : 'ok';
    if (!ev.is_open) return 'closed';
    const mine = [...photos.values()].filter(x => x.event_code === p.code);
    if (mine.length >= p.max) return 'full';
    if (ev.shots_per_guest > 0 && mine.filter(x => x.guest_id === p.guest).length >= ev.shots_per_guest + bought(p.code, p.guest)) return 'limit';
    photos.set(p.id, { id: p.id, event_code: p.code, guest_id: p.guest, guest_name: p.name, status: 'pending', created_at: new Date().toISOString() });
    return 'ok';
  },
  markReady: async id => { photos.get(id)!.status = 'ready'; },
  listPhotos: async (code, includePending) => [...photos.values()].filter(p => p.event_code === code && (includePending || p.status === 'ready')).reverse(),
  getPhoto: async id => photos.get(id) ?? null,
  deletePhotoRow: async id => { photos.delete(id); },
  createOrder: async o => {
    if (orders.has(o.reference)) throw new Error('Supabase POST /rest/v1/camera_orders 409: duplicate key');
    orders.set(o.reference, { ...o, created_at: new Date().toISOString() });
  },
  getOrder: async ref => orders.get(ref) ?? null,
  markPaid: async ref => { orders.get(ref)!.status = 'paid'; },
  boughtPhotos: async (code, guest) => bought(code, guest),
  sales: async code => {
    const paid = [...orders.values()].filter(o => o.event_code === code && o.status === 'paid');
    return {
      orders: paid.length, kes: paid.reduce((n, o) => n + o.amount_kes, 0),
      codes: paid.filter(o => o.reference.startsWith('mpesa-')).map(o => ({ code: o.reference.slice(6), kes: o.amount_kes, at: o.created_at || '' }))
    };
  },
  putFile: async (path, bytes) => { localFiles.set(path, bytes); },
  deleteFiles: async paths => { paths.forEach(p => localFiles.delete(p)); },
  signUrls: async paths => Object.fromEntries(paths.filter(p => localFiles.has(p)).map(p => [p, `/api/camera-local/${p}`])),
  hit: async (key, seconds) => {
    const old = hits.get(key);
    const h = old && old.until > Date.now() ? old : { n: 0, until: Date.now() + seconds * 1000 };
    h.n++;
    hits.set(key, h);
    return h.n;
  },
  createShopOrder: async o => { shopOrders.set(o.reference, { ...o }); },
  getShopOrder: async ref => shopOrders.get(ref) ?? null,
  findShopOrders: async start => [...shopOrders.values()].filter(o => o.reference.startsWith(start)),
  saveInvoice: async (ref, no, pdf) => {
    const o = shopOrders.get(ref);
    if (!o) return;
    o.etims_no = no;
    if (pdf) { invoices.set(ref, pdf); o.etims_pdf = true; }
  },
  getInvoice: async ref => invoices.get(ref) ?? null,
  setShopNote: async (ref, note) => { const o = shopOrders.get(ref); if (o) o.note = note; },
  listShopOrders: async () => [...shopOrders.values()].reverse(),
  moveShopOrder: async (ref, from, to) => {
    const o = shopOrders.get(ref);
    if (o?.status === from) { o.status = to; if (to === 'paid' && !o.paid_at) o.paid_at = new Date().toISOString(); }
  }
};
