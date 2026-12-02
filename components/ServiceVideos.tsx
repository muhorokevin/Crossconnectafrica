import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, X, ChevronLeft, ChevronRight, ArrowRight, Clock } from 'lucide-react';
import { SERVICE_VIDEOS, VIDEO_SERVICES, SERVICE_LABEL, ServiceVideo, VideoService } from '../data/videos';

interface Props {
  // Opens the quote page with the video's service preselected
  onBook?: (programId: string) => void;
  // Show only one service (no filter buttons), e.g. on a service page
  only?: VideoService;
  heading?: string;
}

// Lines the first card up with the page content (max-w-7xl container), with a phone-size minimum
const ROW_GUTTER = 'max(1.25rem, calc((100% - 80rem) / 2 + 2.5rem))';

// "See us in action": phone-shaped video cards grouped by service, with a full-screen player
const ServiceVideos: React.FC<Props> = ({ onBook, only, heading }) => {
  const [filter, setFilter] = useState<VideoService | 'all'>(only || 'all');
  const [openId, setOpenId] = useState<string | null>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  const list = useMemo(() => SERVICE_VIDEOS.filter(v => filter === 'all' || v.service === filter), [filter]);
  const openIdx = openId ? list.findIndex(v => v.id === openId) : -1;
  const current = openIdx >= 0 ? list[openIdx] : null;

  const scrollRow = (dir: 1 | -1) => {
    const el = rowRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  const step = (dir: 1 | -1) => {
    if (openIdx < 0) return;
    setOpenId(list[(openIdx + dir + list.length) % list.length].id);
  };

  useEffect(() => {
    if (!current) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenId(null);
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, [current?.id]);

  return (
    <section className="px-2 sm:px-3" aria-labelledby="videos-heading">
      <div className="rounded-[28px] sm:rounded-[36px] bg-brand-ink text-white py-16 md:py-24 overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 md:mb-10">
            <div className="max-w-2xl reveal">
              <p className="eyebrow text-brand-amber">Watch</p>
              <h2 id="videos-heading" className="font-display font-bold text-4xl md:text-6xl leading-[1.02] mt-4">{heading || 'See us in action.'}</h2>
              <p className="text-white/65 text-lg mt-4 leading-relaxed">Short videos from real team days, safety lessons and site checks. Tap one to watch with sound.</p>
            </div>
            <div className="hidden lg:flex gap-2 shrink-0">
              <button type="button" onClick={() => scrollRow(-1)} aria-label="Scroll videos left" className="w-12 h-12 rounded-full bg-white/10 hover:bg-white hover:text-brand-ink flex items-center justify-center transition-colors"><ChevronLeft size={22} /></button>
              <button type="button" onClick={() => scrollRow(1)} aria-label="Scroll videos right" className="w-12 h-12 rounded-full bg-white/10 hover:bg-white hover:text-brand-ink flex items-center justify-center transition-colors"><ChevronRight size={22} /></button>
            </div>
          </div>

          {/* Service filter */}
          {!only && <div role="tablist" aria-label="Filter videos by service" className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0 mb-6">
            {VIDEO_SERVICES.map(s => {
              const n = s.id === 'all' ? SERVICE_VIDEOS.length : SERVICE_VIDEOS.filter(v => v.service === s.id).length;
              const on = filter === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => { setFilter(s.id); rowRef.current?.scrollTo({ left: 0, behavior: 'smooth' }); }}
                  className={`shrink-0 h-10 px-4 rounded-full text-sm font-semibold flex items-center gap-2 transition-colors ${on ? 'bg-brand-amber text-brand-ink' : 'bg-white/10 text-white/80 hover:bg-white/15'}`}
                >
                  {s.label}
                  <span className={`text-xs tabular-nums ${on ? 'text-brand-ink/60' : 'text-white/45'}`}>{n}</span>
                </button>
              );
            })}
          </div>}
        </div>

        {/* Card row */}
        <div
          ref={rowRef}
          className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth pb-2"
          style={{ paddingInline: ROW_GUTTER, scrollPaddingInline: ROW_GUTTER }}
        >
          {list.map(v => <VideoCard key={v.id} video={v} onOpen={() => setOpenId(v.id)} />)}
        </div>
      </div>

      {/* Player */}
      {current && (
        <div role="dialog" aria-modal="true" aria-label={current.title} onClick={() => setOpenId(null)} className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in">
          <button type="button" onClick={() => setOpenId(null)} aria-label="Close" className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white hover:text-brand-ink text-white flex items-center justify-center z-10"><X size={20} /></button>

          <div onClick={e => e.stopPropagation()} className="flex flex-col md:flex-row items-center gap-4 md:gap-8 max-h-full">
            <button type="button" onClick={() => step(-1)} aria-label="Previous video" className="hidden md:flex w-12 h-12 shrink-0 rounded-full bg-white/10 hover:bg-brand-amber hover:text-brand-ink text-white items-center justify-center"><ChevronLeft size={24} /></button>

            <video
              key={current.id}
              src={current.src}
              poster={current.poster}
              controls
              autoPlay
              playsInline
              controlsList="nodownload"
              className="h-[min(78svh,820px)] max-w-[92vw] aspect-[9/16] rounded-[24px] bg-black shadow-2xl"
            />

            <div className="w-full md:w-72 text-white text-center md:text-left">
              <span className="inline-block px-3 py-1 rounded-full bg-brand-amber text-brand-ink text-xs font-bold">{SERVICE_LABEL[current.service]}</span>
              <h3 className="font-display font-bold text-xl md:text-2xl leading-tight mt-3">{current.title}</h3>
              <p className="text-white/60 mt-1 text-sm md:text-base">{current.subtitle}</p>
              <div className="flex md:flex-col items-center md:items-stretch justify-center gap-2 mt-4 md:mt-6">
                <button type="button" onClick={() => step(-1)} aria-label="Previous video" className="md:hidden w-11 h-11 shrink-0 rounded-full bg-white/10 flex items-center justify-center"><ChevronLeft size={20} /></button>
                {onBook && (
                  <button type="button" onClick={() => { setOpenId(null); onBook(current.programId); }} className="h-11 md:h-12 px-5 rounded-full bg-brand-amber text-brand-ink font-semibold text-sm flex items-center justify-center gap-2 hover:bg-white">
                    Price this service <ArrowRight size={16} />
                  </button>
                )}
                <button type="button" onClick={() => step(1)} aria-label="Next video" className="md:hidden w-11 h-11 shrink-0 rounded-full bg-white/10 flex items-center justify-center"><ChevronRight size={20} /></button>
              </div>
              <p className="hidden md:block text-white/40 text-xs mt-4">{openIdx + 1} of {list.length} · use ← → to browse</p>
            </div>

            <button type="button" onClick={() => step(1)} aria-label="Next video" className="hidden md:flex w-12 h-12 shrink-0 rounded-full bg-white/10 hover:bg-brand-amber hover:text-brand-ink text-white items-center justify-center"><ChevronRight size={24} /></button>
          </div>
        </div>
      )}
    </section>
  );
};

// A card shows the cover; on desktop hover it previews the clip silently (loaded only then, to save data)
const VideoCard: React.FC<{ video: ServiceVideo; onOpen: () => void }> = ({ video, onOpen }) => {
  const [preview, setPreview] = useState(false);
  const canHover = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;
  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={() => canHover && setPreview(true)}
      onMouseLeave={() => setPreview(false)}
      aria-label={`Play video: ${video.title}`}
      className="group relative shrink-0 snap-start w-[62vw] max-w-[260px] sm:w-[240px] lg:w-[260px] aspect-[9/16] rounded-[22px] overflow-hidden bg-white/5 text-left ring-1 ring-white/10 focus-visible:ring-2 focus-visible:ring-brand-amber"
    >
      <img src={video.poster} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
      {preview && <video src={video.src} muted autoPlay loop playsInline className="absolute inset-0 w-full h-full object-cover" />}
      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/30" />
      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 text-brand-ink text-[11px] font-bold">{SERVICE_LABEL[video.service]}</span>
      <span className="absolute top-3 right-3 px-2 py-1 rounded-full bg-black/55 backdrop-blur text-white text-[11px] font-semibold flex items-center gap-1 tabular-nums"><Clock size={11} /> {video.duration}</span>
      <span className="absolute inset-0 flex items-center justify-center">
        <span className={`w-14 h-14 rounded-full bg-brand-amber text-brand-ink flex items-center justify-center shadow-lift transition-all duration-300 ${preview ? 'opacity-0 scale-75' : 'group-hover:scale-110'}`}>
          <Play size={22} className="fill-current ml-0.5" />
        </span>
      </span>
      <span className="absolute inset-x-0 bottom-0 p-4">
        <span className="block font-display font-bold text-white text-lg leading-snug">{video.title}</span>
        <span className="block text-white/65 text-[13px] mt-1">{video.subtitle}</span>
      </span>
    </button>
  );
};

export default ServiceVideos;
