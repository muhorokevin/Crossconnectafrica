// All disposable-camera requests come through here: /api/camera?action=...
import { randomInt, randomUUID } from 'node:crypto';
import { HttpError, answer, cleanText, hostPassword, isHost, json, newToken, requireHost, sameText } from '../_shared/http.js';
import { limit } from '../_shared/limit.js';
import { getStore } from '../_shared/store.js';
import { settleShop } from '../_shop/settle.js';
import { PAYBILL, mpesaCode } from '../_shared/mpesa.js';
import { PACKS, checkPayment, paymentMode, paymentsReady, signedByPaystack, startPayment } from './paystack.js';
import type { CameraEvent, Store } from './types.js';

const MAX_PHOTOS_PER_EVENT = 1500;
const MAX_UPLOAD_BYTES = 4_000_000; // Vercel refuses anything over 4.5 MB
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const CODE = /^[a-z0-9]{5,16}$/; // 8 random letters, or one the host made up
const INVITE = /^[a-z0-9]{10}$/;
const CODE_LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'; // no look-alikes (0/o, 1/i/l)

const randomCode = (length: number) => Array.from({ length }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('');

// ---- Helpers ----
const locked = (e: CameraEvent) => e.reveal_mode === 'timed' && !!e.reveal_at && Date.now() < Date.parse(e.reveal_at);
const isJpeg = (b: Uint8Array) => b.length > 500 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
// Never put the event code in here: these addresses are seen by people who only have an invite
const filesOf = (id: string) => ({ full: `photos/${id}.jpg`, thumb: `photos/${id}_t.jpg`, hd: `photos/${id}_hd.jpg` });

const guestOf = (req: Request) => {
  const g = (req.headers.get('x-guest') || '').toLowerCase();
  return UUID.test(g) ? g : '';
};

// Guessing event codes gets slower and then stops
const wrongCode = async (req: Request, store: Store) => limit(req, store, 'code', 40, 600, 'Too many wrong codes. Please wait ten minutes and try again.');

const loadEvent = async (store: Store, code: string | null | undefined) => {
  const c = String(code || '').toLowerCase();
  const ev = CODE.test(c) ? await store.getEvent(c) : null;
  if (!ev) throw new HttpError(404, 'We could not find that event. Check the code and try again.');
  return ev;
};

// Reads and checks the settings a host may change
const eventFields = (b: any, current?: CameraEvent) => {
  const name = cleanText(b.name ?? current?.name, 80);
  const event_date = String(b.event_date ?? current?.event_date ?? '');
  const shots_per_guest = Number(b.shots_per_guest ?? current?.shots_per_guest);
  const reveal_mode = (b.reveal_mode ?? current?.reveal_mode) === 'timed' ? 'timed' as const : 'live' as const;
  const rawReveal = b.reveal_at !== undefined ? b.reveal_at : current?.reveal_at;
  if (!name) throw new HttpError(400, 'Give the event a name.');
  if (!/^\d{4}-\d\d-\d\d$/.test(event_date) || isNaN(Date.parse(event_date))) throw new HttpError(400, 'Choose the event date.');
  if (!Number.isInteger(shots_per_guest) || shots_per_guest < 0 || shots_per_guest > 100) throw new HttpError(400, 'Choose how many photos each guest gets.');
  let reveal_at: string | null = null;
  if (reveal_mode === 'timed') {
    const t = Date.parse(rawReveal || '');
    if (isNaN(t)) throw new HttpError(400, 'Choose when the photos should be revealed.');
    reveal_at = new Date(t).toISOString();
  }
  return { name, event_date, shots_per_guest, reveal_mode, reveal_at, is_open: Boolean(b.is_open ?? current?.is_open ?? true), sell_film: Boolean(b.sell_film ?? current?.sell_film ?? true) };
};

// ---- Extra film ----
const filmOnSale = (e: CameraEvent) => e.sell_film && e.is_open && e.shots_per_guest > 0;
// Paystack once it is live; until then, the NCBA Paybill
const filmPay = (e: CameraEvent) => (paymentMode() !== 'off' && paymentsReady(e.code) ? 'paystack' as const : 'mpesa' as const);
const MAX_MPESA_PHOTOS = 108; // a guest typing made-up codes gets no further than this

// The guest paid the Paybill and typed the M-Pesa code: the film is theirs straight away
const mpesaFilm = async (req: Request, store: Store, b: any) => {
  const guest = guestOf(req);
  const pack = PACKS.find(p => p.id === b.pack);
  await limit(req, store, 'mpesa', 30, 600, 'Too many tries. Please wait ten minutes, or ask the host.');
  const ev = await loadEvent(store, b.code);
  if (!guest || !pack) throw new HttpError(400, 'Choose how much film you would like.');
  if (!filmOnSale(ev)) throw new HttpError(403, 'Extra film is not on sale for this event.');
  const code = mpesaCode(b.mpesa);
  if (!code) throw new HttpError(400, 'Please type the M-Pesa code from your payment message. It looks like TLB4XK2P9Q.');
  if (await store.boughtPhotos(ev.code, guest) + pack.photos > MAX_MPESA_PHOTOS) throw new HttpError(403, 'You have bought a lot of film already. Please ask the host for more.');
  if ((await store.listPhotos(ev.code)).length + pack.photos > MAX_PHOTOS_PER_EVENT) throw new HttpError(403, 'This event’s album is almost full, so we have stopped selling film.');
  const reference = 'mpesa-' + code;
  if (await store.getOrder(reference)) throw new HttpError(409, 'That M-Pesa code has already been used.');
  await store.createOrder({ reference, event_code: ev.code, event_name: ev.name, guest_id: guest, photos: pack.photos, amount_kes: pack.kes, status: 'pending' })
    .catch(() => { throw new HttpError(409, 'That M-Pesa code has already been used.'); });
  await store.markPaid(reference);
  return json({ photos: pack.photos });
};

const buyFilm = async (req: Request, store: Store, b: any) => {
  const guest = guestOf(req);
  const pack = PACKS.find(p => p.id === b.pack);
  await limit(req, store, 'buy', 60, 600);
  const ev = await loadEvent(store, b.code);
  if (!guest || !pack) throw new HttpError(400, 'Choose how much film you would like.');
  if (!filmOnSale(ev) || filmPay(ev) !== 'paystack') throw new HttpError(403, 'Extra film is not on sale for this event.');
  if ((await store.listPhotos(ev.code)).length + pack.photos > MAX_PHOTOS_PER_EVENT) throw new HttpError(403, 'This event’s album is almost full, so we have stopped selling film.');
  const reference = 'cca-' + randomUUID();
  await store.createOrder({ reference, event_code: ev.code, event_name: ev.name, guest_id: guest, photos: pack.photos, amount_kes: pack.kes, status: 'pending' });
  const url = await startPayment({ reference, kes: pack.kes, tag: guest.slice(0, 8), back: `/camera/${ev.code}`, details: { event: ev.name, code: ev.code, photos: pack.photos } })
    .catch(e => { console.error('[camera]', e?.message || e); throw new HttpError(502, 'We could not reach the payment page. You have not been charged. Please try again.'); });
  return json({ url, reference });
};

// Gives the guest their film once Paystack confirms the money. Safe to run any number of times.
const settle = async (store: Store, reference: string) => {
  const order = /^cca-[0-9a-f-]{36}$/.test(reference) ? await store.getOrder(reference) : null;
  if (!order) return null;
  if (order.status === 'paid') return { order, state: 'paid' as const };
  const state = await checkPayment(reference, order.amount_kes);
  if (state === 'paid') await store.markPaid(reference);
  return { order, state };
};

// ---- Actions ----
const album = async (req: Request, store: Store, code: string | null) => {
  // An invite shows the album only, and never reveals the event code that unlocks the camera
  const typed = String(code || '').toLowerCase();
  const joined = CODE.test(typed) ? await store.getEvent(typed) : null;
  const invited = !joined && INVITE.test(typed) ? await store.getEventByInvite(typed) : null;
  const viewOnly = !!invited;
  const ev = joined ?? invited;
  if (!ev) {
    await wrongCode(req, store);
    throw new HttpError(404, 'We could not find that event. Check the code or ask for a new link.');
  }
  const host = req.headers.has('authorization') && isHost(req);
  const guest = viewOnly ? '' : guestOf(req);
  const [rows, extra, sales] = await Promise.all([
    store.listPhotos(ev.code),
    guest && ev.shots_per_guest ? store.boughtPhotos(ev.code, guest) : 0,
    host ? store.sales(ev.code) : undefined
  ]);
  const hidden = locked(ev) && !host;
  const urls = hidden ? {} : await store.signUrls(rows.flatMap(p => Object.values(filesOf(p.id))));
  return json({
    viewOnly,
    event: { code: viewOnly ? ev.view_code : ev.code, view_code: ev.view_code, name: ev.name, event_date: ev.event_date, shots_per_guest: ev.shots_per_guest, reveal_mode: ev.reveal_mode, reveal_at: ev.reveal_at, is_open: ev.is_open && !viewOnly, sell_film: ev.sell_film },
    extra,
    sales,
    packs: !viewOnly && filmOnSale(ev) ? PACKS : [],
    pay: filmPay(ev),
    paybill: PAYBILL,
    locked: locked(ev),
    now: new Date().toISOString(),
    total: rows.length,
    used: guest ? rows.filter(p => p.guest_id === guest).length : 0,
    photos: hidden ? [] : rows.map(p => {
      const f = filesOf(p.id);
      return { id: p.id, name: p.guest_name, at: p.created_at, mine: !!guest && p.guest_id === guest, url: urls[f.full], thumb: urls[f.thumb], hd: urls[f.hd] };
    }).filter(p => p.url && p.thumb)
  });
};

const upload = async (req: Request, store: Store) => {
  if (Number(req.headers.get('content-length') || 0) > MAX_UPLOAD_BYTES) throw new HttpError(413, 'That photo is too large.');
  const guest = guestOf(req);
  if (!guest) throw new HttpError(400, 'Missing guest.');
  await limit(req, store, 'upload', 600, 600); // a whole wedding may share one Wi-Fi address
  const form = await req.formData().catch(() => { throw new HttpError(400, 'That photo did not arrive properly.', 'retry'); });
  const id = String(form.get('id') || '').toLowerCase();
  const code = String(form.get('code') || '').toLowerCase();
  const read = async (k: string) => { const f = form.get(k); return f && typeof f !== 'string' ? new Uint8Array(await f.arrayBuffer()) : new Uint8Array(); };
  const full = await read('full');
  const thumb = await read('thumb');
  const hd = await read('hd'); // the clear version; photos still work without it
  if (!UUID.test(id) || !CODE.test(code) || !isJpeg(full) || !isJpeg(thumb) || (hd.length && !isJpeg(hd)) || full.length + thumb.length + hd.length > MAX_UPLOAD_BYTES) throw new HttpError(400, 'That photo could not be read.');

  const result = await store.reserve({ id, code, guest, name: cleanText(form.get('name'), 30), max: MAX_PHOTOS_PER_EVENT });
  if (result === 'done') return json({ ok: true });
  if (result !== 'ok') {
    const messages: Record<string, string> = {
      missing: 'This event has ended.', conflict: 'That photo was already sent.', closed: 'The host has closed this camera.',
      full: 'This event’s album is full.', limit: 'You have used all your photos.'
    };
    throw new HttpError(result === 'missing' ? 404 : 403, messages[result], result);
  }
  const f = filesOf(id);
  await Promise.all([store.putFile(f.full, full), store.putFile(f.thumb, thumb), hd.length ? store.putFile(f.hd, hd) : null]);
  await store.markReady(id);
  return json({ ok: true });
};

const removePhoto = async (req: Request, store: Store, b: any) => {
  const id = String(b.id || '').toLowerCase();
  const photo = UUID.test(id) ? await store.getPhoto(id) : null;
  if (!photo) return json({ ok: true });
  const host = req.headers.has('authorization') && isHost(req);
  if (!host && photo.guest_id !== guestOf(req)) throw new HttpError(403, 'You can only delete your own photos.');
  await store.deleteFiles(Object.values(filesOf(id)));
  await store.deletePhotoRow(id);
  return json({ ok: true });
};

const route = async (req: Request): Promise<Response> => {
  const params = new URL(req.url, 'http://localhost').searchParams;
  const action = params.get('action') || '';

  if (req.method === 'GET') {
    const store = await getStore();
    if (action === 'ping') { await store.ping(); return json({ ok: true }); } // daily cron; keeps the free database awake
    if (action === 'album') return album(req, store, params.get('code'));
    if (action === 'events') { requireHost(req); return json({ events: await store.listEvents() }); }
    throw new HttpError(404, 'Not found.');
  }
  if (req.method !== 'POST') throw new HttpError(405, 'Not allowed.');

  if (action === 'upload') return upload(req, await getStore());

  // Paystack tells us about a payment, even if the guest closed the page
  if (action === 'paystack-webhook') {
    const raw = await req.text();
    if (!signedByPaystack(raw, req.headers.get('x-paystack-signature'))) throw new HttpError(401, 'Not signed.');
    const msg: any = JSON.parse(raw);
    if (msg.event === 'charge.success') {
      const reference = String(msg.data?.reference || '');
      const store = await getStore();
      await (reference.startsWith('shop-') ? settleShop(store, reference) : settle(store, reference));
    }
    return json({ ok: true });
  }

  const b: any = await req.json().catch(() => ({}));
  if (action === 'login') {
    const store = await getStore();
    const tooMany = 'Too many tries. Please wait 15 minutes.';
    await limit(req, store, 'login', 6, 900, tooMany);
    await limit(req, store, 'login-all', 300, 3600, tooMany, true); // a swarm of different addresses
    if (!sameText(String(b.password || ''), hostPassword())) {
      await new Promise(r => setTimeout(r, 1000)); // slows down guessing
      throw new HttpError(401, 'That password is not right.');
    }
    return json({ token: newToken() });
  }

  const store = await getStore();
  if (action === 'buy') return buyFilm(req, store, b);
  if (action === 'film-mpesa') return mpesaFilm(req, store, b);
  if (action === 'confirm') {
    const done = await settle(store, String(b.reference || ''));
    if (!done) throw new HttpError(404, 'We could not find that payment.');
    return json({ state: done.state, photos: done.order.photos });
  }
  if (action === 'delete-photo') return removePhoto(req, store, b);

  requireHost(req);
  if (action === 'create') {
    const own = String(b.code || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (own) {
      if (!CODE.test(own)) throw new HttpError(400, 'The event code needs 5 to 16 letters or numbers.');
      if (await store.getEvent(own) || await store.getEventByInvite(own)) throw new HttpError(409, 'That code is already used by another event. Try a different one.');
    }
    const ev: CameraEvent = { code: own || randomCode(8), view_code: randomCode(10), ...eventFields(b), created_at: new Date().toISOString() };
    await store.createEvent(ev);
    return json({ event: ev });
  }
  if (action === 'update') {
    const ev = await loadEvent(store, b.code);
    const patch = { ...eventFields(b, ev), ...(b.new_invite === true ? { view_code: randomCode(10) } : {}) };
    await store.updateEvent(ev.code, patch);
    return json({ event: { ...ev, ...patch } });
  }
  if (action === 'delete-event') {
    const ev = await loadEvent(store, b.code);
    await store.deleteEvent(ev.code);
    return json({ ok: true });
  }
  throw new HttpError(404, 'Not found.');
};

export const handleCamera = (req: Request) => answer('camera', () => route(req));
