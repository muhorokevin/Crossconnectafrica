// Payments for extra film, through Paystack (M-Pesa and cards). The secret key never leaves the server.
import { createHmac, timingSafeEqual } from 'node:crypto';

// The film packs on sale. Change prices here. Guests cannot alter them: the phone only sends the pack's id.
export const PACKS = [
  { id: 'small', photos: 12, kes: 50 },
  { id: 'big', photos: 36, kes: 100 }
];

export const SITE = (process.env.CAMERA_SITE_URL || 'https://www.crossconnectafrica.co.ke').replace(/\/+$/, '');

// Paystack insists on an email. Guests are not asked for one, so receipts come to the business, tagged per guest.
const RECEIPTS = process.env.CAMERA_RECEIPT_EMAIL || 'crossconnectmissions@protonmail.com';

const key = () => {
  const k = process.env.PAYSTACK_SECRET_KEY || '';
  return process.env.VERCEL_ENV !== 'production' || /^sk_(live|test)_/.test(k) ? k : '';
};
// Test keys accept pretend cards, so on the live site they only work at this one event
const TEST_EVENT = 'ccatest2026';
const testing = () => process.env.VERCEL_ENV === 'production' && key().startsWith('sk_test_');
const pretend = () => !key() && process.env.CAMERA_LOCAL === '1' && !process.env.VERCEL; // trying it on this computer
// For the shop: 'test' means pretend money, so real customers must not be offered it
export const paymentMode = (): 'live' | 'test' | 'off' =>
  pretend() || key().startsWith('sk_test_') ? 'test' : key() ? 'live' : 'off';
export const paymentsReady = (code: string) => pretend() || (!!key() && (!testing() || code === TEST_EVENT));

const call = async (path: string, body?: unknown) => {
  const res = await fetch('https://api.paystack.co' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key()}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const data: any = await res.json().catch(() => null);
  if (!res.ok || !data?.status) throw new Error(`Paystack ${path.split('?')[0]} ${res.status}: ${data?.message || 'no reply'}`);
  return data.data;
};

// Starts a payment and returns the Paystack page to send the guest to
export const startPayment = async (o: { reference: string; kes: number; tag: string; back: string; email?: string; details: Record<string, unknown> }): Promise<string> => {
  const back = SITE + o.back;
  if (pretend()) return `${o.back}?reference=${o.reference}`;
  const [user, domain] = RECEIPTS.split('@');
  const data = await call('/transaction/initialize', {
    email: o.email || `${user}+${o.tag}@${domain}`,
    amount: o.kes * 100, // Paystack counts in cents
    currency: 'KES',
    reference: o.reference,
    callback_url: back,
    channels: ['mobile_money', 'card'],
    metadata: { cancel_action: back, ...o.details }
  });
  return data.authorization_url;
};

export type PaymentState = 'paid' | 'waiting' | 'failed';

// Asks Paystack itself whether the money arrived, in full and in shillings
export const checkPayment = async (reference: string, kes: number): Promise<PaymentState> => {
  if (pretend()) return 'paid';
  const t = await call('/transaction/verify/' + encodeURIComponent(reference));
  if (t.status === 'success') return t.reference === reference && t.currency === 'KES' && t.amount >= kes * 100 ? 'paid' : 'failed';
  return t.status === 'failed' || t.status === 'reversed' ? 'failed' : 'waiting';
};

// Is this message really from Paystack?
export const signedByPaystack = (raw: string, signature: string | null) => {
  if (!key() || !signature) return false;
  const want = Buffer.from(createHmac('sha512', key()).update(raw).digest('hex'));
  const got = Buffer.from(signature);
  return want.length === got.length && timingSafeEqual(want, got);
};
