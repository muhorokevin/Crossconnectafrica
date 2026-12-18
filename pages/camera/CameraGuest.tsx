import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Images, Loader2, RefreshCw, UserPlus } from 'lucide-react';
import Logo from '../../components/Logo';
import { Album, ApiError, CamPhoto, cleanCode, confirmPayment, dateAndTime, deletePhoto, forgetPayment, getAlbum, longDate, newId, pendingPayments, shareInvite, store } from '../../lib/camera/api';
import { addShot, sendWaiting, shotsFor } from '../../lib/camera/queue';
import Viewfinder, { Print } from './Viewfinder';
import PhotoAlbum from './PhotoAlbum';
import FilmShop from './FilmShop';

type Screen = 'welcome' | 'camera' | 'album';

const Brand = () => (
  <span className="flex items-center gap-2.5">
    <span className="w-10 h-10 rounded-full bg-white/10 ring-1 ring-white/15 flex items-center justify-center"><Logo light className="w-7 h-7" /></span>
    <span className="leading-none text-left">
      <span className="block font-display font-bold text-white text-[13px]">CROSS CONNECT</span>
      <span className="block text-brand-amber text-[10px] font-semibold tracking-[0.32em] mt-1">AFRICA</span>
    </span>
  </span>
);

// Keeps the first address we were given for each photo, so refreshing does not download pictures again
const mergePhotos = (old: CamPhoto[], fresh: CamPhoto[]) => {
  const known = new Map(old.map(p => [p.id, p]));
  return fresh.map(p => { const k = known.get(p.id); return k ? { ...p, url: k.url, thumb: k.thumb, hd: k.hd ?? p.hd } : p; });
};

const CameraGuest: React.FC<{ code: string; goHome: () => void }> = ({ code: raw, goHome }) => {
  const code = cleanCode(raw);
  const [album, setAlbum] = useState<Album | null>(null);
  const [error, setError] = useState<{ text: string; missing: boolean } | null>(null);
  const [screen, setScreen] = useState<Screen>('welcome');
  const [name, setName] = useState(() => store.get('cca-cam-name'));
  const [waiting, setWaiting] = useState(0);
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    try {
      const a = await getAlbum(code);
      const unsent = (await shotsFor(code)).length;
      setWaiting(unsent); // together with the album, so the photo counter never flickers
      setAlbum(old => ({ ...a, photos: mergePhotos(old?.photos || [], a.photos) }));
      setError(null);
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 404) setAlbum(null);
      setError({ text: err.message, missing: err.status === 404 });
    }
  }, [code]);

  // Send anything waiting, then show the true numbers
  const sync = useCallback(async () => {
    const refused = await sendWaiting(code);
    if (refused) setNotice(refused);
    await refresh();
  }, [code, refresh]);

  useEffect(() => {
    sync();
    const onOnline = () => sync();
    const onVisible = () => document.visibilityState === 'visible' && sync();
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.removeEventListener('online', onOnline); document.removeEventListener('visibilitychange', onVisible); };
  }, [sync]);

  // Back from paying: ask the server whether the money arrived, then load the film
  const [reference] = useState(() => new URLSearchParams(window.location.search).get('reference'));
  const returning = useRef(!!reference);
  useEffect(() => {
    if (!reference) return;
    window.history.replaceState({}, '', window.location.pathname);
    let live = true;
    (async () => {
      setNotice('Checking your payment…');
      for (let i = 0; i < 12 && live; i++) {
        try {
          const { state, photos } = await confirmPayment(reference);
          if (!live) return;
          if (state === 'paid') {
            forgetPayment(reference);
            returning.current = false;
            await refresh();
            setNotice(`Payment received. ${photos} more photos added.`);
            setScreen('camera');
            return;
          }
          if (state === 'failed') { returning.current = false; setNotice('The payment did not go through, so no film was added.'); return; }
        } catch (e) {
          if ((e as ApiError).status === 404) { setNotice((e as Error).message); return; }
        }
        setNotice('Waiting for your payment to arrive…');
        await new Promise(r => setTimeout(r, 3000));
      }
      returning.current = false;
      if (live) setNotice('We have not seen the payment yet. If you paid, your film will appear here shortly.');
    })();
    return () => { live = false; };
  }, [refresh, reference]);

  // Paid, but closed the page before coming back: check any payment this phone started
  useEffect(() => {
    let busy = false, live = true;
    const check = async (recent = false) => {
      if (busy || returning.current || document.visibilityState !== 'visible') return;
      busy = true;
      for (const ref of pendingPayments(code, recent ? 30 : 24 * 60)) {
        try {
          const { state, photos } = await confirmPayment(ref);
          if (!live) return;
          if (state === 'paid') { forgetPayment(ref); await refresh(); setNotice(`Payment received. ${photos} more photos added.`); }
        } catch (e) { if ((e as ApiError).status === 404) forgetPayment(ref); }
      }
      busy = false;
    };
    const onShow = () => check();
    check();
    const t = setInterval(() => check(true), 20_000);
    document.addEventListener('visibilitychange', onShow);
    return () => { live = false; clearInterval(t); document.removeEventListener('visibilitychange', onShow); };
  }, [code, refresh]);

  // Retry uploads quickly; check for new photos a little less often
  useEffect(() => {
    const every = waiting ? 6000 : screen === 'album' ? 15000 : 45000;
    const t = setInterval(() => { if (document.visibilityState === 'visible') sync(); }, every);
    return () => clearInterval(t);
  }, [waiting > 0, screen, sync]);

  // Unlock the album the moment the film is developed
  useEffect(() => {
    if (!album?.locked || !album.event.reveal_at) return;
    const ms = Date.parse(album.event.reveal_at) - Date.parse(album.now);
    if (ms > 2 ** 31 - 1) return;
    const t = setTimeout(sync, ms + 800);
    return () => clearTimeout(t);
  }, [album?.locked, album?.event.reveal_at, album?.now, sync]);

  useEffect(() => { if (album) document.title = `${album.event.name} | Cross Connect Africa`; }, [album?.event.name]);
  useEffect(() => { window.scrollTo(0, 0); }, [screen]);
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), 6000); return () => clearTimeout(t); }, [notice]);

  if (!album) {
    return (
      <div className="min-h-[100svh] bg-brand-ink text-white flex flex-col p-6">
        <Brand />
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          {!error ? <Loader2 className="animate-spin text-brand-amber" size={32} aria-label="Loading" /> : (
            <>
              <h1 className="font-display font-bold text-3xl">{error.missing ? 'No event here' : 'We could not load the event'}</h1>
              <p className="text-white/75 text-lg mt-3 max-w-sm">{error.text}</p>
              <button onClick={error.missing ? goHome : sync} className="mt-7 h-14 px-8 rounded-full bg-brand-amber text-brand-ink font-semibold text-lg">
                {error.missing ? 'Enter a code' : 'Try again'}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  const ev = album.event;
  const limit = ev.shots_per_guest;
  const total = limit + album.extra;
  const left = limit ? Math.max(0, total - album.used - waiting) : null;
  const packs = left === 0 && ev.is_open ? album.packs : [];
  const canShoot = ev.is_open && left !== 0;

  const onShot = async (print: Print) => {
    await addShot({ id: newId(), code, name: name.trim(), ...print, at: Date.now() });
    setWaiting((await shotsFor(code)).length);
    sync();
  };

  // Paid by M-Pesa: the film is added, so back to shooting
  const added = async (photos: number) => {
    await refresh();
    setNotice(`${photos} more photos added. Keep shooting!`);
    if (!album.viewOnly) setScreen('camera');
  };

  const begin = (s: Screen) => {
    store.set('cca-cam-name', name.trim());
    setScreen(s);
  };

  const toast = notice && (
    <div role="status" className="fixed top-4 inset-x-4 z-[80] mx-auto max-w-sm rounded-2xl bg-white text-brand-ink shadow-lift px-5 py-4 text-center font-medium">{notice}</div>
  );

  const invite = async () => {
    try { if (await shareInvite(ev) === 'copied') setNotice('Invite link copied. Anyone you send it to can see the album.'); }
    catch { setNotice('The link could not be copied. Please try again.'); }
  };

  if (screen === 'camera' && !album.viewOnly) {
    return (
      <>
        {toast}
        <Viewfinder shop={packs.length > 0 && <FilmShop code={code} packs={packs} pay={album.pay} paybill={album.paybill} onAdded={added} dark />} eventName={ev.name} left={left} open={ev.is_open} waiting={waiting} onShot={onShot} onAlbum={() => setScreen('album')} />
      </>
    );
  }

  if (screen === 'album' || album.viewOnly) {
    return (
      <div className="min-h-[100svh] bg-brand-cream">
        {toast}
        <header className="bg-brand-ink text-white rounded-b-[28px] px-5 pt-5 pb-8">
          <div className="max-w-6xl mx-auto">
            <a href="/camera" className="inline-block" aria-label="Cross Connect Africa disposable camera"><Brand /></a>
            <h1 className="font-display font-bold text-3xl sm:text-5xl leading-[1.05] mt-8 break-words">{ev.name}</h1>
            <p className="text-white/75 mt-2">{longDate(ev.event_date)}</p>
            {album.viewOnly && <p className="text-white/75 mt-1">You’ve been invited to see the album.</p>}
            <button onClick={invite} className="mt-5 h-12 px-5 rounded-full bg-white/10 hover:bg-white/20 font-semibold flex items-center gap-2"><UserPlus size={18} className="text-brand-amber" /> Invite someone to look</button>
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-7 pb-36">
          {packs.length > 0 && (
            <section className="rounded-[28px] bg-brand-amber text-brand-ink p-5 sm:p-7 mb-7 max-w-md">
              <h2 className="font-display font-bold text-2xl mb-4">Out of film? Get more.</h2>
              <FilmShop code={code} packs={packs} pay={album.pay} paybill={album.paybill} onAdded={added} />
            </section>
          )}
          {waiting > 0 && (
            <p role="status" className="flex items-center gap-2.5 rounded-2xl bg-brand-sand px-4 py-3 mb-5 text-brand-green">
              <RefreshCw size={17} className="animate-spin shrink-0" /> {waiting} of your photos still sending. Keep this page open.
            </p>
          )}
          {album.locked ? <Developing album={album} /> : album.photos.length === 0 ? (
            <div className="text-center py-20">
              <Images size={40} className="mx-auto text-brand-gold" />
              <h2 className="font-display font-bold text-2xl text-brand-green mt-4">No photos yet</h2>
              <p className="text-brand-green/75 text-lg mt-2">{canShoot ? 'Take the first one.' : 'Photos will show up here.'}</p>
            </div>
          ) : (
            <PhotoAlbum photos={album.photos} eventName={ev.name} canDelete={p => p.mine} onDelete={async p => { await deletePhoto(p.id); await refresh(); }} />
          )}
        </main>
        {canShoot && (
          <div className="fixed bottom-0 inset-x-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] flex justify-center pointer-events-none">
            <button onClick={() => setScreen('camera')} className="pointer-events-auto h-16 px-8 rounded-full bg-brand-amber text-brand-ink font-semibold text-lg shadow-lift flex items-center gap-3">
              <Camera size={22} /> Take a photo{left !== null && <span className="tabular-nums">({left} left)</span>}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-[100svh] bg-brand-ink text-white flex flex-col">
      {toast}
      <div className="p-5"><Brand /></div>
      <main className="flex-1 flex flex-col justify-end sm:justify-center max-w-lg w-full mx-auto px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <p className="text-white/75 text-lg">You’re at</p>
        <h1 className="font-display font-bold text-5xl sm:text-6xl leading-[1] mt-2 break-words rise">{ev.name}</h1>
        <p className="text-white/75 text-lg leading-relaxed mt-5">
          {!ev.is_open ? 'The camera is closed, but you can still see the album.' : <>
            {limit ? left === 0 ? 'You have used all your film.' : `You have a disposable camera with ${left === total ? total : `${left} of ${total}`} photos${left === total ? '' : ' left'}.` : 'You have a disposable camera with unlimited film.'}
            {album.locked && ev.reveal_at ? ` The album opens ${dateAndTime(ev.reveal_at)}.` : ' Everything goes in one shared album.'}
          </>}
        </p>

        <div className="rounded-[28px] bg-brand-amber text-brand-ink p-5 mt-8">
          {packs.length > 0 && <FilmShop code={code} packs={packs} pay={album.pay} paybill={album.paybill} onAdded={added} />}
          {canShoot && (
            <>
              <label htmlFor="cam-name" className="block font-semibold mb-2">Your name <span className="font-normal">(optional)</span></label>
              <input id="cam-name" value={name} onChange={e => setName(e.target.value)} maxLength={30} autoComplete="given-name" placeholder="So people know who took it"
                className="w-full h-14 px-5 rounded-2xl bg-white text-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-ink placeholder:text-brand-green/60" />
              <button onClick={() => begin('camera')} className="mt-3 w-full h-16 rounded-full bg-brand-ink text-white font-semibold text-lg flex items-center justify-center gap-3 hover:bg-brand-green transition-colors">
                <Camera size={22} className="text-brand-amber" /> Open the camera
              </button>
            </>
          )}
          <button onClick={() => begin('album')} className={`w-full rounded-full font-semibold text-lg flex items-center justify-center gap-2.5 ${canShoot || packs.length > 0 ? 'h-12 mt-2 hover:underline' : 'h-16 bg-brand-ink text-white'}`}>
            <Images size={20} /> See the album
          </button>
        </div>
        <p className="text-white/70 text-sm leading-relaxed mt-4">Everyone with this event’s code or an invite link can see and save your photos. Ask before you photograph someone, especially children. You can delete your own photos from the album.</p>
      </main>
    </div>
  );
};

const Developing: React.FC<{ album: Album }> = ({ album }) => {
  const [now, setNow] = useState(Date.now());
  const skew = useRef(0);
  useEffect(() => { skew.current = Date.parse(album.now) - Date.now(); }, [album.now]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((Date.parse(album.event.reveal_at!) - now - skew.current) / 1000));
  const parts: [number, string][] = [[Math.floor(s / 86400), 'days'], [Math.floor(s / 3600) % 24, 'hrs'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'sec']];
  const shown = s >= 86400 ? parts.slice(0, 3) : parts.slice(1);
  return (
    <div className="rounded-[28px] bg-[#4a0f0b] text-[#ffd9cf] px-6 py-14 sm:py-20 text-center">
      <h2 className="font-display font-bold text-3xl sm:text-5xl leading-[1.05]">The film is developing</h2>
      <p className="text-lg mt-3">Ready {dateAndTime(album.event.reveal_at!)}</p>
      <div className="flex justify-center gap-6 sm:gap-10 mt-10" role="timer">
        {shown.map(([n, u]) => (
          <div key={u} className="w-16 sm:w-24">
            <p className="font-display font-bold text-5xl sm:text-7xl tabular-nums text-[#ff8f73]">{String(n).padStart(2, '0')}</p>
            <p className="mt-1">{u}</p>
          </div>
        ))}
      </div>
      <p className="text-lg mt-10">{album.total === 0 ? 'No photos taken yet.' : `${album.total} ${album.total === 1 ? 'photo' : 'photos'} taken so far.`}</p>
    </div>
  );
};

export default CameraGuest;
