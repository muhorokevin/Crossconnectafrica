import { checkPayment } from '../_camera/paystack.js';
import type { Store } from '../_camera/types.js';

// Marks an order paid once Paystack confirms the money. Safe to run any number of times.
export const settleShop = async (store: Store, reference: string) => {
  const order = /^shop-[0-9a-f-]{36}$/.test(reference) ? await store.getShopOrder(reference) : null;
  if (!order) return null;
  if (order.status !== 'pending') return { order, state: 'paid' as const };
  const state = await checkPayment(reference, order.amount_kes);
  if (state === 'paid') await store.moveShopOrder(reference, 'pending', 'paid');
  return { order, state };
};
