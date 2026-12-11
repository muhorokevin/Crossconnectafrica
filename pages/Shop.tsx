import React, { useEffect, useState } from 'react';
import { ArrowLeft, Banknote, ChevronRight, FileText, MessageCircle, Search, ShoppingCart, Store, X } from 'lucide-react';
import { PRODUCTS } from '../data/products';
import { Product } from '../types';
import Cart, { Line } from './shop/Cart';
import OrderResult from './shop/OrderResult';
import Stepper from './shop/Stepper';
import Visual from './shop/Visual';
import { Payments, getPayments, kes, readBag, saveBag, whatsapp } from './shop/api';

const HOME = '/safety-equipment';
const GROUPS = [
  { id: 'packs', title: 'Ready packs', photo: '/images/shop-extinguisher-group.jpg', has: (p: Product) => !!p.isBundle },
  { id: 'fire_safety', title: 'Fire safety', photo: '/images/shop-fire-extinguisher.jpg', has: (p: Product) => p.sectionId === 'fire_safety' && !p.isBundle },
  { id: 'first_aid', title: 'First aid', photo: '/images/first-aid-cpr.jpg', has: (p: Product) => p.sectionId === 'first_aid' && !p.isBundle },
  { id: 'tactical_hiking', title: 'Hiking and outdoors', photo: '/images/hike-mist.jpg', has: (p: Product) => p.sectionId === 'tactical_hiking' },
  { id: 'ministry_merch', title: 'Clothing and gifts', photo: '/images/group-photo.jpg', has: (p: Product) => p.sectionId === 'ministry_merch' }
];
const price = (p: Product) => Number(p.price);
const groupOf = (p: Product) => GROUPS.find(g => g.has(p)) ?? GROUPS[0];
const params = () => new URLSearchParams(window.location.search);
const here = () => ({ group: params().get('shop') || '', item: params().get('item') || '' });

const Shop: React.FC = () => {
  // What is on screen comes from the address, so the back button works and a product can be shared
  const [at, setAt] = useState(here);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('');
  const [sort, setSort] = useState('popular');
  const [bag, setBag] = useState(readBag);
  const [cartOpen, setCartOpen] = useState(false);
  const [payments, setPayments] = useState<Payments>('off');
  // Back from Paystack's payment page
  const [reference, setReference] = useState(() => params().get('reference'));
  // ?paytest=1 lets us try the payment with pretend money, without offering that to customers
  const [testing] = useState(() => params().get('paytest') === '1');
  const canPay = payments === 'live' || (payments === 'test' && testing);

  useEffect(() => { saveBag(bag); }, [bag]);
  useEffect(() => { getPayments().then(setPayments).catch(() => { /* paying later still works */ }); }, []);
  useEffect(() => { if (reference) window.history.replaceState({}, '', window.location.pathname); }, []); // eslint-disable-line
  useEffect(() => {
    const onPop = () => { setAt(here()); setCartOpen(false); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const href = (to: { group?: string; item?: string }) => HOME + (to.item ? `?item=${to.item}` : to.group ? `?shop=${to.group}` : '');
  const go = (to: { group?: string; item?: string }) => (e?: React.MouseEvent) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey)) return;
    e?.preventDefault();
    window.history.pushState({}, '', href(to));
    setAt({ group: to.group || '', item: to.item || '' });
    setQuery(''); setKind(''); setSort('popular');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const search = (text: string) => { if (item) go({})(); setQuery(text); };

  const lines: Line[] = bag.flatMap(b => { const product = PRODUCTS.find(p => p.id === b.id); return product ? [{ product, qty: b.qty }] : []; });
  const total = lines.reduce((n, l) => n + price(l.product) * l.qty, 0);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const qtyOf = (id: string) => bag.find(b => b.id === id)?.qty ?? 0;
  const setQty = (id: string, qty: number) => setBag(old => {
    const n = Math.min(50, qty);
    if (n < 1) return old.filter(b => b.id !== id);
    return old.some(b => b.id === id) ? old.map(b => (b.id === id ? { id, qty: n } : b)) : [...old, { id, qty: n }];
  });

  const item = PRODUCTS.find(p => p.id === at.item);
  const group = GROUPS.find(g => g.id === at.group);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  // A search looks through the whole shop, whichever section is open
  const pool = group && !words.length ? PRODUCTS.filter(group.has) : PRODUCTS;
  const kinds = group && group.id !== 'packs' && !words.length ? [...new Set(pool.map(p => p.category))] : [];
  const found = pool
    .filter(p => (!kinds.length || !kind || p.category === kind) && words.every(w => `${p.name} ${p.category} ${p.description} ${p.sku}`.toLowerCase().includes(w)))
    .sort((a, b) => (sort === 'low' ? price(a) - price(b) : sort === 'high' ? price(b) - price(a) : 0));

  useEffect(() => {
    if (!item) return;
    const before = document.title;
    document.title = `${item.name}, ${kes(price(item))} | Cross Connect Africa`;
    return () => { document.title = before; };
  }, [item]);

  const addButton = (p: Product, big = false) => (qtyOf(p.id)
    ? <Stepper full tall={big} name={p.name} qty={qtyOf(p.id)} onQty={n => setQty(p.id, n)} />
    : <button onClick={() => setQty(p.id, 1)} aria-label={`Add ${p.name} to cart`} className={`w-full rounded-full bg-brand-green text-white font-semibold hover:bg-brand-ink transition-colors ${big ? 'h-14 text-lg' : 'h-11'}`}>Add to cart</button>);

  const grid = (list: Product[]) => (
    <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
      {list.map(p => (
        <li key={p.id} className="bg-white rounded-2xl overflow-hidden ring-1 ring-brand-green/10 hover:shadow-soft transition-shadow flex flex-col">
          <a href={href({ item: p.id })} onClick={go({ item: p.id })} className="block group">
            <div className="aspect-[4/3] overflow-hidden"><Visual product={p} /></div>
            <div className="px-3 sm:px-4 pt-3">
              {p.stockStatus === 'Pre-Order' && <span className="inline-block mb-1 px-2 py-0.5 rounded bg-brand-sand text-sm font-semibold">Pre-order</span>}
              <p className="font-semibold leading-snug line-clamp-2 group-hover:underline underline-offset-2">{p.name}</p>
              <p className="mt-1 font-bold text-lg tabular-nums">{kes(price(p))}</p>
            </div>
          </a>
          <div className="p-3 sm:p-4 pt-3 mt-auto">{addButton(p)}</div>
        </li>
      ))}
    </ul>
  );

  const browsing = !item && !group && !words.length;
  const pill = 'h-11 px-5 rounded-full font-semibold whitespace-nowrap inline-flex items-center shrink-0';
  const on = 'bg-brand-green text-white', off = 'bg-white ring-1 ring-inset ring-brand-green/15';

  return (
    <div className="min-h-screen bg-brand-cream pt-20 pb-28 text-brand-green">
      {reference && /^shop-/.test(reference) && (
        <OrderResult reference={reference} onPaid={() => setBag([])} onClose={() => { if (bag.length) setCartOpen(true); setReference(null); }} />
      )}
      {cartOpen && (
        <Cart lines={lines} total={total} canPay={canPay} test={payments === 'test'} onQty={setQty} onClose={() => setCartOpen(false)}
          onOrdered={no => { saveBag([]); window.location.assign(`/order?no=${no}`); }} />
      )}

      {/* Search and cart, always in reach below the site menu */}
      <div className="sticky top-0 pt-[76px] -mt-[76px] z-30 bg-brand-cream/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex gap-3">
          <div className="relative flex-1">
            <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-green/50 pointer-events-none" />
            <input type="search" aria-label="Search the shop" placeholder="Search the shop" value={query} onChange={e => search(e.target.value)}
              className="w-full h-12 pl-12 pr-11 rounded-full bg-white ring-1 ring-brand-green/20 text-base outline-none focus-visible:ring-2 focus-visible:ring-brand-gold [&::-webkit-search-cancel-button]:hidden" />
            {query && <button onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 grid place-items-center"><X size={18} /></button>}
          </div>
          <button onClick={() => setCartOpen(true)} aria-label={`Open cart, ${count} ${count === 1 ? 'item' : 'items'}`} className="h-12 px-4 sm:px-5 rounded-full bg-brand-green text-white font-semibold inline-flex items-center gap-2.5 shrink-0 hover:bg-brand-ink">
            <ShoppingCart size={20} /> <span className="hidden sm:inline">Cart</span>
            {count > 0 && <span className="min-w-6 h-6 px-1.5 rounded-full bg-brand-amber text-brand-ink text-sm font-bold grid place-items-center tabular-nums">{count}</span>}
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {!browsing && (
          <nav aria-label="Shop sections" className="flex gap-2 overflow-x-auto py-2 -mx-4 px-4 sm:mx-0 sm:px-0 [scrollbar-width:none]">
            <a href={href({})} onClick={go({})} className={`${pill} ${off}`}>All</a>
            {GROUPS.map(g => {
              const current = !words.length && (item ? groupOf(item) : group) === g;
              return <a key={g.id} href={href({ group: g.id })} onClick={go({ group: g.id })} aria-current={current ? 'page' : undefined} className={`${pill} ${current ? on : off}`}>{g.title}</a>;
            })}
          </nav>
        )}

        {item ? (
          <article className="pt-2">
            <a href={href({ group: groupOf(item).id })} onClick={go({ group: groupOf(item).id })} className="inline-flex items-center gap-2 font-semibold hover:underline underline-offset-4 h-11"><ArrowLeft size={18} /> {groupOf(item).title}</a>
            <div className="mt-2 grid md:grid-cols-2 gap-6 lg:gap-12 items-start">
              <div className="aspect-[4/3] md:aspect-square w-full rounded-3xl overflow-hidden bg-white ring-1 ring-brand-green/10"><Visual key={item.id} product={item} icon={110} lazy={false} /></div>
              <div>
                <h1 className="font-display font-bold text-3xl sm:text-4xl leading-tight">{item.name}</h1>
                <p className="mt-3 font-display font-bold text-3xl tabular-nums">{kes(price(item))}</p>
                {item.stockStatus === 'Pre-Order' && <p className="mt-2 font-semibold">Pre-order. We confirm the model and the date with you first.</p>}
                <p className="mt-4 text-lg leading-relaxed text-brand-green/85">{item.description}</p>
                <div className="mt-6 grid sm:grid-cols-2 gap-3 max-w-lg">
                  {addButton(item, true)}
                  <button onClick={() => { if (!qtyOf(item.id)) setQty(item.id, 1); setCartOpen(true); }} className="h-14 rounded-full bg-brand-amber text-brand-ink font-bold text-lg hover:bg-brand-gold transition-colors">Buy now</button>
                </div>
                <a href={whatsapp(`Hello Cross Connect Africa. I have a question about the ${item.name} (${kes(price(item))}).`)} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 h-11 font-semibold hover:underline underline-offset-4"><MessageCircle size={19} /> Ask about this on WhatsApp</a>
                {!!item.specs?.length && (
                  <section className="mt-6 border-t border-brand-green/15 pt-5">
                    <h2 className="font-display font-bold text-xl">{item.isBundle ? 'What is in the pack' : 'Details'}</h2>
                    <ul className="mt-3 space-y-2 list-disc pl-5 text-brand-green/85">{item.specs.map(s => <li key={s}>{s}</li>)}</ul>
                  </section>
                )}
                <p className="mt-6 border-t border-brand-green/15 pt-5 text-brand-green/75">Pick up free at Valley View Office Park, Nairobi, or we deliver anywhere in Kenya at cost. eTIMS invoice on request.</p>
              </div>
            </div>
            <section className="mt-16">
              <h2 className="font-display font-bold text-2xl sm:text-3xl mb-5">You may also need</h2>
              {grid(PRODUCTS.filter(p => p.id !== item.id && groupOf(p) === groupOf(item)).slice(0, 4))}
            </section>
          </article>
        ) : browsing ? (
          <>
            <section className="mt-2 rounded-[28px] overflow-hidden bg-brand-green text-white grid md:grid-cols-2">
              <div className="p-7 sm:p-10 lg:p-12 self-center">
                <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl leading-[1.03]">Fire safety and first aid, ready to use.</h1>
                <p className="mt-4 text-lg text-white/85 max-w-md">Extinguishers, kits and complete packs for homes, offices, schools and churches across Kenya.</p>
                <a href={href({ group: 'packs' })} onClick={go({ group: 'packs' })} className="mt-7 inline-flex items-center h-14 px-8 rounded-full bg-brand-amber text-brand-ink font-bold text-lg hover:bg-white transition-colors">Shop ready packs</a>
              </div>
              <div className="relative h-48 md:h-auto"><img src="/images/equipment-extinguishers.jpg" alt="Powder, foam, water and CO2 fire extinguishers" className="absolute inset-0 w-full h-full object-cover" /></div>
            </section>

            <ul className="mt-5 grid sm:grid-cols-3 gap-x-6 gap-y-1 text-brand-green/85">
              {([[Banknote, payments === 'live' ? 'Pay with M-Pesa or card' : 'Order now, pay by M-Pesa after'], [Store, 'Pick up free in Nairobi, or we deliver'], [FileText, 'Receipt and eTIMS invoice']] as const).map(([I, t]) => (
                <li key={t} className="flex items-center gap-2.5 py-1"><I size={20} className="shrink-0 text-brand-gold" /> {t}</li>
              ))}
            </ul>

            <section className="mt-8">
              <h2 className="sr-only">Shop by section</h2>
              <ul className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
                {GROUPS.map((g, i) => (
                  <li key={g.id} className={i === 0 ? 'col-span-2 md:col-span-1' : ''}>
                    <a href={href({ group: g.id })} onClick={go({ group: g.id })} className={`group relative block overflow-hidden rounded-2xl ${i === 0 ? 'aspect-[2/1] md:aspect-[4/5]' : 'aspect-square md:aspect-[4/5]'}`}>
                      <img src={g.photo} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      <span className="absolute inset-0 bg-gradient-to-t from-brand-ink/85 via-brand-ink/10 to-transparent" />
                      <span className="absolute left-4 right-3 bottom-4 text-white font-display font-bold text-xl leading-tight">{g.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            {GROUPS.map(g => {
              const all = PRODUCTS.filter(g.has);
              return (
                <section key={g.id} className="mt-14">
                  <div className="flex items-baseline justify-between gap-4 mb-5">
                    <h2 className="font-display font-bold text-2xl sm:text-4xl">{g.title}</h2>
                    <a href={href({ group: g.id })} onClick={go({ group: g.id })} className="inline-flex items-center h-11 font-semibold whitespace-nowrap hover:underline underline-offset-4">See all {all.length} <ChevronRight size={18} /></a>
                  </div>
                  {grid(all.slice(0, 4))}
                </section>
              );
            })}
          </>
        ) : (
          <>
            <div className="mt-3 mb-5 flex flex-wrap items-end justify-between gap-4">
              <h1 className="font-display font-bold text-3xl sm:text-5xl">{words.length ? `Results for “${query.trim()}”` : group!.title}</h1>
              <div className="flex flex-wrap gap-2">
                {kinds.length > 1 && (
                  <select aria-label="Type" value={kind} onChange={e => setKind(e.target.value)} className="h-11 px-4 rounded-full bg-white ring-1 ring-brand-green/20 font-semibold max-w-full">
                    <option value="">All types</option>{kinds.map(k => <option key={k}>{k}</option>)}
                  </select>
                )}
                <select aria-label="Sort" value={sort} onChange={e => setSort(e.target.value)} className="h-11 px-4 rounded-full bg-white ring-1 ring-brand-green/20 font-semibold">
                  <option value="popular">Recommended</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option>
                </select>
              </div>
            </div>
            {found.length ? grid(found) : (
              <div className="py-14 text-center">
                <p className="text-xl">We found nothing for “{query.trim()}”.</p>
                <a href={whatsapp(`Hello Cross Connect Africa. Do you have: ${query.trim()}?`)} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 h-12 px-6 rounded-full bg-brand-green text-white font-semibold"><MessageCircle size={19} /> Ask us on WhatsApp</a>
              </div>
            )}
          </>
        )}

        <section className="mt-16 rounded-[28px] bg-white ring-1 ring-brand-green/10 p-7 sm:p-10 flex flex-wrap items-center justify-between gap-6">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl">Buying for a company or school?</h2>
            <p className="mt-2 text-lg text-brand-green/80">Tell us what you need and we will send a quote.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={whatsapp('Hello Cross Connect Africa. I would like a quote for a bulk order.')} target="_blank" rel="noopener noreferrer" className="h-12 px-6 rounded-full bg-brand-green text-white font-semibold inline-flex items-center gap-2"><MessageCircle size={19} /> Ask for a quote</a>
            <a href="/order" className="h-12 px-6 rounded-full ring-1 ring-brand-green/25 font-semibold inline-flex items-center">Find my order</a>
          </div>
        </section>
      </div>

      {/* On phones the total stays at the bottom of the screen */}
      {count > 0 && !cartOpen && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 p-3 bg-brand-cream/95 backdrop-blur border-t border-brand-green/10">
          <button onClick={() => setCartOpen(true)} className="w-full h-14 px-5 rounded-full bg-brand-amber text-brand-ink font-bold text-lg flex items-center justify-between">
            <span>View cart ({count})</span><span className="tabular-nums">{kes(total)}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default Shop;
