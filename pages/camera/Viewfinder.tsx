import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Images, SwitchCamera, Zap, ZapOff } from 'lucide-react';
import { develop, enhance, exportHd, exportPrint, loadImage } from '../../lib/camera/film';

export interface Print { full: ArrayBuffer; thumb: ArrayBuffer; hd?: ArrayBuffer }

interface Props {
  eventName: string;
  left: number | null; // null = unlimited
  open: boolean;
  waiting: number;
  onShot: (p: Print) => Promise<void>;
  onAlbum: () => void;
  shop?: React.ReactNode; // shown when the film runs out, if more is on sale
}

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

// Shutter click, then the ratchet of the winding wheel
let audio: AudioContext | null = null;
const clickSound = () => {
  try {
    audio ??= new AudioContext();
    audio.resume();
    const tick = (at: number, len: number, freq: number, vol: number) => {
      const a = audio!;
      const buf = a.createBuffer(1, Math.ceil(a.sampleRate * len), a.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 4);
      const src = a.createBufferSource(), filter = a.createBiquadFilter(), gain = a.createGain();
      src.buffer = buf; filter.type = 'bandpass'; filter.frequency.value = freq; gain.gain.value = vol;
      src.connect(filter).connect(gain).connect(a.destination);
      src.start(a.currentTime + at);
    };
    tick(0, 0.05, 2400, 0.8);
    tick(0.07, 0.04, 1500, 0.5);
    for (let i = 0; i < 11; i++) tick(0.45 + i * 0.06, 0.025, 3200, 0.22);
  } catch { /* no sound, no problem */ }
};

const Viewfinder: React.FC<Props> = ({ eventName, left, open, waiting, onShot, onAlbum, shop }) => {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [flash, setFlash] = useState(true);
  const [status, setStatus] = useState<'starting' | 'ready' | 'blocked'>('starting');
  const [busy, setBusy] = useState(false);
  const [blink, setBlink] = useState<'' | 'shutter' | 'flash'>('');
  const [wound, setWound] = useState(0);
  const [error, setError] = useState('');

  const stop = () => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; };

  const run = useRef(0);
  const start = useCallback(async () => {
    const mine = ++run.current;
    stop();
    setStatus('starting');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera');
      const s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: facing }, width: { ideal: 2560 }, height: { ideal: 1920 } }
      });
      if (mine !== run.current) { s.getTracks().forEach(t => t.stop()); return; }
      stream.current = s;
      const v = video.current!;
      v.srcObject = s;
      await v.play().catch(() => {});
      setStatus('ready');
    } catch {
      if (mine === run.current) setStatus('blocked');
    }
  }, [facing]);

  useEffect(() => { start(); return () => { run.current++; stop(); }; }, [start]);

  // Phones often switch the camera off when you leave the page
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      const t = stream.current?.getVideoTracks()[0];
      if (!t || t.readyState === 'ended') start();
      else video.current?.play().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [start]);

  const finished = left === 0 || !open;

  const finish = async (src: CanvasImageSource, w: number, h: number, mirror: boolean) => {
    await wait(30); // let the shutter animation paint first
    const print = develop(src, w, h, { mirror, flash, stamp: new Date() });
    const files = await exportPrint(print);
    print.width = print.height = 0; // frees memory on small phones before the HD copy
    let hd: ArrayBuffer | undefined;
    try { hd = await exportHd(enhance(src, w, h, mirror)); } catch { /* the film photo is what matters */ }
    await onShot({ ...files, hd });
    setWound(n => n + 1);
  };

  const shoot = async () => {
    const v = video.current;
    if (busy || finished || status !== 'ready' || !v?.videoWidth) return;
    setBusy(true); setError('');
    const track = stream.current?.getVideoTracks()[0];
    let torch = false;
    try {
      if (flash && facing === 'environment' && (track?.getCapabilities?.() as any)?.torch) {
        try { await track!.applyConstraints({ advanced: [{ torch: true } as any] }); torch = true; await wait(350); } catch { /* no torch */ }
      } else if (flash && facing === 'user') {
        setBlink('flash'); // the screen lights up the face
        await wait(260);
      }
      const still = document.createElement('canvas');
      still.width = v.videoWidth; still.height = v.videoHeight;
      still.getContext('2d')!.drawImage(v, 0, 0);
      clickSound();
      navigator.vibrate?.(25);
      setBlink('shutter');
      setTimeout(() => setBlink(''), 130);
      if (torch) track!.applyConstraints({ advanced: [{ torch: false } as any] }).catch(() => {});
      await Promise.all([finish(still, still.width, still.height, facing === 'user'), wait(1150)]);
    } catch {
      setBlink('');
      setError('That one did not come out. Please try again.');
    }
    setBusy(false);
  };

  // When the live camera is not allowed, use the phone's own camera app instead
  const fromFile = async (f?: File) => {
    if (!f || busy || finished) return;
    setBusy(true); setError('');
    const url = URL.createObjectURL(f);
    try {
      const im = await loadImage(url);
      await finish(im, im.naturalWidth, im.naturalHeight, false);
      clickSound();
    } catch (e: any) { setError(e.message || 'That picture could not be opened.'); }
    URL.revokeObjectURL(url);
    if (file.current) file.current.value = '';
    setBusy(false);
  };

  const small = 'w-14 h-14 rounded-full bg-brand-ink text-white flex items-center justify-center disabled:opacity-35';

  return (
    <div className="fixed inset-0 bg-brand-ink text-white flex flex-col select-none overflow-hidden landscape:max-lg:flex-row">
      <div className="flex-1 min-h-0 min-w-0 flex flex-col">
        <div className="flex items-center justify-between gap-3 px-4 pt-[max(.75rem,env(safe-area-inset-top))] pb-3">
          <h1 className="font-display font-bold text-lg truncate">{eventName}</h1>
          <button onClick={onAlbum} className="shrink-0 h-11 px-4 rounded-full bg-white/10 font-semibold flex items-center gap-2"><Images size={18} /> Album</button>
        </div>

        {/* Viewfinder */}
        <div className="flex-1 min-h-0 flex items-center justify-center mx-3 mb-7 landscape:max-lg:mb-3" style={{ containerType: 'size' }}>
          <div className="relative rounded-[22px] overflow-hidden bg-black ring-4 ring-black" style={{ aspectRatio: '3 / 4', width: 'min(100cqw, 75cqh)' }}>
            <video ref={video} playsInline muted autoPlay className="w-full h-full object-cover"
              style={{ transform: facing === 'user' ? 'scaleX(-1)' : undefined, filter: 'contrast(1.12) saturate(1.12) sepia(.14) brightness(1.02)' }} />
            <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at center, transparent 48%, rgba(0,0,0,.5))' }} />
            <div className="absolute inset-[9%] pointer-events-none border-2 border-white/35 rounded-xl" aria-hidden="true" />
            {blink === 'shutter' && <div className="absolute inset-0 bg-black" />}
            {status === 'starting' && <p className="absolute inset-0 flex items-center justify-center text-white/75">Starting the camera…</p>}
            {status === 'blocked' && !finished && (
              <div className="absolute inset-0 bg-brand-green flex flex-col items-center justify-center text-center p-5 overflow-auto">
                <h2 className="font-display font-bold text-2xl">Let us use your camera</h2>
                <p className="text-white/80 mt-2 max-w-xs">Allow the camera in your browser settings. If you opened this inside WhatsApp or Instagram, open it in Chrome or Safari.</p>
                <button onClick={start} className="mt-5 h-12 px-6 rounded-full bg-brand-amber text-brand-ink font-semibold">Try again</button>
                <button onClick={() => file.current?.click()} disabled={busy} className="mt-2 h-12 px-6 rounded-full bg-white/10 font-semibold flex items-center gap-2"><Camera size={18} /> {busy ? 'Developing…' : 'Use phone camera'}</button>
              </div>
            )}
            {finished && !busy && (
              <div className="absolute inset-0 bg-brand-ink/95 flex flex-col items-center justify-center text-center p-5 overflow-auto">
                <h2 className="font-display font-bold text-3xl">{open ? 'You’re out of film' : 'The camera is closed'}</h2>
                <p className="text-white/80 text-lg mt-2">{shop ? 'Want to keep shooting?' : open ? 'Nice work. Go and enjoy the party.' : 'The host has finished collecting photos.'}</p>
                {shop && <div className="w-full max-w-xs mt-5">{shop}</div>}
                <button onClick={onAlbum} className={shop ? 'mt-3 h-12 px-6 font-semibold underline underline-offset-4' : 'mt-6 h-14 px-8 rounded-full bg-brand-amber text-brand-ink font-semibold text-lg'}>See the album</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* The cardboard body */}
      <div className="relative bg-brand-amber text-brand-ink rounded-t-[32px] landscape:max-lg:rounded-t-none landscape:max-lg:rounded-l-[32px] landscape:max-lg:w-72 landscape:max-lg:flex landscape:max-lg:flex-col landscape:max-lg:justify-center px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {/* Winding wheel, poking out of the top like the real thing */}
        <div aria-hidden="true" className="absolute bottom-full right-9 w-24 h-3.5 rounded-t-lg overflow-hidden landscape:max-lg:hidden">
          <div className="h-full" style={{
            width: '300%',
            background: 'repeating-linear-gradient(90deg, #5d7068 0 3px, #22342d 3px 8px)',
            transform: `translateX(-${wound % 2 ? 80 : 0}px)`,
            transition: 'transform .75s steps(11)'
          }} />
        </div>
        <div className="max-w-md w-full mx-auto">
          <div className="flex items-center justify-between min-h-[2.5rem]">
            <p className="flex items-center gap-3">
              <span key={String(left)} className="font-display font-bold text-2xl tabular-nums bg-[#fffdf8] rounded-lg min-w-[3rem] h-10 px-2 inline-flex items-center justify-center animate-fade-in-up">{left === null ? '∞' : left}</span>
              <span className="font-medium">{left === 1 ? 'photo left' : 'photos left'}</span>
            </p>
            <p role="status" className="text-sm font-medium text-right">{error || (waiting > 0 ? `Sending ${waiting}…` : wound > 0 ? 'All sent' : '')}</p>
          </div>
          <div className="flex items-center justify-between mt-4">
            <button onClick={() => setFlash(f => !f)} aria-pressed={flash} aria-label="Flash" className={small}>
              {flash ? <Zap size={22} className="text-brand-amber fill-current" /> : <ZapOff size={22} />}
            </button>
            <button onClick={shoot} disabled={busy || finished || status !== 'ready'} aria-label="Take photo"
              className="w-24 h-24 rounded-full bg-brand-ink p-2 disabled:opacity-40 transition-transform active:scale-95">
              <span className="block w-full h-full rounded-full bg-[#d9341c] shadow-[inset_0_5px_8px_rgba(255,255,255,.35),inset_0_-7px_10px_rgba(0,0,0,.35)]" />
            </button>
            <button onClick={() => setFacing(f => (f === 'user' ? 'environment' : 'user'))} disabled={busy || finished} aria-label="Switch between front and back camera" className={small}><SwitchCamera size={22} /></button>
          </div>
        </div>
      </div>

      <input ref={file} type="file" accept="image/*" capture="environment" className="hidden" onChange={e => fromFile(e.target.files?.[0])} />
      {blink === 'flash' && <div className="fixed inset-0 z-50 bg-white" />}
    </div>
  );
};

export default Viewfinder;
