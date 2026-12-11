import React, { useState } from 'react';
import { ArrowLeft, Loader2, Lock } from 'lucide-react';
import { Delivery, OrderForm, checkout } from './api';

const field = 'w-full h-12 px-4 rounded-xl border border-brand-green/25 bg-white text-base text-brand-green placeholder:text-brand-green/45';
const CHOICES: { id: Delivery; label: string; hint: string }[] = [
  { id: 'pickup', label: 'I will pick it up', hint: 'Valley View Office Park, Nairobi. Free.' },
  { id: 'nairobi', label: 'Deliver in Nairobi', hint: 'Delivery is paid separately.' },
  { id: 'kenya', label: 'Send elsewhere in Kenya', hint: 'By courier. Delivery is paid separately.' }
];

// The form between the bag and Paystack's payment page
const Checkout: React.FC<{ items: { id: string; qty: number }[]; total: number; test: boolean; onBack: () => void }> = ({ items, total, test, onBack }) => {
  const [f, setF] = useState<OrderForm>({ name: '', phone: '', email: '', delivery: 'nairobi', address: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof OrderForm) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const { url } = await checkout({ ...f, items, total, test });
      window.location.assign(url);
    } catch (err: any) { setError(err.message); setBusy(false); }
  };

  return (
    <form onSubmit={pay} className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-brand-green">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 font-semibold hover:underline underline-offset-4"><ArrowLeft size={18} /> Back to your bag</button>
        {test && <p className="p-3 rounded-xl bg-amber-100 text-amber-950 font-semibold">Test mode: no real money, and nothing will be delivered.</p>}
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
        <label className="block"><span className="block font-semibold mb-1">Anything we should know? <span className="font-normal">(optional)</span></span>
          <input className={field} value={f.note} onChange={set('note')} maxLength={300} placeholder="For example, a size or colour" /></label>
      </div>
      <div className="p-6 border-t border-gray-100 bg-brand-cream/50">
        {error && <p role="alert" className="mb-3 text-red-800 font-medium">{error}</p>}
        <button disabled={busy} className="w-full h-14 rounded-xl bg-brand-green text-white font-semibold text-lg flex items-center justify-center gap-2 disabled:opacity-60">
          {busy ? <><Loader2 size={20} className="animate-spin" /> Opening payment…</> : <><Lock size={18} /> Pay KES {total.toLocaleString()}</>}
        </button>
        <p className="mt-3 text-sm text-brand-green/75 text-center">M-Pesa or card, on Paystack's secure page.{f.delivery !== 'pickup' && ' We will call you about the delivery cost.'}</p>
      </div>
    </form>
  );
};

export default Checkout;
