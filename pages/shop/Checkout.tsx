import React, { useState } from 'react';
import { ArrowLeft, Loader2, Lock } from 'lucide-react';
import { Delivery, OrderForm, checkout, kes, orderNumber, rememberOrder } from './api';

const field = 'w-full h-12 px-4 rounded-xl border border-brand-green/25 bg-white text-base text-brand-green placeholder:text-brand-green/45';
const button = 'w-full h-14 rounded-full font-bold text-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-60';
const CHOICES: { id: Delivery; label: string; hint: string }[] = [
  { id: 'pickup', label: 'I will pick it up', hint: 'Valley View Office Park, Nairobi. Free.' },
  { id: 'nairobi', label: 'Deliver in Nairobi', hint: 'Delivery is paid separately.' },
  { id: 'kenya', label: 'Send elsewhere in Kenya', hint: 'By courier. Delivery is paid separately.' }
];

// The form between the cart and paying
const Checkout: React.FC<{ items: { id: string; qty: number }[]; total: number; canPay: boolean; test: boolean; onBack: () => void; onOrdered: (number: string) => void }> = ({ items, total, canPay, test, onBack, onOrdered }) => {
  const [f, setF] = useState<OrderForm>({ name: '', phone: '', email: '', delivery: 'nairobi', address: '', note: '', company: '', kra_pin: '' });
  const [etims, setEtims] = useState(false);
  const [busy, setBusy] = useState<'' | 'online' | 'later'>('');
  const [error, setError] = useState('');
  const set = (k: keyof OrderForm) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const pay = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === 'online' ? 'online' : 'later';
    setBusy(pay); setError('');
    try {
      const { url, reference } = await checkout({ ...f, ...(etims ? {} : { company: '', kra_pin: '' }), items, total, pay, test });
      rememberOrder(orderNumber(reference), f.phone);
      if (url) window.location.assign(url);
      else onOrdered(orderNumber(reference));
    } catch (err: any) { setError(err.message); setBusy(''); }
  };

  return (
    <form onSubmit={send} className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-brand-green">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 font-semibold hover:underline underline-offset-4"><ArrowLeft size={18} /> Back to your cart</button>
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
        <label className="block"><span className="block font-semibold mb-1">Anything we should know? <span className="font-normal">(optional)</span></span>
          <input className={field} value={f.note} onChange={set('note')} maxLength={300} placeholder="For example, a size or colour" /></label>
      </div>
      <div className="px-6 py-4 border-t border-gray-100 bg-brand-cream/50 text-brand-green">
        {error && <p role="alert" className="mb-3 text-red-800 font-medium">{error}</p>}
        {canPay && (
          <button type="submit" value="online" disabled={!!busy} className={`${button} bg-brand-amber text-brand-ink hover:bg-brand-gold`}>
            {busy === 'online' ? <><Loader2 size={20} className="animate-spin" /> Opening payment…</> : <><Lock size={18} /> Pay {kes(total)} now</>}
          </button>
        )}
        {canPay && <p className="mt-2 text-sm text-center">{test ? <strong className="block p-2 rounded-lg bg-amber-100 text-amber-950">Online payment is still being tested, so no real money moves. To buy today, choose pay later.</strong> : "M-Pesa or card, on Paystack's secure page."}</p>}
        <button type="submit" value="later" disabled={!!busy} className={`${button} ${canPay ? 'mt-3 bg-white ring-1 ring-inset ring-brand-green/30' : 'bg-brand-amber text-brand-ink hover:bg-brand-gold'}`}>
          {busy === 'later' ? <><Loader2 size={20} className="animate-spin" /> One moment…</> : 'Order now, pay later'}
        </button>
        <p className="mt-2 text-sm text-brand-green/75 text-center">We confirm your order, then you pay by M-Pesa.{f.delivery !== 'pickup' && ' We will call you about the delivery cost.'}</p>
      </div>
    </form>
  );
};

export default Checkout;
