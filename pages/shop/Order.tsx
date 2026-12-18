import React, { useEffect, useState } from 'react';
import { Download, Loader2, MessageCircle, Printer } from 'lucide-react';
import { longDate } from '../../lib/camera/api';
import { saveBlob } from '../../lib/camera/download';
import { KRA_PIN } from '../../lib/company';
import { MyOrder, findOrder, getInvoice, kes, myOrders, rememberOrder, sendMpesa, whatsapp } from './api';
import Paybill from './Paybill';

const field = 'w-full h-14 px-4 rounded-2xl bg-white ring-1 ring-brand-green/20 text-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-gold';
const primary = 'h-12 px-6 rounded-full bg-brand-green text-white font-semibold inline-flex items-center justify-center gap-2 hover:bg-brand-ink disabled:opacity-60';
const quiet = 'h-12 px-6 rounded-full bg-white ring-1 ring-brand-green/25 font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60';
const GET = { pickup: 'Pick up at our office', nairobi: 'Delivery in Nairobi', kenya: 'Delivery by courier' };

// A customer's own order: what to do next, the receipt to print, and the eTIMS invoice
const Order: React.FC = () => {
  const [number, setNumber] = useState(() => (new URLSearchParams(window.location.search).get('no') || '').toUpperCase().slice(0, 12));
  const [phone, setPhone] = useState('');
  const [o, setO] = useState<MyOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mpesa, setMpesa] = useState('');
  const [sent, setSent] = useState(false);

  const open = async (no: string, ph: string) => {
    setBusy(true); setError('');
    try {
      const got = await findOrder(no, ph);
      rememberOrder(got.number, ph);
      setNumber(got.number); setPhone(ph); setO(got);
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  useEffect(() => {
    const mine = myOrders().find(m => m.number === number);
    if (mine) open(mine.number, mine.phone);
  }, []); // eslint-disable-line

  const tellUs = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await sendMpesa(number, phone, mpesa); setSent(true); setO(await findOrder(number, phone)); }
    catch (err) { setError((err as Error).message); }
    setBusy(false);
  };

  const invoice = async () => {
    setBusy(true); setError('');
    try {
      const pdf = await getInvoice(number, phone);
      if (!pdf) throw new Error('The invoice is not ready yet.');
      saveBlob(new Blob([Uint8Array.from(atob(pdf), c => c.charCodeAt(0))], { type: 'application/pdf' }), `${number}-eTIMS.pdf`);
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  if (!o) return (
    <div className="min-h-screen bg-brand-cream text-brand-green pt-32 pb-24 px-5">
      <form className="max-w-md mx-auto" onSubmit={e => { e.preventDefault(); open(number, phone); }}>
        <h1 className="font-display font-bold text-4xl sm:text-5xl">Find your order</h1>
        <p className="mt-3 mb-7 text-lg text-brand-green/75">See your order, print your receipt or get your eTIMS invoice.</p>
        <label className="block font-semibold mb-2" htmlFor="o-no">Order number</label>
        <input id="o-no" className={`${field} uppercase placeholder:normal-case`} value={number} onChange={e => setNumber(e.target.value)} required placeholder="CCA-1A2B3C4D" autoComplete="off" />
        <label className="block font-semibold mb-2 mt-5" htmlFor="o-ph">Phone number on the order</label>
        <input id="o-ph" className={field} value={phone} onChange={e => setPhone(e.target.value)} required type="tel" autoComplete="tel" placeholder="0712 345 678" />
        {error && <p role="alert" className="mt-4 text-red-800 font-medium">{error}</p>}
        <button disabled={busy} className={`${primary} mt-6 w-full !h-14 text-lg`}>{busy ? <Loader2 className="animate-spin" /> : 'Find my order'}</button>
        {myOrders().length > 0 && (
          <div className="mt-8">
            <p className="font-semibold">Ordered on this phone</p>
            <ul className="mt-1">{myOrders().map(m => <li key={m.number}><button type="button" onClick={() => open(m.number, m.phone)} className="h-11 underline underline-offset-4">{m.number}</button></li>)}</ul>
          </div>
        )}
      </form>
    </div>
  );

  const paid = o.status === 'paid' || o.status === 'done';
  const later = o.status === 'pending' && o.pay === 'later';
  const unseen = o.status === 'pending' && o.pay === 'online';
  const text = `Hello Cross Connect Africa. My order is ${o.number}:\n${o.items.map(i => `${i.qty} x ${i.name}`).join('\n')}\nTotal ${kes(o.amount_kes)}\n${GET[o.delivery]}\nName: ${o.name}`;
  return (
    <div className="min-h-screen bg-brand-cream text-brand-green pt-32 pb-24 px-5 print:bg-white print:p-0 print:min-h-0">
      <div className="max-w-2xl mx-auto print:max-w-none">
        <div className="print:hidden">
          <h1 className="font-display font-bold text-4xl sm:text-5xl">{o.status === 'done' ? 'Order complete' : paid ? 'Payment received' : later ? (o.mpesa ? 'Checking your payment' : 'Order received') : unseen ? 'Not paid yet' : 'Order cancelled'}</h1>
          {later && (
            <div className="mt-5 rounded-3xl bg-brand-amber text-brand-ink p-6 sm:p-7">
              {o.mpesa ? (
                <p className="text-lg">{sent ? 'Thank you. ' : ''}We have your M-Pesa code <strong>{o.mpesa}</strong>. We will check the payment and call you about your order.</p>
              ) : (
                <>
                  <h2 className="font-display font-bold text-2xl">Pay by M-Pesa</h2>
                  <Paybill paybill={o.paybill} kes={o.amount_kes} />
                  <form onSubmit={tellUs} className="mt-5">
                    <label htmlFor="o-mpesa" className="block font-semibold mb-2">Paid? Paste your M-Pesa message or code</label>
                    <input id="o-mpesa" value={mpesa} onChange={e => setMpesa(e.target.value)} required maxLength={400} autoComplete="off" placeholder="TLB4XK2P9Q" className="w-full h-14 px-4 rounded-2xl bg-white text-lg uppercase placeholder:normal-case outline-none focus-visible:ring-2 focus-visible:ring-brand-ink" />
                    <button disabled={busy} className="mt-3 w-full h-14 rounded-full bg-brand-ink text-white font-semibold text-lg disabled:opacity-60">{busy ? 'One moment…' : 'I have paid'}</button>
                  </form>
                </>
              )}
              <a href={whatsapp(text)} target="_blank" rel="noopener noreferrer" className="mt-4 h-12 font-semibold inline-flex items-center gap-2 underline underline-offset-4"><MessageCircle size={19} /> Send your order on WhatsApp</a>
            </div>
          )}
          {unseen && <p className="mt-4 text-lg">We have not seen a payment for this order. If you paid, message us and do not pay again.</p>}
          {o.kra_pin && !o.etims_pdf && !o.etims_no && o.status !== 'cancelled' && <p className="mt-4 text-lg">Your eTIMS invoice will appear here once we issue it.</p>}
          {error && <p role="alert" className="mt-4 text-red-800 font-medium">{error}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={() => window.print()} className={primary}><Printer size={18} /> Print or save</button>
            {o.etims_pdf && <button onClick={invoice} disabled={busy} className={primary}><Download size={18} /> eTIMS invoice</button>}
            {!later && <a href={whatsapp(`Hello Cross Connect Africa. About my order ${o.number}: `)} target="_blank" rel="noopener noreferrer" className={quiet}><MessageCircle size={18} /> WhatsApp us</a>}
          </div>
        </div>

        <section className="mt-8 bg-white rounded-3xl ring-1 ring-brand-green/10 p-6 sm:p-10 print:mt-0 print:rounded-none print:ring-0 print:p-0" aria-label="Receipt">
          <div className="flex flex-wrap justify-between gap-5">
            <div>
              <p className="font-display font-bold text-xl">Cross Connect Africa</p>
              <p className="text-brand-green/75">Valley View Office Park, B1 Office 1, Nairobi<br />0710 974 670<br />www.crossconnectafrica.co.ke<br />KRA PIN {KRA_PIN}</p>
            </div>
            <div className="sm:text-right">
              <p className="font-display font-bold text-xl">{paid ? 'Receipt' : o.status === 'cancelled' ? 'Cancelled order' : 'Order, not paid'}</p>
              <p className="text-brand-green/75">{o.number}<br />{longDate(paid && o.paid_at ? o.paid_at : o.created_at)}</p>
            </div>
          </div>
          {o.is_test && <p className="mt-5 p-3 rounded-xl bg-amber-100 text-amber-950 font-semibold">Test order. No real money was paid.</p>}
          <p className="mt-6">For <strong>{o.company || o.name}</strong>{o.kra_pin && <>, KRA PIN <strong>{o.kra_pin}</strong></>}<br />{GET[o.delivery]}</p>
          <table className="mt-6 w-full text-left">
            <thead><tr className="border-b border-brand-green/25"><th className="py-2 font-semibold">Item</th><th className="py-2 px-2 font-semibold text-right">Qty</th><th className="py-2 font-semibold text-right">Amount</th></tr></thead>
            <tbody>{o.items.map(i => (
              <tr key={i.id} className="border-b border-brand-green/10 align-top">
                <td className="py-3 pr-2">{i.name}<span className="block text-brand-green/70">{kes(i.kes)} each</span></td>
                <td className="py-3 px-2 text-right tabular-nums">{i.qty}</td>
                <td className="py-3 text-right tabular-nums whitespace-nowrap">{kes(i.kes * i.qty)}</td>
              </tr>
            ))}</tbody>
            <tfoot><tr className="text-xl font-bold"><td className="pt-4" colSpan={2}>{paid ? 'Total paid' : 'Total'}</td><td className="pt-4 text-right tabular-nums whitespace-nowrap">{kes(o.amount_kes)}</td></tr></tfoot>
          </table>
          <p className="mt-7 pt-5 border-t border-brand-green/15 text-brand-green/75">
            {o.etims_no ? <>eTIMS invoice number: <strong className="text-brand-green">{o.etims_no}</strong></> : 'This is not a KRA tax invoice.'}
          </p>
        </section>
        <a href="/safety-equipment" className="mt-8 inline-block font-semibold underline underline-offset-4 print:hidden">Back to the shop</a>
      </div>
    </div>
  );
};

export default Order;
