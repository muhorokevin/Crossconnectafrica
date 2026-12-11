import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { FilmPack, buyFilm, rememberPayment } from '../../lib/camera/api';

// Lets a guest who has run out buy more photos
const FilmShop: React.FC<{ code: string; packs: FilmPack[]; dark?: boolean }> = ({ code, packs, dark }) => {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  // Pressing Back from the payment page can bring this page back exactly as it was left
  useEffect(() => {
    const onShow = () => setBusy('');
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);
  const buy = async (pack: FilmPack) => {
    setBusy(pack.id); setError('');
    try {
      const { url, reference } = await buyFilm(code, pack.id);
      rememberPayment(reference, code);
      window.location.assign(url);
    }
    catch (e: any) { setError(e.message); setBusy(''); }
  };
  return (
    <div className="w-full">
      <div className="grid gap-2">
        {packs.map(p => (
          <button key={p.id} disabled={!!busy} onClick={() => buy(p)} className={`w-full min-h-[3.5rem] px-5 rounded-full font-semibold text-lg flex items-center justify-between disabled:opacity-60 ${dark ? 'bg-brand-amber text-brand-ink' : 'bg-brand-ink text-white'}`}>
            <span>{p.photos} more photos</span>
            {busy === p.id ? <Loader2 size={20} className="animate-spin" /> : <span className={dark ? '' : 'text-brand-amber'}>KES {p.kes}</span>}
          </button>
        ))}
      </div>
      <p className="text-sm mt-3 opacity-80">Pay with M-Pesa or card through Paystack. The film works on this phone and browser, at this event.</p>
      {error && <p role="alert" className="mt-2 font-medium">{error}</p>}
    </div>
  );
};

export default FilmShop;
