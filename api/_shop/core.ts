// All shop requests come through here: /api/shop?action=...
import { randomUUID } from 'node:crypto';
import { PRODUCTS } from '../../data/products.js';
import { paymentMode, startPayment } from '../_camera/paystack.js';
import type { ShopOrder } from '../_camera/types.js';
import { HttpError, answer, cleanText, json, requireHost } from '../_shared/http.js';
import { limit } from '../_shared/limit.js';
import { getStore } from '../_shared/store.js';
import { PAYBILL, mpesaCode } from '../_shared/mpesa.js';
import { alertChannel, alertOwner, orderNumber } from './alert.js';
import { settleShop } from './settle.js';

export const MAX_ONLINE_KES = 250_000; // the most M-Pesa takes in one payment
const MAX_EACH = 50;
const MAX_BODY = 20_000;
const REF = /^shop-[0-9a-f-]{36}$/;

const MAX_PDF = 2_800_000; // base64 letters, about 2 MB of PDF

const readBody = async (req: Request, max = MAX_BODY): Promise<any> => {
  const text = await req.text();
  if (text.length > max) throw new HttpError(413, 'That is too large to send.');
  try { const b = JSON.parse(text); if (b && typeof b === 'object') return b; } catch { /* below */ }
  throw new HttpError(400, 'That order did not arrive properly. Please try again.');
};

// Prices always come from our own list. Whatever prices the phone sends are ignored.
const priceUp = (raw: unknown): ShopOrder['items'] => {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > PRODUCTS.length) throw new HttpError(400, 'Your bag is empty.');
  const seen = new Set<string>();
  return raw.map((r: any) => {
    const p = PRODUCTS.find(x => x.id === r?.id);
    const qty = r?.qty;
    if (!p || seen.has(p.id)) throw new HttpError(409, 'Something in your bag is no longer sold. Please refresh the page.');
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_EACH) throw new HttpError(400, `You can order up to ${MAX_EACH} of each item online. For more, ask us on WhatsApp.`);
    seen.add(p.id);
    return { id: p.id, name: p.name, qty, kes: Number(p.price) };
  });
};

const checkout = async (req: Request) => {
  const store = await getStore();
  await limit(req, store, 'checkout', 20, 600);
  const b = await readBody(req);
  const mode = paymentMode();
  const pay = b.pay === 'later' ? 'later' as const : 'online' as const;
  if (pay === 'online' && (mode === 'off' || (mode === 'test' && b.test !== true))) throw new HttpError(503, 'Online payment is not open yet. Please choose to pay later.');

  const items = priceUp(b.items);
  const amount_kes = items.reduce((n, i) => n + i.kes * i.qty, 0);
  if (pay === 'online' && amount_kes > MAX_ONLINE_KES) throw new HttpError(400, 'This order is too big to pay online. Please choose to pay later.');
  if (b.total !== amount_kes) throw new HttpError(409, 'Our prices have changed. Please refresh the page and check your total.');

  const name = cleanText(b.name, 80);
  const phone = String(b.phone ?? '').replace(/[\s().-]/g, '');
  const email = cleanText(b.email, 120);
  const delivery = (['pickup', 'nairobi', 'kenya'] as const).find(d => d === b.delivery);
  const address = cleanText(b.address, 200);
  if (name.length < 2) throw new HttpError(400, 'Please enter your name.');
  if (!/^(\+?254|0)[17]\d{8}$/.test(phone) && !/^\+[1-9]\d{8,14}$/.test(phone)) throw new HttpError(400, 'Please check your phone number, for example 0712 345 678.');
  if (email && !/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i.test(email)) throw new HttpError(400, 'Please check your email address, or leave it empty.');
  if (!delivery) throw new HttpError(400, 'Please choose how you would like to get your order.');
  if (delivery !== 'pickup' && address.length < 4) throw new HttpError(400, 'Please tell us where to deliver.');

  const company = cleanText(b.company, 120);
  const kra_pin = cleanText(b.kra_pin, 20).toUpperCase().replace(/\s/g, '');
  if (kra_pin && !/^[AP]\d{9}[A-Z]$/.test(kra_pin)) throw new HttpError(400, 'Please check the KRA PIN. It looks like P051234567X.');
  if (kra_pin && company.length < 2) throw new HttpError(400, 'Please enter the name registered with KRA.');

  const reference = 'shop-' + randomUUID();
  const order: ShopOrder = {
    reference, items, amount_kes, name, phone, email, delivery, address: delivery === 'pickup' ? '' : address, note: cleanText(b.note, 300),
    pay, company: kra_pin ? company : '', kra_pin, etims_no: '', etims_pdf: false,
    is_test: pay === 'online' && mode === 'test', status: 'pending', created_at: new Date().toISOString(), paid_at: null
  };
  await store.createShopOrder(order);
  if (pay === 'later') {
    await alertOwner(order);
    return json({ url: '', reference });
  }
  // These show beside the payment in the Paystack dashboard
  const field = (display_name: string, value: string) => ({ display_name, variable_name: display_name.toLowerCase(), value: value.slice(0, 400) });
  const url = await startPayment({
    reference, kes: amount_kes, tag: reference.slice(5, 13), email: email || undefined, back: '/safety-equipment',
    details: { custom_fields: [field('Items', items.map(i => `${i.qty} x ${i.name}`).join('; ')), field('Name', name), field('Phone', phone), field('Delivery', delivery === 'pickup' ? 'Pick up' : address)] }
  }).catch(e => { console.error('[shop]', e?.message || e); throw new HttpError(502, 'We could not reach the payment page. You have not been charged. Please try again.'); });
  return json({ url, reference });
};

// Customers look an order up with its number and the phone number they gave, so a leaked link alone shows nothing
const ownOrder = async (req: Request, store: Awaited<ReturnType<typeof getStore>>, b: any) => {
  await limit(req, store, 'find-order', 40, 600);
  const no = String(b.number || '').toLowerCase().replace(/^cca-/, '').trim();
  const digits = String(b.phone || '').replace(/\D/g, '').slice(-9);
  const found = /^[0-9a-f]{8}$/.test(no) && digits.length === 9
    ? (await store.findShopOrders(`shop-${no}-`)).find(o => o.phone.replace(/\D/g, '').slice(-9) === digits) : undefined;
  if (!found) throw new HttpError(404, 'We could not find that order. Check the order number and phone number.');
  return found;
};

// What staff can do to an order: [from, to]
const MOVES: Record<string, [ShopOrder['status'], ShopOrder['status']]> = {
  paid: ['pending', 'paid'], unpaid: ['paid', 'pending'], done: ['paid', 'done'], undo: ['done', 'paid'],
  cancel: ['pending', 'cancelled'], restore: ['cancelled', 'pending']
};

const route = async (req: Request): Promise<Response> => {
  const action = new URL(req.url, 'http://localhost').searchParams.get('action') || '';
  if (req.method === 'GET') {
    if (action === 'status') return json({ payments: paymentMode() });
    if (action === 'orders') { requireHost(req); return json({ orders: await (await getStore()).listShopOrders(), alerts: alertChannel() }); }
    throw new HttpError(404, 'Not found.');
  }
  if (req.method !== 'POST') throw new HttpError(405, 'Not allowed.');
  if (action === 'checkout') return checkout(req);

  if (action === 'invoice') requireHost(req); // before reading a large body
  const b = await readBody(req, action === 'invoice' ? MAX_PDF + 2000 : MAX_BODY);
  if (action === 'order' || action === 'order-invoice' || action === 'order-mpesa') {
    const store = await getStore();
    let o = await ownOrder(req, store, b);
    if (action === 'order-mpesa') {
      const code = mpesaCode(b.mpesa);
      if (!code) throw new HttpError(400, 'Please type the M-Pesa code from your payment message. It looks like TLB4XK2P9Q.');
      if (o.status !== 'pending') throw new HttpError(409, 'This order is not waiting for payment.');
      if (!o.note.includes(code)) {
        await store.setShopNote(o.reference, cleanText(`M-Pesa code ${code}. ${o.note}`, 400));
        await alertOwner(o, `M-Pesa code ${code} for`);
      }
      return json({ ok: true });
    }
    if (action === 'order-invoice') return json({ pdf: o.etims_pdf ? await store.getInvoice(o.reference) : null });
    if (o.status === 'pending' && o.pay === 'online') o = (await settleShop(store, o.reference).catch(() => null))?.order ?? o;
    const { name, company, kra_pin, etims_no, etims_pdf, items, amount_kes, delivery, pay, status, is_test, created_at, paid_at } = o;
    return json({ mpesa: mpesaCode(o.note.match(/^M-Pesa code (\w+)/)?.[1]), paybill: PAYBILL, number: orderNumber(o.reference), name, company, kra_pin, etims_no, etims_pdf, items, amount_kes, delivery, pay, status, is_test, created_at, paid_at });
  }
  const reference = String(b.reference || '');
  if (!REF.test(reference)) throw new HttpError(404, 'We could not find that order.');
  const store = await getStore();
  if (action === 'confirm') {
    await limit(req, store, 'confirm', 120, 600);
    const done = await settleShop(store, reference);
    if (!done) throw new HttpError(404, 'We could not find that order.');
    // No names, phone numbers or addresses here: payment links get shared and stay in browser history
    return json({ state: done.state, total: done.order.amount_kes, test: done.order.is_test, items: done.order.items.map(i => ({ name: i.name, qty: i.qty })) });
  }
  requireHost(req);
  if (Object.hasOwn(MOVES, action)) {
    const order = await store.getShopOrder(reference);
    if (action === 'unpaid' && order?.pay !== 'later') throw new HttpError(400, 'This one was paid on Paystack.');
    await store.moveShopOrder(reference, ...MOVES[action]);
    return json({ ok: true });
  }
  if (action === 'invoice') {
    const pdf = String(b.pdf || '');
    if (pdf && (pdf.length > MAX_PDF || !/^JVBERi[A-Za-z0-9+/]+={0,2}$/.test(pdf))) throw new HttpError(400, 'Please choose a PDF smaller than 2 MB.');
    await store.saveInvoice(reference, cleanText(b.etims_no, 60), pdf);
    return json({ ok: true });
  }
  throw new HttpError(404, 'Not found.');
};

export const handleShop = (req: Request) => answer('shop', () => route(req));
