import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Loader2, Trash2, X } from 'lucide-react';
import { CamPhoto } from '../../lib/camera/api';
import { Look, downloadAll, savePhoto } from '../../lib/camera/download';

interface Props {
  photos: CamPhoto[];
  eventName: string;
  canDelete: (p: CamPhoto) => boolean;
  onDelete: (p: CamPhoto) => Promise<void>;
}

const PAGE = 40;

// The grid of prints, the full-screen viewer and the download button. Used by guests and hosts.
const PhotoAlbum: React.FC<Props> = ({ photos, eventName, canDelete, onDelete }) => {
  const [visible, setVisible] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);
  const [zipped, setZipped] = useState<number | null>(null);
  const [error, setError] = useState('');

  const [asking, setAsking] = useState(false);
  const [look, setLook] = useState<Look>('film'); // kept while swiping between photos
  const anyHd = photos.some(p => p.hd);

  const saveAll = async (as: Look) => {
    setAsking(false); setError(''); setZipped(0);
    try { await downloadAll(photos, eventName, as, setZipped); }
    catch (e: any) { setError(e.message || 'The download stopped. Please try again.'); }
    setZipped(null);
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <p className="text-brand-green/75 tabular-nums">{photos.length} {photos.length === 1 ? 'photo' : 'photos'}</p>
        <button onClick={() => (anyHd ? setAsking(a => !a) : saveAll('film'))} aria-expanded={anyHd ? asking : undefined} disabled={zipped !== null} className="h-11 px-5 rounded-full bg-white ring-1 ring-brand-green/15 text-brand-green font-semibold flex items-center gap-2 hover:ring-brand-green/40 disabled:opacity-70">
          {zipped === null ? <><Download size={17} /> Download all</> : <><Loader2 size={17} className="animate-spin" /> Saving {zipped} of {photos.length}</>}
        </button>
      </div>
      {asking && (
        <div className="mb-6 rounded-3xl bg-white ring-1 ring-brand-green/15 p-4 sm:p-5">
          <p className="font-semibold text-brand-green mb-3">Which look would you like?</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <button onClick={() => saveAll('film')} className="min-h-[3.75rem] px-5 rounded-2xl bg-brand-amber text-brand-ink text-left"><span className="block font-semibold">Film</span><span className="block text-sm">The disposable-camera look</span></button>
            <button onClick={() => saveAll('hd')} className="min-h-[3.75rem] px-5 rounded-2xl bg-brand-ink text-white text-left"><span className="block font-semibold">HD</span><span className="block text-sm text-white/80">Clear and enhanced. Larger download</span></button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="mb-4 text-red-800">{error}</p>}

      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
        {photos.slice(0, visible).map(p => (
          <li key={p.id}>
            <button onClick={() => setOpenId(p.id)} aria-label={`Open photo${p.name ? ' by ' + p.name : ''}`} className="block w-full text-left bg-[#fffdf8] p-1.5 sm:p-2.5 rounded-[3px] shadow-soft hover:shadow-lift hover:-translate-y-1 transition-all duration-300">
              <span className="block aspect-[3/4] bg-brand-stone overflow-hidden">
                <img src={p.thumb} alt="" loading="lazy" className="w-full h-full object-cover" />
              </span>
              <span className="block truncate px-0.5 pt-2 pb-0.5 text-sm text-brand-green/75 min-h-[1.9rem]">{p.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {visible < photos.length && (
        <div className="text-center mt-8">
          <button onClick={() => setVisible(v => v + PAGE)} className="h-12 px-7 rounded-full bg-brand-green text-white font-semibold">Show more</button>
        </div>
      )}
      {openId && <Viewer look={look} setLook={setLook} photos={photos} id={openId} setId={setOpenId} canDelete={canDelete} onDelete={onDelete} />}
    </>
  );
};

type ViewerProps = { look: Look; setLook: (l: Look) => void; photos: CamPhoto[]; id: string; setId: (id: string | null) => void } & Pick<Props, 'canDelete' | 'onDelete'>;

const Viewer: React.FC<ViewerProps> = ({ look, setLook, photos, id, setId, canDelete, onDelete }) => {
  const i = photos.findIndex(p => p.id === id);
  const p = photos[i];
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const touchX = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const step = (n: number) => { const next = photos[i + n]; if (next) setId(next.id); };
  const stepRef = useRef(step);
  stepRef.current = step;

  useEffect(() => { setConfirming(false); setError(''); }, [id]);
  useEffect(() => { if (!p) setId(null); }, [p]); // someone removed it while it was open
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setId(null);
      if (e.key === 'ArrowLeft') stepRef.current(-1);
      if (e.key === 'ArrowRight') stepRef.current(1);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); before?.focus?.(); };
  }, []);

  if (!p) return null;
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await fn(); } catch (e: any) { setError(e.message || 'That did not work. Please try again.'); }
    setBusy(false);
  };
  const shown: Look = look === 'hd' && p.hd ? 'hd' : 'film';
  const round = 'w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center disabled:opacity-25';

  return (
    <div role="dialog" aria-modal="true" aria-label="Photo" className="fixed inset-0 z-[70] bg-brand-ink text-white flex flex-col animate-fade-in">
      <div className="flex items-center justify-between p-3 sm:p-4">
        <p className="pl-2 min-w-0 truncate">{p.name || 'Guest'} <span className="text-white/65 ml-2">{new Date(p.at).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true })}</span></p>
        <button ref={closeRef} onClick={() => setId(null)} aria-label="Close" className={round}><X size={22} /></button>
      </div>
      <div
        className="flex-1 min-h-0 flex items-center justify-center px-3"
        onTouchStart={e => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={e => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
          touchX.current = null;
        }}
      >
        <img key={p.id + shown} src={shown === 'hd' ? p.hd : p.url} alt={`Photo by ${p.name || 'a guest'}`} className="max-w-full max-h-full object-contain rounded-md" style={{ background: `center/contain no-repeat url("${p.thumb}")` }} />
      </div>
      <div className="p-3 sm:p-4">
        {error && <p role="alert" className="text-center text-brand-amber pb-3">{error}</p>}
        {p.hd && !confirming && (
          <div role="group" aria-label="Photo look" className="mx-auto mb-3 w-fit flex rounded-full bg-white/10 p-1">
            {(['film', 'hd'] as const).map(l => (
              <button key={l} aria-pressed={shown === l} onClick={() => setLook(l)} className={`h-11 px-6 rounded-full font-semibold ${shown === l ? 'bg-white text-brand-ink' : 'text-white'}`}>{l === 'film' ? 'Film' : 'HD'}</button>
            ))}
          </div>
        )}
        <div className="flex items-center justify-center gap-2 flex-wrap">
          {confirming ? (
            <>
              <span className="w-full text-center pb-1">Delete this photo for everyone?</span>
              <button onClick={() => setConfirming(false)} className="h-12 px-6 rounded-full bg-white/10 font-semibold">Keep it</button>
              <button disabled={busy} onClick={() => run(() => onDelete(p))} className="h-12 px-6 rounded-full bg-red-700 font-semibold">Delete</button>
            </>
          ) : (
            <>
              <button onClick={() => step(-1)} disabled={i <= 0} aria-label="Previous photo" className={round}><ChevronLeft /></button>
              <button disabled={busy} onClick={() => run(() => savePhoto(p, shown))} className="h-12 px-6 rounded-full bg-brand-amber text-brand-ink font-semibold flex items-center gap-2">
                {busy ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />} Save {p.hd ? (shown === 'hd' ? 'HD' : 'film') : ''}
              </button>
              {canDelete(p) && <button onClick={() => setConfirming(true)} aria-label="Delete photo" className={round}><Trash2 size={19} /></button>}
              <button onClick={() => step(1)} disabled={i >= photos.length - 1} aria-label="Next photo" className={round}><ChevronRight /></button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PhotoAlbum;
