import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, Download, ExternalLink, Loader2, Plus, Printer, QrCode } from 'lucide-react';
import { Album, ApiError, CamEvent, cleanCode, createEvent, dateAndTime, deleteEvent, deletePhoto, eventUrl, getAlbum, hostToken, listEvents, login, longDate, prettyCode, setHostToken, shareInvite, updateEvent } from '../../lib/camera/api';
import { CardLook, HEADLINE, LOOKS, drawPoster, drawQrOnly } from '../../lib/camera/poster';
import { saveBlob } from '../../lib/camera/download';
import PhotoAlbum from './PhotoAlbum';

const field = 'w-full h-14 px-4 rounded-2xl bg-white ring-1 ring-brand-green/20 text-brand-ink text-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-gold';
const primary = 'h-14 px-7 rounded-full bg-brand-green text-white font-semibold text-lg inline-flex items-center justify-center gap-2.5 hover:bg-brand-ink transition-colors disabled:opacity-60';
const quiet = 'h-12 px-5 rounded-full bg-white ring-1 ring-brand-green/15 text-brand-green font-semibold inline-flex items-center justify-center gap-2 hover:ring-brand-green/40 disabled:opacity-60';

const pad = (n: number) => String(n).padStart(2, '0');
const localDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localInput = (iso: string) => { const d = new Date(iso); return `${localDay(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const isLocked = (e: CamEvent) => e.reveal_mode === 'timed' && !!e.reveal_at && Date.now() < Date.parse(e.reveal_at);

const CameraHost: React.FC = () => {
  const [signedIn, setSignedIn] = useState(!!hostToken());
  const [events, setEvents] = useState<CamEvent[] | null>(null);
  const [view, setView] = useState<'list' | 'new' | CamEvent>('list');
  const [error, setError] = useState('');

  const signOut = useCallback(() => { setHostToken(''); setSignedIn(false); setEvents(null); setView('list'); }, []);
  // An expired sign-in sends the host back to the password box
  const fail = useCallback((e: unknown) => {
    if ((e as ApiError).status === 401) signOut();
    else setError((e as Error).message);
  }, [signOut]);

  const load = useCallback(async () => {
    setError('');
    try { setEvents((await listEvents()).events); } catch (e) { fail(e); }
  }, [fail]);
  useEffect(() => { if (signedIn && view === 'list') load(); }, [signedIn, view, load]);
  useEffect(() => { window.scrollTo(0, 0); }, [view === 'list' || view === 'new' ? view : view.code]);

  return (
    <div className="bg-brand-cream min-h-screen pt-28 md:pt-36 pb-16">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        {!signedIn ? <SignIn onDone={() => setSignedIn(true)} /> : !events ? (
          error
            ? <p role="alert" className="text-red-800 text-lg">{error} <button onClick={load} className="underline font-semibold">Try again</button></p>
            : <Loader2 className="animate-spin text-brand-gold" aria-label="Checking your sign-in" />
        ) : view === 'new' ? (
          <EventForm onCancel={() => setView('list')} onAuthFail={fail} onSaved={setView} />
        ) : view !== 'list' ? (
          <EventDetail key={view.code} event={view} onBack={() => setView('list')} onAuthFail={fail} />
        ) : (
          <>
            <header className="flex flex-wrap items-end justify-between gap-5 mb-10">
              <h1 className="font-display font-bold text-brand-green text-4xl sm:text-6xl leading-[1.02]">Your events</h1>
              <button onClick={() => setView('new')} className={primary}><Plus size={20} /> New event</button>
            </header>
            {error && <p role="alert" className="text-red-800 text-lg mb-5">{error} <button onClick={load} className="underline font-semibold">Try again</button></p>}
            {!events && !error && <Loader2 className="animate-spin text-brand-gold" aria-label="Loading" />}
            {events?.length === 0 && <p className="text-brand-green/75 text-lg">No events yet. Make one and you will get a QR card to print.</p>}
            {!!events?.length && (
              <ul className="divide-y divide-brand-green/15 border-y border-brand-green/15">
                {events.map(e => (
                  <li key={e.code}>
                    <button onClick={() => setView(e)} className="w-full text-left py-5 grid sm:grid-cols-[1fr_auto] gap-x-6 gap-y-1 items-center group">
                      <span className="min-w-0">
                        <span className="block font-display font-bold text-2xl text-brand-green group-hover:text-brand-clay transition-colors break-words">{e.name}</span>
                        <span className="block text-brand-green/75">{longDate(e.event_date)}</span>
                      </span>
                      <span className="text-brand-green/75 tabular-nums">{e.photo_count ?? 0} {e.photo_count === 1 ? 'photo' : 'photos'}, {e.is_open ? 'camera open' : 'camera closed'}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button onClick={signOut} className="mt-10 underline underline-offset-4 text-brand-green/75 hover:text-brand-green">Sign out</button>
          </>
        )}
      </div>
    </div>
  );
};

const SignIn: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { setHostToken((await login(password)).token); onDone(); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="max-w-md mx-auto py-8">
      <h1 className="font-display font-bold text-brand-green text-4xl sm:text-5xl leading-[1.05]">Host sign-in</h1>
      <p className="text-brand-green/75 text-lg mt-3 mb-8">For the Cross Connect Africa team. Guests only need the QR code.</p>
      <label htmlFor="host-pw" className="block font-semibold text-brand-green mb-2">Password</label>
      <input id="host-pw" type="password" autoComplete="new-password" required value={password} onChange={e => setPassword(e.target.value)} className={field} />
      {error && <p role="alert" className="text-red-800 mt-3">{error}</p>}
      <button disabled={busy} className={`${primary} w-full mt-5`}>{busy ? <Loader2 className="animate-spin" /> : 'Sign in'}</button>
    </form>
  );
};

interface FormProps { event?: CamEvent; onCancel: () => void; onSaved: (e: CamEvent) => void; onAuthFail: (e: unknown) => void }

const EventForm: React.FC<FormProps> = ({ event, onCancel, onSaved, onAuthFail }) => {
  const [name, setName] = useState(event?.name ?? '');
  const [code, setCode] = useState('');
  const [date, setDate] = useState(event?.event_date ?? localDay(new Date()));
  const [shots, setShots] = useState(event?.shots_per_guest ?? 24);
  const [mode, setMode] = useState<'live' | 'timed'>(event?.reveal_mode ?? 'live');
  const [when, setWhen] = useState(event?.reveal_at ? localInput(event.reveal_at) : '');
  const [sell, setSell] = useState(event?.sell_film ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const choose = (m: 'live' | 'timed') => {
    setMode(m);
    if (m === 'timed' && !when) { // suggest 10 am the morning after
      const d = new Date(`${date}T10:00`);
      d.setDate(d.getDate() + 1);
      if (!isNaN(d.getTime())) setWhen(localInput(d.toISOString()));
    }
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    const data = { name, event_date: date, shots_per_guest: shots, sell_film: sell, reveal_mode: mode, reveal_at: mode === 'timed' && when ? new Date(when).toISOString() : null };
    try { onSaved((event ? await updateEvent(event.code, data) : await createEvent({ ...data, code })).event); }
    catch (err) {
      if ((err as ApiError).status === 401) onAuthFail(err);
      else { setError((err as Error).message); setBusy(false); }
    }
  };
  const option = (on: boolean) => `rounded-2xl ring-1 transition-colors ${on ? 'bg-brand-green text-white ring-brand-green' : 'bg-white text-brand-green ring-brand-green/20 hover:ring-brand-green/50'}`;

  return (
    <form onSubmit={submit} className="max-w-xl">
      <h1 className="font-display font-bold text-brand-green text-4xl sm:text-5xl leading-[1.05] mb-8">{event ? 'Edit event' : 'New event'}</h1>
      <label htmlFor="ev-name" className="block font-semibold text-brand-green mb-2">Event name</label>
      <input id="ev-name" required maxLength={80} value={name} onChange={e => setName(e.target.value)} className={field} placeholder="Wanjiru & Brian’s wedding" />
      {!event && (
        <>
          <label htmlFor="ev-code" className="block font-semibold text-brand-green mt-6 mb-2">Event code <span className="font-normal">(optional)</span></label>
          <input id="ev-code" value={code.toUpperCase()} onChange={e => setCode(cleanCode(e.target.value))} maxLength={20} autoComplete="off" spellCheck={false} aria-describedby="ev-code-hint" className={`${field} font-semibold tracking-wider placeholder:font-normal placeholder:tracking-normal`} placeholder="WANJIRU2026" />
          <p id="ev-code-hint" className="text-brand-green/75 mt-2">5 to 16 letters or numbers. Leave it empty and we’ll make one. You can’t change it later, because it’s in the printed QR code. Anyone who guesses it can join, so avoid something like WEDDING.</p>
        </>
      )}
      <label htmlFor="ev-date" className="block font-semibold text-brand-green mt-6 mb-2">Date</label>
      <input id="ev-date" type="date" required value={date} onChange={e => setDate(e.target.value)} className={field} />

      <fieldset className="mt-6">
        <legend className="font-semibold text-brand-green mb-2">Photos for each guest</legend>
        <div className="grid grid-cols-4 gap-2">
          {[12, 24, 36, 0].map(n => (
            <button key={n} type="button" aria-pressed={shots === n} onClick={() => setShots(n)} className={`${option(shots === n)} h-14 font-semibold`}>{n || 'No limit'}</button>
          ))}
        </div>
        {shots > 0 && (
          <label className="flex items-center gap-3 mt-4 text-lg text-brand-green cursor-pointer">
            <input type="checkbox" checked={sell} onChange={e => setSell(e.target.checked)} className="w-6 h-6 accent-brand-green shrink-0" />
            Let guests buy more photos when they run out
          </label>
        )}
      </fieldset>

      <fieldset className="mt-6">
        <legend className="font-semibold text-brand-green mb-2">When can guests see the album?</legend>
        <div className="grid sm:grid-cols-2 gap-2">
          <button type="button" aria-pressed={mode === 'live'} onClick={() => choose('live')} className={`${option(mode === 'live')} p-4 text-left`}>
            <span className="block font-semibold text-lg">Straight away</span><span className="opacity-80">Photos appear as they are taken.</span>
          </button>
          <button type="button" aria-pressed={mode === 'timed'} onClick={() => choose('timed')} className={`${option(mode === 'timed')} p-4 text-left`}>
            <span className="block font-semibold text-lg">Develop it later</span><span className="opacity-80">Hidden until a time you choose.</span>
          </button>
        </div>
      </fieldset>
      {mode === 'timed' && (
        <>
          <label htmlFor="ev-when" className="block font-semibold text-brand-green mt-6 mb-2">Album opens</label>
          <input id="ev-when" type="datetime-local" required value={when} onChange={e => setWhen(e.target.value)} className={field} />
        </>
      )}
      {error && <p role="alert" className="text-red-800 mt-5">{error}</p>}
      <div className="flex flex-wrap gap-3 mt-8">
        <button disabled={busy} className={primary}>{busy ? <Loader2 className="animate-spin" /> : event ? 'Save changes' : 'Create event'}</button>
        <button type="button" onClick={onCancel} className={`${quiet} !h-14`}>Cancel</button>
      </div>
    </form>
  );
};

const EventDetail: React.FC<{ event: CamEvent; onBack: () => void; onAuthFail: (e: unknown) => void }> = ({ event, onBack, onAuthFail }) => {
  const [ev, setEv] = useState(event);
  const [album, setAlbum] = useState<Album | null>(null);
  const [poster, setPoster] = useState<{ url: string; canvas: HTMLCanvasElement } | null>(null);
  const [look, setLook] = useState<CardLook>('forest');
  const [headline, setHeadline] = useState(HEADLINE);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const url = eventUrl(ev.code);

  const act = async (fn: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await fn(); }
    catch (e) { if ((e as ApiError).status === 401) return onAuthFail(e); setError((e as Error).message); }
    setBusy(false);
  };
  const loadAlbum = async () => {
    const a = await getAlbum(ev.code, true);
    setAlbum(old => {
      const known = new Map(old?.photos.map(p => [p.id, p]));
      return { ...a, photos: a.photos.map(p => ({ ...p, url: known.get(p.id)?.url ?? p.url, thumb: known.get(p.id)?.thumb ?? p.thumb })) };
    });
  };
  useEffect(() => {
    act(loadAlbum);
    const t = setInterval(() => { if (document.visibilityState === 'visible') loadAlbum().catch(() => {}); }, 20000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => drawPoster(ev, look, headline).then(canvas => { if (live) setPoster({ canvas, url: canvas.toDataURL('image/png') }); }).catch(() => live && setError('The QR card could not be drawn.')), 200); // waits for a pause in typing
    return () => { live = false; clearTimeout(t); };
  }, [ev, look, headline]);

  const [invited, setInvited] = useState(false);
  const invite = () => act(async () => {
    if (await shareInvite(ev) === 'copied') { setInvited(true); setTimeout(() => setInvited(false), 2000); }
  });
  const patch = (p: Partial<CamEvent> & { new_invite?: boolean }) => act(async () => { setEv((await updateEvent(ev.code, p)).event); });
  const savePoster = () => poster?.canvas.toBlob(b => b && saveBlob(b, `QR card ${ev.name.replace(/[^\p{L}\p{N} _-]/gu, '')}.png`), 'image/png');
  const saveQr = () => act(async () => {
    const c = await drawQrOnly(ev);
    c.toBlob(b => b && saveBlob(b, `QR code ${ev.name.replace(/[^\p{L}\p{N} _-]/gu, '')}.png`), 'image/png');
  });
  const printPoster = () => {
    const w = poster && window.open('', '_blank');
    if (!w) { setError('Your browser blocked the print window. Download the card and print it instead.'); return; }
    w.document.write('<!doctype html><title>QR card</title><style>@page{size:A5;margin:0}body{margin:0}img{display:block;width:100vw;height:100vh;object-fit:contain}</style>');
    const im = w.document.createElement('img');
    im.onload = () => w.print();
    im.src = poster!.url;
    w.document.body.appendChild(im);
    w.document.close();
  };
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setError(`Copy this link: ${url}`); } };

  if (editing) return <EventForm event={ev} onCancel={() => setEditing(false)} onAuthFail={onAuthFail} onSaved={e => { setEv(e); setEditing(false); }} />;

  return (
    <>
      <button onClick={onBack} className="inline-flex items-center gap-2 text-brand-green font-semibold mb-6 hover:underline underline-offset-4"><ArrowLeft size={18} /> All events</button>
      <h1 className="font-display font-bold text-brand-green text-4xl sm:text-6xl leading-[1.02] break-words">{ev.name}</h1>
      <p className="text-brand-green/75 text-lg mt-3">{longDate(ev.event_date)}</p>
      {error && <p role="alert" className="text-red-800 text-lg mt-4">{error}</p>}

      <div className="grid md:grid-cols-[300px_1fr] gap-8 md:gap-12 mt-9">
        <div className="max-w-[300px]">
          <div className="aspect-[1748/2480] bg-brand-ink rounded-xl overflow-hidden shadow-lift">{poster && <img src={poster.url} alt={`QR card for ${ev.name}`} className="w-full h-full" />}</div>
        </div>
        <div>
          <h2 className="font-display font-bold text-2xl text-brand-green">Share it with guests</h2>
          <p className="text-brand-green/75 text-lg mt-1">Code <strong className="text-brand-green tracking-wider">{prettyCode(ev.code)}</strong></p>
          <fieldset className="mt-4">
            <legend className="font-semibold text-brand-green mb-2">Card design</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(LOOKS) as CardLook[]).map(l => (
                <button key={l} type="button" aria-pressed={look === l} onClick={() => setLook(l)} className={`h-12 pl-2 pr-5 rounded-full bg-white font-semibold text-brand-green flex items-center gap-2.5 ${look === l ? 'ring-2 ring-brand-green' : 'ring-1 ring-brand-green/20 hover:ring-brand-green/50'}`}>
                  <span aria-hidden="true" className="w-8 h-8 rounded-full ring-1 ring-brand-green/20 flex items-center justify-center" style={{ background: LOOKS[l].bg }}><span className="w-3.5 h-3.5 rounded-[4px]" style={{ background: LOOKS[l].panel }} /></span>
                  {LOOKS[l].label}
                </button>
              ))}
            </div>
          </fieldset>
          <label htmlFor="ev-headline" className="block font-semibold text-brand-green mt-4 mb-2">Card headline</label>
          <input id="ev-headline" value={headline} maxLength={50} onChange={e => setHeadline(e.target.value)} className={`${field} max-w-md`} placeholder={HEADLINE} />
          <div className="flex flex-wrap gap-2 mt-5">
            <button onClick={savePoster} disabled={!poster} className={`${quiet} !bg-brand-green !text-white`}><Download size={17} /> Download QR card</button>
            <button onClick={saveQr} disabled={busy} className={quiet}><QrCode size={17} /> QR code only</button>
            <button onClick={printPoster} disabled={!poster} className={quiet}><Printer size={17} /> Print</button>
            <button onClick={copy} className={quiet}>{copied ? <><Check size={17} /> Copied</> : <><Copy size={17} /> Copy camera link</>}</button>
            <a href={url} target="_blank" rel="noopener noreferrer" className={quiet}><ExternalLink size={17} /> Open as a guest</a>
          </div>

          <h2 className="font-display font-bold text-2xl text-brand-green mt-10">Settings</h2>
          <dl className="mt-3 text-lg divide-y divide-brand-green/15">
            <div className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div><dt className="font-semibold text-brand-green">Camera</dt><dd className="text-brand-green/75">{ev.is_open ? 'Open, guests can take photos' : 'Closed, guests can only look'}</dd></div>
              <button disabled={busy} onClick={() => patch({ is_open: !ev.is_open })} className={quiet}>{ev.is_open ? 'Close camera' : 'Open camera'}</button>
            </div>
            <div className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div><dt className="font-semibold text-brand-green">Album</dt><dd className="text-brand-green/75">{isLocked(ev) ? `Hidden until ${dateAndTime(ev.reveal_at!)}` : 'Guests can see it'}</dd></div>
              {isLocked(ev) && <button disabled={busy} onClick={() => patch({ reveal_mode: 'live' })} className={quiet}>Show it now</button>}
            </div>
            <div className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="max-w-sm"><dt className="font-semibold text-brand-green">Invite to look</dt><dd className="text-brand-green/75">A link to see the album without taking photos. Making a new link stops the old one.</dd></div>
              <div className="flex flex-wrap gap-2">
                <button disabled={busy} onClick={invite} className={quiet}>{invited ? <><Check size={17} /> Copied</> : 'Share invite'}</button>
                <button disabled={busy} onClick={() => patch({ new_invite: true })} className={quiet}>New link</button>
              </div>
            </div>
            <div className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div><dt className="font-semibold text-brand-green">Photos for each guest</dt><dd className="text-brand-green/75">{ev.shots_per_guest || 'No limit'}</dd></div>
              <button onClick={() => setEditing(true)} className={quiet}>Edit event</button>
            </div>
            {(ev.shots_per_guest > 0 || !!album?.sales?.orders) && (
              <div className="py-3"><dt className="font-semibold text-brand-green">Extra film</dt><dd className="text-brand-green/75">
                {!ev.sell_film ? 'Not for sale' : `On sale to guests, paid ${album?.pay === 'paystack' ? 'through Paystack' : 'to your NCBA Paybill'}`}
                {!!album?.sales?.orders && `, ${album.sales.orders} sold for KES ${album.sales.kes.toLocaleString()}`}
              </dd>
              {!!album?.sales?.codes.length && (
                <details className="mt-2">
                  <summary className="cursor-pointer font-semibold text-brand-green">M-Pesa codes to check on your NCBA statement ({album.sales.codes.length})</summary>
                  <ul className="mt-2 text-brand-green/85 tabular-nums">{album.sales.codes.map(c => <li key={c.code}><strong className="select-all">{c.code}</strong>, KES {c.kes}{c.at && `, ${dateAndTime(c.at)}`}</li>)}</ul>
                </details>
              )}
              </div>
            )}
          </dl>
        </div>
      </div>

      <section className="mt-16">
        <h2 className="font-display font-bold text-3xl text-brand-green mb-4">Album</h2>
        {!album ? <Loader2 className="animate-spin text-brand-gold" aria-label="Loading" /> : album.photos.length === 0 ? <p className="text-brand-green/75 text-lg">Photos will show up here as guests take them.</p> : (
          <PhotoAlbum photos={album.photos} eventName={ev.name} canDelete={() => true} onDelete={async p => {
            try { await deletePhoto(p.id, true); await loadAlbum(); } catch (e) { if ((e as ApiError).status === 401) onAuthFail(e); throw e; }
          }} />
        )}
      </section>

      <section className="mt-16 pt-6 border-t border-brand-green/15">
        {confirming ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="w-full text-lg text-brand-green">This permanently deletes the event and {album ? `its ${album.total} ${album.total === 1 ? 'photo' : 'photos'}` : 'all its photos'}. Download them first if you want to keep them.</p>
            <button onClick={() => setConfirming(false)} className={quiet}>Keep event</button>
            <button disabled={busy} onClick={() => act(async () => { await deleteEvent(ev.code); onBack(); })} className="h-12 px-6 rounded-full bg-red-800 text-white font-semibold disabled:opacity-60">Delete for good</button>
          </div>
        ) : <button onClick={() => setConfirming(true)} className="text-red-800 underline underline-offset-4">Delete this event</button>}
      </section>
    </>
  );
};

export default CameraHost;
