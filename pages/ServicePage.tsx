import React from 'react';
import { ArrowUpRight, ArrowRight, MessageCircle, CheckCircle2, ChevronDown, Phone, MapPin } from 'lucide-react';
import { ViewState } from '../types';
import { BookingContextData } from '../App';
import { CATEGORIES } from '../data/programs';
import { SERVICE_PAGES, ServicePageData } from '../data/services';
import ServiceVideos from '../components/ServiceVideos';

interface Props {
  service: ServicePageData;
  setView: (view: ViewState) => void;
  openService: (slug: string) => void;
  onNavigateToBooking: (data: BookingContextData) => void;
}

const WHATSAPP = 'https://wa.me/254710974670?text=';

const ServicePage: React.FC<Props> = ({ service, setView, onNavigateToBooking }) => {
  const program = CATEGORIES.flatMap(c => c.programs).find(p => p.id === service.programId);
  const book = () => (program ? onNavigateToBooking({ program }) : setView(ViewState.CALCULATOR));
  const whatsapp = WHATSAPP + encodeURIComponent(`Hello Cross Connect Africa, I would like to ask about ${service.name.toLowerCase()}.`);
  const others = SERVICE_PAGES.filter(s => s.slug !== service.slug);

  return (
    <div className="bg-brand-cream">
      {/* HERO */}
      <section className="p-2 sm:p-3">
        <div className="relative min-h-[82svh] rounded-[28px] sm:rounded-[36px] overflow-hidden bg-brand-ink flex flex-col justify-end">
          <img src={service.image} alt={service.h1} className="settle absolute inset-0 w-full h-full object-cover" fetchPriority="high" />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-ink via-brand-ink/60 to-brand-ink/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-ink/75 via-transparent to-transparent" />
          <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-32 pb-10 md:pb-14">
            <nav aria-label="Breadcrumb" className="rise text-sm text-white/60 mb-5">
              <a href="/" className="hover:text-white">Home</a>
              <span className="mx-2">/</span>
              <span className="text-white/90">{service.name}</span>
            </nav>
            <p className="rise eyebrow text-brand-amber" style={{ animationDelay: '.1s' }}>{service.eyebrow}</p>
            <h1 className="rise font-display font-bold text-white text-[clamp(2.4rem,5.4vw,4.8rem)] leading-[1] mt-5 max-w-4xl" style={{ animationDelay: '.2s' }}>{service.h1}</h1>
            <p className="rise text-white/80 text-lg max-w-2xl mt-6 leading-relaxed" style={{ animationDelay: '.3s' }}>{service.intro}</p>
            <div className="rise flex flex-col sm:flex-row gap-3 mt-8" style={{ animationDelay: '.4s' }}>
              <button onClick={book} className="group inline-flex items-center justify-between sm:justify-center gap-3 h-14 pl-7 pr-2 rounded-full bg-brand-amber text-brand-ink font-semibold hover:bg-white transition-colors">
                Get your price
                <span className="w-10 h-10 rounded-full bg-brand-ink text-brand-amber flex items-center justify-center transition-transform group-hover:rotate-45"><ArrowUpRight size={18} /></span>
              </button>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 h-14 px-7 rounded-full bg-white/10 backdrop-blur-md ring-1 ring-white/25 text-white font-semibold hover:bg-white/20 transition-colors">
                <MessageCircle size={18} /> WhatsApp us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* DETAILS */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        <div className="lg:col-span-7 reveal">
          <p className="eyebrow text-brand-gold">What you get</p>
          <h2 className="font-display font-bold text-brand-green text-3xl md:text-5xl leading-[1.05] mt-4">What's included</h2>
          <ul className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {service.included.map(item => (
              <li key={item} className="flex gap-3 p-4 rounded-2xl bg-white shadow-soft text-brand-green leading-snug">
                <CheckCircle2 size={20} className="text-brand-gold shrink-0 mt-0.5" /> {item}
              </li>
            ))}
          </ul>
          <h3 className="font-display font-bold text-brand-green text-2xl mt-12">Who it's for</h3>
          <ul className="flex flex-wrap gap-2 mt-4">
            {service.forWho.map(w => <li key={w} className="px-4 py-2.5 rounded-full bg-brand-sand text-brand-green text-[15px] font-medium">{w}</li>)}
          </ul>
        </div>

        <aside className="lg:col-span-5 reveal">
          <div className="rounded-[28px] bg-brand-ink text-white p-7 md:p-8 lg:sticky lg:top-24">
            <p className="text-sm text-white/55">Price</p>
            <p className="font-display font-bold text-xl md:text-2xl leading-snug mt-2 text-brand-amber">{service.priceLine}</p>
            <p className="text-white/60 text-sm mt-3">2026 rate card prices in Kenya shillings. A 50% deposit secures your date.</p>
            <button onClick={book} className="mt-6 w-full h-13 py-3.5 rounded-full bg-brand-amber text-brand-ink font-semibold flex items-center justify-center gap-2 hover:bg-white transition-colors">
              See your exact price <ArrowRight size={17} />
            </button>
            <a href="tel:+254710974670" className="mt-2 w-full py-3.5 rounded-full bg-white/10 hover:bg-white/15 font-semibold flex items-center justify-center gap-2">
              <Phone size={16} /> Call 0710 974 670
            </a>
            <p className="flex gap-2 text-sm text-white/55 mt-6"><MapPin size={16} className="text-brand-amber shrink-0 mt-0.5" /> Based at Valley View Office Park, Nairobi. We come to you anywhere in Kenya.</p>
          </div>
        </aside>
      </section>

      {/* PHOTOS */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-16 md:pb-24">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          {service.photos.map((src, i) => (
            <div key={src} className={`reveal rounded-[24px] overflow-hidden bg-brand-sand aspect-[4/3] ${i === 0 ? 'col-span-2 md:col-span-1' : ''}`}>
              <img src={src} alt={`${service.name} by Cross Connect Africa`} loading="lazy" className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
            </div>
          ))}
        </div>
      </section>

      {/* VIDEOS for this service */}
      {service.videoService && (
        <div className="mb-16 md:mb-24">
          <ServiceVideos only={service.videoService} heading={`${service.name} in action`} onBook={() => book()} />
        </div>
      )}

      {/* FAQ */}
      <section className="max-w-4xl mx-auto px-5 sm:px-8 pb-16 md:pb-24">
        <p className="eyebrow text-brand-gold">Questions</p>
        <h2 className="font-display font-bold text-brand-green text-3xl md:text-5xl leading-[1.05] mt-4">Frequently asked questions</h2>
        <div className="mt-8 space-y-3">
          {service.faqs.map((f, i) => (
            <details key={f.q} open={i === 0} className="group rounded-2xl bg-white shadow-soft">
              <summary className="list-none cursor-pointer flex items-center justify-between gap-4 p-5 md:p-6 font-semibold text-brand-green text-lg">
                {f.q}
                <ChevronDown size={20} className="shrink-0 text-brand-green/40 transition-transform group-open:rotate-180" />
              </summary>
              <p className="px-5 md:px-6 pb-6 -mt-1 text-brand-green/70 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* OTHER SERVICES (internal links help Google find every page) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-20">
        <h2 className="font-display font-bold text-brand-green text-2xl md:text-3xl">Our other services</h2>
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {others.map(s => (
            <a key={s.slug} href={`/${s.slug}`} className="group flex items-center gap-3 p-3 rounded-2xl bg-white shadow-soft hover:shadow-lift transition-shadow">
              <img src={s.image} alt="" loading="lazy" className="w-14 h-14 rounded-xl object-cover shrink-0" />
              <span className="font-semibold text-brand-green leading-snug flex-1">{s.name}</span>
              <ArrowRight size={16} className="text-brand-gold shrink-0 transition-transform group-hover:translate-x-1" />
            </a>
          ))}
          <a href="/safety-equipment" className="group flex items-center gap-3 p-3 rounded-2xl bg-white shadow-soft hover:shadow-lift transition-shadow">
            <img src="/images/equipment-extinguishers.jpg" alt="" loading="lazy" className="w-14 h-14 rounded-xl object-cover shrink-0" />
            <span className="font-semibold text-brand-green leading-snug flex-1">Safety equipment</span>
            <ArrowRight size={16} className="text-brand-gold shrink-0 transition-transform group-hover:translate-x-1" />
          </a>
        </div>
      </section>
    </div>
  );
};

export default ServicePage;
