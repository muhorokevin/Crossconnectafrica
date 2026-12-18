import React, { useEffect, useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { cleanCode } from '../../lib/camera/api';
import { develop, loadImage } from '../../lib/camera/film';

const WHATSAPP = 'https://wa.me/254710974670?text=' + encodeURIComponent('Hello Cross Connect Africa, I would like the disposable camera for my event.');

// One of our own event photos, run through the same film effect guests get
const Print: React.FC<{ src: string; leak?: boolean; className?: string }> = ({ src, leak = false, className = '' }) => {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let live = true;
    loadImage(src).then(im => {
      // Crop sideways pictures to a tall print
      const w = Math.min(im.naturalWidth, im.naturalHeight * 0.75);
      const tall = document.createElement('canvas');
      tall.width = w; tall.height = im.naturalHeight;
      tall.getContext('2d')!.drawImage(im, (im.naturalWidth - w) / 2, 0, w, im.naturalHeight, 0, 0, w, im.naturalHeight);
      const print = develop(tall, tall.width, tall.height, { long: 760, flash: true, stamp: new Date(), leak });
      if (live) setUrl(print.toDataURL('image/jpeg', 0.85));
    }).catch(() => live && setUrl(src));
    return () => { live = false; };
  }, [src, leak]);
  return (
    <div className={`bg-[#fffdf8] p-2 sm:p-2.5 rounded-[3px] shadow-lift ${className}`}>
      <div className="aspect-[3/4] bg-brand-green overflow-hidden">{url && <img src={url} alt="" className="w-full h-full object-cover animate-fade-in" />}</div>
    </div>
  );
};

const STEPS = [
  ['Scan', 'Guests point their phone at the QR code on the table. There is no app to install and nothing to sign up for.'],
  ['Shoot', 'Each guest gets a set number of photos. No previews and no retakes, so people look up and enjoy the party.'],
  ['Share', 'Every photo goes into one album. Anyone who scanned the code can see it and save the pictures.']
];

const CameraHome: React.FC<{ open: (slug?: string) => void }> = ({ open }) => {
  const [code, setCode] = useState('');
  const [hint, setHint] = useState('');
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const c = cleanCode(code);
    if (c.length < 5) { setHint('The code has at least 5 letters or numbers. It is printed under the QR code.'); return; }
    open(c);
  };

  return (
    <div className="bg-brand-cream pb-12">
      <section className="px-2 sm:px-3 pt-2 sm:pt-3">
        <div className="rounded-[28px] sm:rounded-[36px] bg-brand-ink text-white overflow-hidden">
          <div className="max-w-7xl mx-auto px-5 sm:px-10 pt-28 md:pt-36 pb-12 md:pb-20 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-12 lg:gap-10 items-center">
            <div>
              <h1 className="font-display font-bold text-4xl sm:text-6xl xl:text-7xl leading-[1] rise">
                A disposable camera in every guest’s pocket.
              </h1>
              <p className="text-white/75 text-lg sm:text-xl leading-relaxed mt-6 max-w-xl">
                Put one QR code on the tables. Everyone shoots film-style photos on their own phone, and you all share the same album.
              </p>

              <form onSubmit={go} className="mt-9 max-w-md">
                <label htmlFor="cam-code" className="block font-semibold mb-2">Have an event code?</label>
                <div className="flex gap-2 bg-white rounded-full p-1.5">
                  <input
                    id="cam-code" value={code} onChange={e => { setCode(e.target.value); setHint(''); }}
                    autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD-2345" maxLength={20}
                    aria-describedby="cam-code-hint"
                    className="min-w-0 flex-1 h-12 pl-5 bg-transparent text-brand-ink text-lg font-semibold tracking-wider uppercase placeholder:text-brand-green/40 outline-none rounded-full"
                  />
                  <button className="h-12 px-5 rounded-full bg-brand-amber text-brand-ink font-semibold flex items-center gap-2 hover:bg-brand-gold transition-colors">
                    Join <ArrowRight size={18} />
                  </button>
                </div>
                <p id="cam-code-hint" role="status" className="text-brand-amber mt-2 min-h-[1.5rem]">{hint}</p>
              </form>
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 font-semibold text-white underline underline-offset-4 decoration-white/30 hover:decoration-brand-amber">
                <MessageCircle size={19} className="text-brand-amber" /> Book it for your event
              </a>
            </div>

            <div className="relative h-[330px] sm:h-[560px] max-w-[540px] w-full mx-auto" aria-hidden="true">
              <Print src="/images/team-warmup-dance.jpg" leak className="absolute w-[46%] left-0 top-[4%] -rotate-6" />
              <Print src="/images/mc-wedding.jpg" className="absolute w-[46%] right-0 top-0 rotate-[5deg]" />
              <Print src="/images/kadolta-team-fun.jpg" className="absolute w-[48%] left-[27%] bottom-0 rotate-1" />
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-20 md:pt-28">
        <h2 className="font-display font-bold text-brand-green text-3xl sm:text-5xl leading-[1.05] max-w-2xl">Scan, shoot, share.</h2>
        <ol className="mt-10 grid md:grid-cols-3 gap-8 md:gap-10">
          {STEPS.map(([t, d]) => (
            <li key={t} className="border-t-2 border-brand-gold pt-5">
              <h3 className="font-display font-bold text-2xl text-brand-green">{t}</h3>
              <p className="text-brand-green/75 text-lg leading-relaxed mt-2">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 mt-20 md:mt-28">
        <div className="rounded-[28px] bg-brand-amber text-brand-ink p-7 sm:p-12 grid md:grid-cols-[1.2fr_1fr] gap-8 md:gap-14 items-center">
          <div>
            <h2 className="font-display font-bold text-3xl sm:text-5xl leading-[1.05]">You decide when the film is developed.</h2>
            <p className="text-lg leading-relaxed mt-4 max-w-xl">
              Show photos as they are taken, or keep the album locked until the next morning so everyone sees it together. We set up your event, give you the QR card to print, and can remove any photo you would rather not share.
            </p>
          </div>
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="justify-self-start md:justify-self-end inline-flex items-center gap-3 h-14 px-7 rounded-full bg-brand-ink text-white font-semibold text-lg hover:bg-brand-green transition-colors">
            <MessageCircle size={20} className="text-brand-amber" /> Ask us on WhatsApp
          </a>
        </div>
        <p className="mt-8 text-brand-green/75"><a href="/camera/host" className="inline-flex items-center h-11 underline underline-offset-4 hover:text-brand-green">Host sign-in</a></p>
      </section>
    </div>
  );
};

export default CameraHome;
