import React, { useState } from 'react';
import { ArrowLeft, Loader2, Lock } from 'lucide-react';
import { Delivery, OrderForm, checkout, kes, orderNumber, rememberOrder } from './api';

const field = 'w-full h-12 px-4 rounded-xl border border-brand-green/25 bg-white text-base text-brand-green placeholder:text-brand-green/45';
const CHOICES: { id: Delivery; label: string; hint: string }[] = [
  { id: 'pickup', label: 'I will pick it up', hint: 'Valley View Office Park, Nairobi. Free.' },
  { id: 'nairobi', label: 'Deliver in Nairobi', hint: 'Delivery is paid separately.' },
  { id: 'kenya', label: 'Send elsewhere in Kenya', hint: 'By courier. Delivery is paid separately.' }
];

// The form between the cart and paying
const Checkout: React.FC<{ items: { id: string; qty: number }[]; total: number; canPay: boolean; test: boolean; onBack: () => void; onOrdered: (number: string) => void }> = ({ items, total, canPay, test, onBack, onOrdered }) => {
  const [f, setF] = useState<OrderForm>({ name: '', phone: '', email: '', delivery: 'nairobi', address: '', note: '', company: '', kra_pin: '' });
  const [pay, setPay] = useState<'online' | 'later'>(canPay ? 'online' : 'later');
  const [etims, setEtims] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof OrderForm) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const { url, reference } = await checkout({ ...f, ...(etims ? {} : { company: '', kra_pin: '' }), items, total, pay, test });
      rememberOrder(orderNumber(reference), f.phone);
      if (url) window.location.assign(url);
      else onOrdered(orderNumber(reference));
    } catch (err: any) { setError(err.message); setBusy(false); }
  };

  return (
    <form onSubmit={send} className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-brand-green">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 font-semibold hover:underline underline-offset-4"><ArrowLeft size={18} /> Back to your cart</button>
        {test && pay === 'online' && <p className="p-3 rounded-xl bg-amber-100 text-amber-950 font-semibold">Test mode: no real money, and nothing will be delivered.</p>}
        <label className="block"><span className="block font-semibold mb-1">Your name</span>
          <input className={field} value={f.name} onChange={set('name')} required minLength={2} maxLength={80} autoComplete="name" /></label>
        <label className="block"><span className="block font-semibold mb-1">Phone number</span>
          <input className={field} value={f.phone} onChange={set('phone')} required type="tel" maxLength={20} autoComplete="tel" placeholder="0712 345 678" /></label>
        <label className="block"><span className="block font-semibold mb-1">Email for your receipt <span className="font-normal">(optional)</span></span>
          <input className={field} value={f.email} onChange={set('email')} type="email" maxLength={120} autoComplete="email" /></label>
        <fieldset>
          <legend className="font-semibold mb-2">How would you like to get it?</legend>
          <div className="grid gap-2">
            {CHOICES.map(c => (
              <label key={c.id} className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer ${f.delivery === c.id ? 'border-brand-green bg-brand-cream' : 'border-brand-green/20'}`}>
                <input type="radio" name="delivery" checked={f.delivery === c.id} onChange={() => setF({ ...f, delivery: c.id })} className="mt-1 w-4 h-4 accent-brand-green" />
                <span><span className="block font-semibold">{c.label}</span><span className="block text-sm text-brand-green/75">{c.hint}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        {f.delivery !== 'pickup' && (
          <label className="block"><span className="block font-semibold mb-1">{f.delivery === 'nairobi' ? 'Delivery address' : 'Town and pick-up point'}</span>
            <input className={field} value={f.address} onChange={set('address')} required minLength={4} maxLength={200} autoComplete="street-address" /></label>
        )}
        <div className="rounded-xl border border-brand-green/20 p-3">
          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" checked={etims} onChange={e => setEtims(e.target.checked)} className="mt-1 w-4 h-4 accent-brand-green" />
            <span><span className="block font-semibold">I need an eTIMS invoice with my KRA PIN</span><span className="block text-sm text-brand-green/75">You can download it from your order once we issue it.</span></span>
          </label>
          {etims && (
            <div className="mt-3 grid gap-3">
              <label className="block"><span className="block font-semibold mb-1">Name registered with KRA</span>
                <input className={field} value={f.company} onChange={set('company')} required minLength={2} maxLength={120} autoComplete="organization" /></label>
              <label className="block"><span className="block font-semibold mb-1">KRA PIN</span>
                <input className={`${field} uppercase`} value={f.kra_pin} onChange={set('kra_pin')} required maxLength={14} autoComplete="off" placeholder="P051234567X" /></label>
            </div>
          )}
        </div>
        {canPay && (
          <fieldset>
            <legend className="font-semibold mb-2">How would you like to pay?</legend>
            <div className="grid gap-2">
              {([['online', 'Pay now', "M-Pesa or card, on Paystack's secure page."], ['later', 'Pay later', 'We confirm your order first, then you pay by M-Pesa.']] as const).map(([id, label, hint]) => (
                <label key={id} className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer ${pay === id ? 'border-brand-green bg-brand-cream' : 'border-brand-green/20'}`}>
                  <input type="radio" name="pay" checked={pay === id} onChange={() => setPay(id)} className="mt-1 w-4 h-4 accent-brand-green" />
                  <span><span className="block font-semibold">{label}</span><span className="block text-sm text-brand-green/75">{hint}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <label className="block"><span className="block font-semibold mb-1">Anything we should know? <span className="font-normal">(optional)</span></span>
          <input className={field} value={f.note} onChange={set('note')} maxLength={300} placeholder="For example, a size or colour" /></label>
      </div>
      <div className="p-6 border-t border-gray-100 bg-brand-cream/50">
        {error && <p role="alert" className="mb-3 text-red-800 font-medium">{error}</p>}
        <button disabled={busy} className="w-full h-14 rounded-xl bg-brand-green text-white font-semibold text-lg flex items-center justify-center gap-2 disabled:opacity-60">
          {busy ? <><Loader2 size={20} className="animate-spin" /> One moment…</> : pay === 'online' ? <><Lock size={18} /> Pay {kes(total)}</> : <>Place order, {kes(total)}</>}
        </button>
        <p className="mt-3 text-sm text-brand-green/75 text-center">{pay === 'online' ? "M-Pesa or card, on Paystack's secure page." : 'Nothing to pay now. We confirm your order, then you pay by M-Pesa.'}{f.delivery !== 'pickup' && ' We will call you about the delivery cost.'}</p>
      </div>
    </form>
  );
};

export default Checkout;
