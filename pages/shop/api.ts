// Talks to /api/shop, and remembers the bag on this phone
import { hostToken, store } from '../../lib/camera/api';

export type Payments = 'live' | 'test' | 'off';
export type Delivery = 'pickup' | 'nairobi' | 'kenya';
export interface OrderForm { name: string; phone: string; email: string; delivery: Delivery; address: string; note: string }
export interface ShopOrder extends OrderForm {
  reference: string; items: { id: string; name: string; qty: number; kes: number }[]; amount_kes: number;
  is_test: boolean; status: 'pending' | 'paid' | 'done'; created_at: string; paid_at: string | null;
}
export interface Receipt { state: 'paid' | 'waiting' | 'failed'; total: number; test: boolean; items: { name: string; qty: number }[] }

export class ShopError extends Error { constructor(public status: number, message: string) { super(message); } }

const request = async <T,>(action: string, body?: unknown, host = false): Promise<T> => {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 30_000);
  let res: Response;
  try {
    res = await fetch(`/api/shop?action=${action}`, {
      method: body ? 'POST' : 'GET',
      signal: stop.signal,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(host ? { Authorization: `Bearer ${hostToken()}` } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ShopError(0, 'No internet connection. Check your signal and try again.');
  } finally { clearTimeout(timer); }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ShopError(res.status, data?.error || 'Something went wrong. Please try again.');
  return data as T;
};

export const getPayments = () => request<{ payments: Payments }>('status').then(r => r.payments);
export const checkout = (o: OrderForm & { items: { id: string; qty: number }[]; total: number; test: boolean }) => request<{ url: string; reference: string }>('checkout', o);
export const confirmOrder = (reference: string) => request<Receipt>('confirm', { reference });
export const listOrders = () => request<{ orders: ShopOrder[] }>('orders', undefined, true).then(r => r.orders);
export const markOrder = (reference: string, done: boolean) => request(done ? 'done' : 'undo', { reference }, true);

const BAG = 'cca-shop-bag';
export const readBag = (): { id: string; qty: number }[] => {
  try { const b = JSON.parse(store.get(BAG) || '[]'); return Array.isArray(b) ? b.filter(x => typeof x?.id === 'string' && Number.isInteger(x.qty) && x.qty > 0 && x.qty <= 50) : []; } catch { return []; }
};
export const saveBag = (bag: { id: string; qty: number }[]) => (bag.length ? store.set(BAG, JSON.stringify(bag)) : store.remove(BAG));

// What people quote on the phone, and what we search for in the orders list
export const orderNumber = (reference: string) => 'CCA-' + reference.slice(5, 13).toUpperCase();
