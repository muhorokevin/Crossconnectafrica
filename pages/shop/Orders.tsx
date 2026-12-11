import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { dateAndTime, hostToken, login, setHostToken } from '../../lib/camera/api';
import { ShopError, ShopOrder, listOrders, markOrder, orderNumber } from './api';

const DELIVERY = { pickup: 'Pick up', nairobi: 'Nairobi', kenya: 'Elsewhere in Kenya' };
const waNumber = (p: string) => p.replace(/^\+/, '').replace(/^0/, '254');

const Orders: React.FC = () => {
  const [signedIn, setSignedIn] = useState(!!hostToken());
  const [password, setPassword] = useState('');
  const [orders, setOrders] = useState<ShopOrder[] | null>(null);
  const [tab, setTab] = useState<ShopOrder['status']>('paid');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(async (work: () => Promise<unknown>) => {
    setBusy(true); setError('');
    try { await work(); }
    catch (e) {
      if ((e as ShopError).status === 401 && hostToken()) { setHostToken(''); setSignedIn(false); }
      setError((e as Error).message);
    }
    setBusy(false);
  }, []);
  const load = useCallback(() => run(async () => setOrders(await listOrders())), [run]);
  useEffect(() => { if (signedIn) load(); }, [signedIn, load]);

  const signIn = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => { setHostToken((await login(password)).token); setPassword(''); setSignedIn(true); });
  };
  const mark = (o: ShopOrder, done: boolean) => run(async () => { await markOrder(o.reference, done); setOrders(await listOrders()); });

  const shown = orders?.filter(o => o.status === tab) ?? [];
  const tabs: [ShopOrder['status'], string][] = [['paid', 'To deliver'], ['done', 'Delivered'], ['pending', 'Not paid']];
  return (
    <div className="min-h-screen bg-brand-cream text-brand-green pt-32 pb-24 px-5 sm:px-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="font-display font-bold text-4xl sm:text-6xl">Shop orders</h1>
        {error && <p role="alert" className="mt-5 text-red-800 text-lg">{error}</p>}
        {!signedIn ? (
          <form onSubmit={signIn} className="mt-8 max-w-md">
            <label className="block font-semibold text-lg mb-2" htmlFor="orders-pass">Host password</label>
            <input id="orders-pass" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full h-14 px-5 rounded-xl border border-brand-green/25 bg-white text-lg" />
            <button disabled={busy} className="mt-4 h-14 px-8 rounded-full bg-brand-green text-white font-semibold text-lg disabled:opacity-60">Sign in</button>
            <p className="mt-4 text-brand-green/75">The same password as the event camera.</p>
          </form>
        ) : (
          <>
            <div className="mt-8 flex flex-wrap gap-2">
              {tabs.map(([id, label]) => (
                <button key={id} onClick={() => setTab(id)} aria-pressed={tab === id} className={`h-11 px-5 rounded-full font-semibold ${tab === id ? 'bg-brand-green text-white' : 'bg-white border border-brand-green/20'}`}>{label} ({orders?.filter(o => o.status === id).length ?? 0})</button>
              ))}
              <button onClick={load} disabled={busy} aria-label="Refresh" className="h-11 w-11 rounded-full bg-white border border-brand-green/20 grid place-items-center">{busy ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={18} />}</button>
            </div>
            {tab === 'pending' && <p className="mt-5">These people reached the payment page but have not paid. Do not deliver these.</p>}
            <ul className="mt-6 grid gap-4">
              {shown.map(o => (
                <li key={o.reference} className="bg-white rounded-2xl border border-brand-green/15 p-5 sm:p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <strong className="text-lg">{orderNumber(o.reference)}{o.is_test && <span className="ml-2 px-2 py-0.5 rounded bg-amber-200 text-amber-950 text-sm">TEST, do not deliver</span>}</strong>
                    <strong className="text-lg">KES {o.amount_kes.toLocaleString()}</strong>
                  </div>
                  <p className="text-brand-green/70">{dateAndTime(o.paid_at || o.created_at)}</p>
                  <ul className="mt-3">{o.items.map(i => <li key={i.id}>{i.qty} × {i.name}</li>)}</ul>
                  <p className="mt-3 break-words">{o.name}, <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a>{o.email && <>, {o.email}</>}</p>
                  <p className="break-words">{DELIVERY[o.delivery]}{o.address && `: ${o.address}`}</p>
                  {o.note && <p className="mt-1 break-words">Note: {o.note}</p>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a href={`https://wa.me/${waNumber(o.phone)}`} target="_blank" rel="noopener noreferrer" className="h-11 px-5 rounded-full border border-brand-green/30 font-semibold inline-flex items-center">WhatsApp</a>
                    {o.status === 'paid' && <button disabled={busy} onClick={() => mark(o, true)} className="h-11 px-5 rounded-full bg-brand-green text-white font-semibold">Mark as delivered</button>}
                    {o.status === 'done' && <button disabled={busy} onClick={() => mark(o, false)} className="h-11 px-5 rounded-full border border-brand-green/30 font-semibold">Move back</button>}
                  </div>
                </li>
              ))}
            </ul>
            {orders && shown.length === 0 && <p className="mt-8 text-lg">Nothing here yet.</p>}
            <button onClick={() => { setHostToken(''); setSignedIn(false); setOrders(null); }} className="mt-10 underline">Sign out</button>
          </>
        )}
      </div>
    </div>
  );
};

export default Orders;
