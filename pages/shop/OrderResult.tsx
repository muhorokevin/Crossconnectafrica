import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Loader2, MessageCircle, XCircle } from 'lucide-react';
import { Receipt, ShopError, confirmOrder, myOrders, orderNumber } from './api';

// Shown when a shopper comes back from Paystack's payment page
const OrderResult: React.FC<{ reference: string; onPaid: () => void; onClose: () => void }> = ({ reference, onPaid, onClose }) => {
  const [r, setR] = useState<Receipt | null>(null);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    (async () => {
      for (let i = 0; i < 20 && live; i++) {
        try {
          const got = await confirmOrder(reference);
          if (!live) return;
          setR(got); setError('');
          if (got.state === 'paid') { onPaid(); return; }
          if (got.state === 'failed') return;
        } catch (e) {
          if (!live) return;
          if ((e as ShopError).status === 404) { setError((e as Error).message); return; }
        }
        await new Promise(x => setTimeout(x, 3000));
      }
      if (live) setSlow(true);
    })();
    return () => { live = false; };
  }, [reference]); // eslint-disable-line

  const no = orderNumber(reference);
  const paid = r?.state === 'paid';
  const failed = !!error || r?.state === 'failed';
  const text = `Hello Cross Connect Africa. I paid for order ${no}${r ? `, KES ${r.total.toLocaleString()}` : ''}.`;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="order-title" className="fixed inset-0 z-[110] bg-brand-ink/80 flex items-center justify-center p-4">
      <div className="bg-white text-brand-green rounded-3xl shadow-lift w-full max-w-md max-h-[90vh] overflow-y-auto p-7 sm:p-9 text-center">
        {paid ? <CheckCircle2 size={52} className="mx-auto text-green-700" /> : failed ? <XCircle size={52} className="mx-auto text-red-700" /> : slow ? <Clock size={52} className="mx-auto text-brand-gold" /> : <Loader2 size={52} className="mx-auto animate-spin text-brand-gold" />}
        <h2 id="order-title" className="font-display font-bold text-3xl mt-4">{paid ? 'Payment received' : error ? 'Order not found' : failed ? 'Payment did not go through' : slow ? 'Not confirmed yet' : 'Checking your payment…'}</h2>
        {r?.test && <p className="mt-3 p-2 rounded-xl bg-amber-100 text-amber-950 font-semibold">Test order. Nothing will be delivered.</p>}
        <p className="mt-3 text-lg text-brand-green/80" aria-live="polite">
          {paid ? `Thank you. Your order number is ${no}. We will call you to arrange it.`
            : error ? error
            : failed ? 'No order was placed. Your cart is still here, so you can try again.'
            : slow ? `We have not seen the payment yet. If you paid, message us with order number ${no} and do not pay again.`
            : 'Please keep this page open.'}
        </p>
        {paid && r && (
          <ul className="mt-5 text-left border-t border-brand-green/15 pt-4 space-y-1">
            {r.items.map(i => <li key={i.name}>{i.qty} × {i.name}</li>)}
            <li className="font-bold pt-2">Total KES {r.total.toLocaleString()}</li>
          </ul>
        )}
        <div className="mt-7 grid gap-2">
          {paid && myOrders().some(m => m.number === no) && <button onClick={() => window.location.assign(`/order?no=${no}`)} className="h-12 rounded-full bg-brand-amber text-brand-ink font-semibold">See your receipt</button>}
          {(paid || slow) && <a href={`https://wa.me/254710974670?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="h-12 rounded-full border border-brand-green/30 font-semibold inline-flex items-center justify-center gap-2"><MessageCircle size={18} /> Message us on WhatsApp</a>}
          {(paid || failed || slow) && <button onClick={onClose} className="h-12 rounded-full bg-brand-green text-white font-semibold">{failed && !error ? 'Back to your cart' : 'Keep shopping'}</button>}
        </div>
      </div>
    </div>
  );
};

export default OrderResult;
