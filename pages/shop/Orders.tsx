import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { dateAndTime, hostToken, login, setHostToken } from '../../lib/camera/api';
import { Move, ShopError, ShopOrder, kes, listOrders, moveOrder, orderNumber, rememberOrder, saveInvoice, whatsapp } from './api';

const DELIVERY = { pickup: 'Pick up', nairobi: 'Nairobi', kenya: 'Elsewhere in Kenya' };
const waNumber = (p: string) => p.replace(/^\+/, '').replace(/^0/, '254');
const primary = 'h-11 px-5 rounded-full bg-brand-green text-white font-semibold inline-flex items-center disabled:opacity-60';
const quiet = 'h-11 px-5 rounded-full border border-brand-green/30 font-semibold inline-flex items-center disabled:opacity-60';

type Tab = 'new' | 'paid' | 'done' | 'unpaid' | 'cancelled';
const tabOf = (o: ShopOrder): Tab => (o.status !== 'pending' ? o.status : o.pay === 'later' ? 'new' : 'unpaid');
const TABS: [Tab, string][] = [['new', 'New'], ['paid', 'Paid, to deliver'], ['done', 'Delivered'], ['unpaid', 'Left at payment'], ['cancelled', 'Cancelled']];

const Orders: React.FC = () => {
  const [signedIn, setSignedIn] = useState(!!hostToken());
  const [password, setPassword] = useState('');
  const [orders, setOrders] = useState<ShopOrder[] | null>(null);
  const [alerts, setAlerts] = useState('');
  const [tab, setTab] = useState<Tab>('new');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(async (work: () => Promise<unknown>) => {
    setBusy(true); setError('');
    try { await work(); }
    catch (e) {
      if ((e as ShopError).status === 401 && hostToken()) { setHostToken(''); setSignedIn(false); setOrders(null); }
      setError((e as Error).message);
    }
    setBusy(false);
  }, []);
  const fetchAll = async () => { const r = await listOrders(); setOrders(r.orders); setAlerts(r.alerts); return r.orders; };
  const load = useCallback(() => run(fetchAll), [run]); // eslint-disable-line
  useEffect(() => {
    if (!signedIn) return;
    // Start where there is something to do
    run(async () => { const all = await fetchAll(); if (!all.some(o => tabOf(o) === 'new') && all.some(o => o.status === 'paid')) setTab('paid'); });
    const timer = setInterval(() => { if (!document.hidden) fetchAll().catch(() => { /* next time */ }); }, 60_000);
    return () => clearInterval(timer);
  }, [signedIn]); // eslint-disable-line

  const signIn = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => { setHostToken((await login(password)).token); setPassword(''); setSignedIn(true); });
  };
  const move = (o: ShopOrder, m: Move) => run(async () => { await moveOrder(o.reference, m); await fetchAll(); });

  const shown = orders?.filter(o => tabOf(o) === tab) ?? [];
  const act = (o: ShopOrder, m: Move, label: string, main = false) => <button disabled={busy} onClick={() => move(o, m)} className={main ? primary : quiet}>{label}</button>;
  return (
    <div className="min-h-screen bg-brand-cream text-brand-green pt-32 pb-24 px-5 sm:px-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="font-display font-bold text-4xl sm:text-6xl">{signedIn ? 'Shop orders' : 'Staff only'}</h1>
        {error && <p role="alert" className="mt-5 text-red-800 text-lg">{error}</p>}
        {!signedIn ? (
          <form onSubmit={signIn} className="mt-8 max-w-md">
            <label className="block font-semibold text-lg mb-2" htmlFor="orders-pass">Password</label>
            <input id="orders-pass" type="password" autoComplete="new-password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full h-14 px-5 rounded-xl border border-brand-green/25 bg-white text-lg" />
            <button disabled={busy} className="mt-4 h-14 px-8 rounded-full bg-brand-green text-white font-semibold text-lg disabled:opacity-60">Sign in</button>
          </form>
        ) : !orders ? <Loader2 className="mt-8 animate-spin text-brand-gold" aria-label="Loading" /> : (
          <>
            <div className="mt-8 flex flex-wrap gap-2">
              {TABS.map(([id, label]) => (
                <button key={id} onClick={() => setTab(id)} aria-pressed={tab === id} className={`h-11 px-5 rounded-full font-semibold ${tab === id ? 'bg-brand-green text-white' : 'bg-white border border-brand-green/20'}`}>{label} ({orders.filter(o => tabOf(o) === id).length})</button>
              ))}
              <button onClick={load} disabled={busy} aria-label="Refresh" className="h-11 w-11 rounded-full bg-white border border-brand-green/20 grid place-items-center">{busy ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={18} />}</button>
            </div>
            {tab === 'new' && <p className="mt-5">Confirm these on WhatsApp. When the money arrives, press Mark as paid.</p>}
            {tab === 'unpaid' && <p className="mt-5">These people reached the payment page but have not paid. Do not deliver these.</p>}
            <ul className="mt-6 grid gap-4">
              {shown.map(o => {
                const no = orderNumber(o.reference);
                return (
                  <li key={o.reference} className="bg-white rounded-2xl border border-brand-green/15 p-5 sm:p-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <strong className="text-lg">{no}{o.is_test && <span className="ml-2 px-2 py-0.5 rounded bg-amber-200 text-amber-950 text-sm">TEST, do not deliver</span>}</strong>
                      <strong className="text-lg">{kes(o.amount_kes)}</strong>
                    </div>
                    <p className="text-brand-green/70">{dateAndTime(o.paid_at || o.created_at)}</p>
                    <ul className="mt-3">{o.items.map(i => <li key={i.id}>{i.qty} × {i.name}</li>)}</ul>
                    <p className="mt-3 break-words">{o.name}, <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a>{o.email && <>, {o.email}</>}</p>
                    <p className="break-words">{DELIVERY[o.delivery]}{o.address && `: ${o.address}`}</p>
                    {o.note && <p className="mt-1 break-words">Note: {o.note}</p>}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {o.status === 'pending' && act(o, 'paid', 'Mark as paid', true)}
                      {o.status === 'paid' && act(o, 'done', 'Mark as delivered', true)}
                      <a href={whatsapp(`Hello ${o.name}, this is Cross Connect Africa about your order ${no}, ${kes(o.amount_kes)}. Your receipt: https://www.crossconnectafrica.co.ke/order?no=${no}`, waNumber(o.phone))} target="_blank" rel="noopener noreferrer" className={quiet}>WhatsApp</a>
                      <button onClick={() => { rememberOrder(no, o.phone); window.open(`/order?no=${no}`, '_blank'); }} className={quiet}>Receipt</button>
                      {o.status === 'paid' && o.pay === 'later' && act(o, 'unpaid', 'Not paid')}
                      {o.status === 'done' && act(o, 'undo', 'Not delivered')}
                      {o.status === 'pending' && act(o, 'cancel', 'Cancel')}
                      {o.status === 'cancelled' && act(o, 'restore', 'Restore')}
                    </div>
                    {o.status !== 'cancelled' && <Etims o={o} busy={busy} onSave={(no_, pdf) => run(async () => { await saveInvoice(o.reference, no_, pdf); await fetchAll(); })} />}
                  </li>
                );
              })}
            </ul>
            {shown.length === 0 && <p className="mt-8 text-lg">Nothing here yet.</p>}
            {alerts && (
              <details className="mt-10 bg-white rounded-2xl border border-brand-green/15 p-5">
                <summary className="font-semibold cursor-pointer">Get a free alert on your phone for every order</summary>
                <ol className="mt-3 list-decimal pl-5 space-y-1">
                  <li>Install the free app called ntfy from the Play Store or App Store.</li>
                  <li>Open it, press + and type this channel: <strong className="break-all select-all">{alerts}</strong></li>
                  <li>Keep the channel name private.</li>
                </ol>
              </details>
            )}
            <button onClick={() => { setHostToken(''); setSignedIn(false); setOrders(null); }} className="mt-10 underline">Sign out</button>
          </>
        )}
      </div>
    </div>
  );
};

// The KRA invoice for one order. Once saved, the customer can download it from their order page.
const Etims: React.FC<{ o: ShopOrder; busy: boolean; onSave: (no: string, pdf: string) => void }> = ({ o, busy, onSave }) => {
  const [no, setNo] = useState(o.etims_no);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const done = !!o.etims_no || o.etims_pdf;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (file && (file.size > 2_000_000 || file.type !== 'application/pdf')) { setError('Please choose a PDF smaller than 2 MB.'); return; }
    const pdf = file ? await new Promise<string>((yes, fail) => {
      const r = new FileReader();
      r.onload = () => yes(String(r.result).split(',')[1] || '');
      r.onerror = () => fail(r.error);
      r.readAsDataURL(file);
    }) : '';
    onSave(no.trim(), pdf);
  };

  return (
    <details className="mt-4 border-t border-brand-green/10 pt-4">
      <summary className="font-semibold cursor-pointer">eTIMS invoice{done ? ' added' : o.kra_pin ? <span className="ml-2 px-2 py-0.5 rounded bg-amber-200 text-amber-950 text-sm">Customer wants one</span> : ''}</summary>
      {o.kra_pin && <p className="mt-3 break-words">Make it out to <strong className="select-all">{o.company}</strong>, KRA PIN <strong className="select-all">{o.kra_pin}</strong>.</p>}
      <form onSubmit={save} className="mt-3 grid gap-3 max-w-md">
        <label className="block"><span className="block font-semibold mb-1">Invoice number</span>
          <input value={no} onChange={e => setNo(e.target.value)} maxLength={60} className="w-full h-12 px-4 rounded-xl border border-brand-green/25" /></label>
        <label className="block"><span className="block font-semibold mb-1">Invoice PDF{o.etims_pdf && ' (replaces the one saved)'}</span>
          <input type="file" accept="application/pdf" onChange={e => setFile(e.target.files?.[0] ?? null)} className="w-full" /></label>
        {error && <p role="alert" className="text-red-800">{error}</p>}
        <button disabled={busy || (!no.trim() && !file)} className={`${primary} justify-self-start`}>Save invoice</button>
      </form>
    </details>
  );
};

export default Orders;
