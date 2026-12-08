import React from 'react';
import { Printer, Download, MessageCircle } from 'lucide-react';

// Shared layout for terms, waiver, consent form and privacy policy: readable on screen,
// clean when printed (nav, footer and buttons are hidden by the print styles).
interface Props {
  eyebrow: string;
  title: string;
  updated: string;
  intro?: React.ReactNode;
  pdfHref?: string;
  sendNote?: string; // shown for forms that need to be signed and sent back
  children: React.ReactNode;
}

const LegalPage: React.FC<Props> = ({ eyebrow, title, updated, intro, pdfHref, sendNote, children }) => (
  <div className="min-h-screen bg-brand-cream pt-28 md:pt-36 pb-20 print:pt-0 print:pb-0 print:bg-white">
    <div className="max-w-4xl mx-auto px-4 sm:px-6">
      <header className="mb-8 print:mb-4">
        <p className="eyebrow text-brand-gold print:hidden">{eyebrow}</p>
        <h1 className="font-display font-bold text-brand-green text-4xl md:text-5xl leading-[1.05] mt-3 print:text-3xl print:mt-0">{title}</h1>
        <p className="text-sm text-brand-green/55 mt-3">Cross Connect Africa Ltd · Valley View Office Park, B1 Office 1, Nairobi · Last updated {updated}</p>
        {intro && <div className="text-lg text-brand-green/70 mt-5 leading-relaxed print:text-sm">{intro}</div>}
        <div className="flex flex-wrap gap-2 mt-6 print:hidden">
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-brand-green text-white text-sm font-semibold hover:bg-brand-ink">
            <Printer size={16} /> Print
          </button>
          {pdfHref && (
            <a href={pdfHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white ring-1 ring-brand-green/15 text-brand-green text-sm font-semibold hover:ring-brand-green/40">
              <Download size={16} /> Open PDF
            </a>
          )}
        </div>
        {sendNote && (
          <p className="mt-5 flex gap-2 text-sm text-brand-green/80 bg-brand-amber/15 rounded-2xl p-4 print:hidden">
            <MessageCircle size={18} className="text-brand-gold shrink-0 mt-0.5" /> {sendNote}
          </p>
        )}
      </header>

      <article className="legal rounded-[28px] bg-white shadow-soft p-6 sm:p-10 print:shadow-none print:p-0 print:rounded-none text-brand-green/80 leading-relaxed space-y-8 print:space-y-4 print:text-[11px]">
        {children}
      </article>
    </div>
  </div>
);

export const Section: React.FC<{ n?: number; title: string; children: React.ReactNode }> = ({ n, title, children }) => (
  <section className="break-inside-avoid-page">
    <h2 className="font-display font-bold text-brand-green text-xl md:text-2xl mb-3 print:text-base print:mb-1">{n ? `${n}. ` : ''}{title}</h2>
    <div className="space-y-3 print:space-y-1">{children}</div>
  </section>
);

export const Bullets: React.FC<{ items: React.ReactNode[] }> = ({ items }) => (
  <ul className="list-disc pl-5 space-y-1.5 print:space-y-0.5">
    {items.map((it, i) => <li key={i}>{it}</li>)}
  </ul>
);

// A labelled blank line to fill in by hand on the printed form
export const FillLine: React.FC<{ label: string; wide?: boolean }> = ({ label, wide }) => (
  <div className={wide ? 'sm:col-span-2' : ''}>
    <div className="border-b border-brand-green/40 h-8 print:h-6" />
    <p className="text-xs text-brand-green/55 mt-1">{label}</p>
  </div>
);

export const CheckLine: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="flex gap-3 items-start"><span className="mt-1 w-4 h-4 shrink-0 border border-brand-green/60 rounded-sm" />{children}</p>
);

export default LegalPage;
