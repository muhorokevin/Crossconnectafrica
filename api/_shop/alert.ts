// Buzzes the owner's phone through ntfy, a free app. Only the order number and amount are sent, never who bought.
import { createHmac } from 'node:crypto';
import type { ShopOrder } from '../_camera/types.js';
import { SITE } from '../_camera/paystack.js';

export const orderNumber = (reference: string) => 'CCA-' + reference.slice(5, 13).toUpperCase();

// The channel name is the only thing keeping these private, so it cannot be guessed
export const alertChannel = () => {
  const key = process.env.SUPABASE_SECRET_KEY;
  return key ? 'cca-' + createHmac('sha256', key).update('order-alerts').digest('hex').slice(0, 20) : '';
};

export const alertOwner = async (o: ShopOrder, what?: string) => {
  const channel = alertChannel();
  if (!channel || o.is_test || process.env.VERCEL_ENV !== 'production') return;
  await fetch(`https://ntfy.sh/${channel}`, {
    method: 'POST',
    headers: { Title: `${what || (o.pay === 'online' ? 'Paid order' : 'New order')} ${orderNumber(o.reference)}`, Click: `${SITE}/orders` },
    body: `KES ${o.amount_kes.toLocaleString('en-KE')}. Tap to see it.`,
    signal: AbortSignal.timeout(4000)
  }).catch(e => console.error('[alert]', e?.message || e)); // an order must never fail because an alert did
};
