// Supabase over plain HTTPS, so the site needs no extra packages. Server only: the key here can read everything.
import type { CameraEvent, CameraPhoto, FilmOrder, ReserveResult, ShopOrder, Store } from './types.js';

const BUCKET = 'event-photos';
const q = encodeURIComponent;

export const supabaseStore = (baseUrl: string, key: string): Store => {
  const base = baseUrl.trim().replace(/\/+$/, '');

  const call = async (path: string, init: RequestInit = {}) => {
    const res = await fetch(base + path, {
      ...init,
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(init.headers || {}) }
    });
    if (!res.ok) throw new Error(`Supabase ${init.method || 'GET'} ${path.split('?')[0]} ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  };
  const rest = (path: string, init?: RequestInit) => call(`/rest/v1/${path}`, init);

  const listPhotos = async (code: string, includePending = false): Promise<CameraPhoto[]> => {
    const out: CameraPhoto[] = [];
    const page = 1000; // Supabase returns at most this many rows at a time
    for (let offset = 0; ; offset += page) {
      const rows: CameraPhoto[] = await rest(
        `camera_photos?event_code=eq.${q(code)}${includePending ? '' : '&status=eq.ready'}&order=created_at.desc,id&limit=${page}&offset=${offset}`
      );
      out.push(...rows);
      if (rows.length < page) return out;
    }
  };

  const deleteFiles = async (paths: string[]) => {
    for (let i = 0; i < paths.length; i += 500) {
      await call(`/storage/v1/object/${BUCKET}`, { method: 'DELETE', body: JSON.stringify({ prefixes: paths.slice(i, i + 500) }) });
    }
  };

  return {
    ping: async () => { await rest('camera_events?select=code&limit=1'); },
    listEvents: async () => {
      const rows = await rest('camera_events?select=*,camera_photos(count)&camera_photos.status=eq.ready&order=event_date.desc,created_at.desc');
      return rows.map(({ camera_photos, ...e }: any) => ({ ...e, photo_count: camera_photos?.[0]?.count ?? 0 }));
    },
    getEvent: async code => (await rest(`camera_events?code=eq.${q(code)}&limit=1`))[0] ?? null,
    getEventByInvite: async v => (await rest(`camera_events?view_code=eq.${q(v)}&limit=1`))[0] ?? null,
    createEvent: async (e: CameraEvent) => { await rest('camera_events', { method: 'POST', body: JSON.stringify(e) }); },
    updateEvent: async (code, patch) => { await rest(`camera_events?code=eq.${q(code)}`, { method: 'PATCH', body: JSON.stringify(patch) }); },
    deleteEvent: async code => {
      // Files first: once the rows are gone nothing would know where the photos are
      const photos = await listPhotos(code, true);
      await deleteFiles(photos.flatMap(p => ['', '_t', '_hd'].map(x => `photos/${p.id}${x}.jpg`)));
      await rest(`camera_events?code=eq.${q(code)}`, { method: 'DELETE' });
    },
    reserve: async p => (await rest('rpc/camera_reserve', {
      method: 'POST',
      body: JSON.stringify({ p_id: p.id, p_code: p.code, p_guest: p.guest, p_name: p.name, p_max: p.max })
    })) as ReserveResult,
    markReady: async id => { await rest(`camera_photos?id=eq.${q(id)}`, { method: 'PATCH', body: JSON.stringify({ status: 'ready' }) }); },
    listPhotos,
    getPhoto: async id => (await rest(`camera_photos?id=eq.${q(id)}&limit=1`))[0] ?? null,
    deletePhotoRow: async id => { await rest(`camera_photos?id=eq.${q(id)}`, { method: 'DELETE' }); },
    createOrder: async (o: FilmOrder) => { await rest('camera_orders', { method: 'POST', body: JSON.stringify(o) }); },
    getOrder: async ref => (await rest(`camera_orders?reference=eq.${q(ref)}&limit=1`))[0] ?? null,
    markPaid: async ref => {
      await rest(`camera_orders?reference=eq.${q(ref)}&status=eq.pending`, { method: 'PATCH', body: JSON.stringify({ status: 'paid', paid_at: new Date().toISOString() }) });
    },
    boughtPhotos: async (code, guest) => {
      const rows = await rest(`camera_orders?event_code=eq.${q(code)}&guest_id=eq.${q(guest)}&status=eq.paid&select=photos`);
      return rows.reduce((n: number, r: any) => n + r.photos, 0);
    },
    sales: async code => {
      const rows = await rest(`camera_orders?event_code=eq.${q(code)}&status=eq.paid&select=reference,amount_kes,created_at&order=created_at.desc`);
      return {
        orders: rows.length, kes: rows.reduce((n: number, r: any) => n + r.amount_kes, 0),
        codes: rows.filter((r: any) => r.reference.startsWith('mpesa-')).map((r: any) => ({ code: r.reference.slice(6), kes: r.amount_kes, at: r.created_at }))
      };
    },
    putFile: async (path, bytes) => {
      await call(`/storage/v1/object/${BUCKET}/${path}`, {
        method: 'POST', body: bytes as any, headers: { 'Content-Type': 'image/jpeg', 'x-upsert': 'true', 'cache-control': 'max-age=31536000' }
      });
    },
    deleteFiles,
    signUrls: async paths => {
      const out: Record<string, string> = {};
      for (let i = 0; i < paths.length; i += 500) {
        const rows = await call(`/storage/v1/object/sign/${BUCKET}`, {
          method: 'POST', body: JSON.stringify({ expiresIn: 60 * 60 * 12, paths: paths.slice(i, i + 500) })
        });
        for (const r of rows) if (r.signedURL) out[r.path] = `${base}/storage/v1${r.signedURL}`;
      }
      return out;
    },
    hit: async (key, seconds) => await rest('rpc/rate_hit', { method: 'POST', body: JSON.stringify({ p_key: key, p_seconds: seconds }) }) as number,
    createShopOrder: async (o: ShopOrder) => { await rest('shop_orders', { method: 'POST', body: JSON.stringify(o) }); },
    getShopOrder: async ref => (await rest(`shop_orders?reference=eq.${q(ref)}&limit=1`))[0] ?? null,
    findShopOrders: async start => rest(`shop_orders?reference=like.${q(start)}*&limit=20`),
    saveInvoice: async (ref, no, pdf) => {
      if (pdf) await rest('shop_invoices?on_conflict=reference', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ reference: ref, pdf }) });
      await rest(`shop_orders?reference=eq.${q(ref)}`, { method: 'PATCH', body: JSON.stringify({ etims_no: no, ...(pdf ? { etims_pdf: true } : {}) }) });
    },
    getInvoice: async ref => (await rest(`shop_invoices?reference=eq.${q(ref)}&select=pdf&limit=1`))[0]?.pdf ?? null,
    setShopNote: async (ref, note) => { await rest(`shop_orders?reference=eq.${q(ref)}`, { method: 'PATCH', body: JSON.stringify({ note }) }); },
    listShopOrders: async () => rest('shop_orders?order=created_at.desc&limit=300'),
    moveShopOrder: async (ref, from, to) => {
      const patch = { status: to, ...(to === 'paid' && from !== 'done' ? { paid_at: new Date().toISOString() } : {}) };
      await rest(`shop_orders?reference=eq.${q(ref)}&status=eq.${from}`, { method: 'PATCH', body: JSON.stringify(patch) });
    }
  };
};
