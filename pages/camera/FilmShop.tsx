import React, { useEffect, useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { FilmPack, Paybill as PaybillInfo, buyFilm, filmByMpesa, rememberPayment } from '../../lib/camera/api';
import Paybill from '../shop/Paybill';

// Lets a guest who has run out buy more photos
const FilmShop: React.FC<{ code: string; packs: FilmPack[]; pay: 'paystack' | 'mpesa'; paybill: PaybillInfo; onAdded: (photos: number) => void; dark?: boolean }> = ({ code, packs, pay, paybill, onAdded, dark }) => {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [chosen, setChosen] = useState<FilmPack | null>(null);
  const [mpesa, setMpesa] = useState('');
  // Pressing Back from the payment page can bring this page back exactly as it was left
  useEffect(() => {
    const onShow = () => setBusy('');
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);
  const buy = async (pack: FilmPack) => {
    setError('');
    if (pay === 'mpesa') { setChosen(pack); return; }
    setBusy(pack.id);
    try {
      const { url, reference } = await buyFilm(code, pack.id);
      rememberPayment(reference, code);
      window.location.assign(url);
    }
    catch (e: any) { setError(e.message); setBusy(''); }
  };
  const claim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chosen) return;
    setBusy('claim'); setError('');
    try { const { photos } = await filmByMpesa(code, chosen.id, mpesa); setChosen(null); setMpesa(''); onAdded(photos); }
    catch (err: any) { setError(err.message); }
    setBusy('');
  };
  const solid = dark ? 'bg-brand-amber text-brand-ink' : 'bg-brand-ink text-white';

  if (chosen) return (
    <form onSubmit={claim} className={`w-full text-left ${dark ? 'text-white' : ''}`}>
      <button type="button" onClick={() => { setChosen(null); setError(''); }} className="h-11 inline-flex items-center gap-2 font-semibold"><ArrowLeft size={18} /> {chosen.photos} more photos, KES {chosen.kes}</button>
      <Paybill paybill={paybill} kes={chosen.kes} />
      <label htmlFor="film-mpesa" className="block font-semibold mt-4 mb-2">Then paste the M-Pesa message or its code</label>
      <input id="film-mpesa" value={mpesa} onChange={e => setMpesa(e.target.value)} required maxLength={400} autoComplete="off" placeholder="TLB4XK2P9Q"
        className="w-full h-14 px-4 rounded-2xl bg-white text-brand-ink text-lg uppercase placeholder:normal-case outline-none focus-visible:ring-2 focus-visible:ring-brand-gold" />
      <button disabled={!!busy} className={`mt-3 w-full h-14 rounded-full font-semibold text-lg flex items-center justify-center gap-2 disabled:opacity-60 ${solid}`}>
        {busy ? <Loader2 size={20} className="animate-spin" /> : 'Add my film'}
      </button>
      {error && <p role="alert" className="mt-2 font-medium">{error}</p>}
    </form>
  );

  return (
    <div className="w-full">
      <div className="grid gap-2">
        {packs.map(p => (
          <button key={p.id} disabled={!!busy} onClick={() => buy(p)} className={`w-full min-h-[3.5rem] px-5 rounded-full font-semibold text-lg flex items-center justify-between disabled:opacity-60 ${solid}`}>
            <span>{p.photos} more photos</span>
            {busy === p.id ? <Loader2 size={20} className="animate-spin" /> : <span className={dark ? '' : 'text-brand-amber'}>KES {p.kes}</span>}
          </button>
        ))}
      </div>
      <p className="text-sm mt-3 opacity-80">{pay === 'mpesa' ? 'Pay by M-Pesa and keep shooting straight away.' : 'Pay with M-Pesa or card through Paystack.'} The film works on this phone and browser, at this event.</p>
      {error && <p role="alert" className="mt-2 font-medium">{error}</p>}
    </div>
  );
};

export default FilmShop;
