import React, { useState, useMemo, useEffect } from 'react';
import { 
  ShoppingBag, X, Plus, Minus, MessageCircle, ChevronRight, Search, Heart, 
  ShieldCheck, Tag, Ticket, ArrowRight, ShoppingCart, Award, Flame, 
  Compass, Shirt, Package, CheckCircle2, FileText, Phone, Truck, 
  ExternalLink, Sparkles, Filter, SlidersHorizontal, Info, ShieldAlert,
  HelpCircle, Check, House, Car, Layers, Wind, Megaphone, BriefcaseMedical,
  Droplet, HeartPulse, Bone, Bandage, BedSingle, Backpack, Flashlight,
  GlassWater, Wrench, Tent, Footprints, Sun, FireExtinguisher, Cross
} from 'lucide-react';
import { Product, ShopSectionId } from '../types';
import { KRA_PIN } from '../lib/company';
import { PRODUCTS } from '../data/products';
import Checkout from './shop/Checkout';
import OrderResult from './shop/OrderResult';
import { Payments, getPayments, readBag, saveBag } from './shop/api';

interface SectionConfig {
  id: ShopSectionId;
  title: string;
  shortTitle: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  tagline: string;
  complianceNote: string;
  badge: string;
}

const SECTIONS: SectionConfig[] = [
  {
    id: 'fire_safety',
    title: 'Fire & Safety Equipment',
    shortTitle: 'Fire & Safety',
    icon: Flame,
    tagline: 'Statutory DOSHS-Compliant Workplace & Event Fire Suppression Gear',
    complianceNote: 'Meets Kenya OSHA 2007 & DOSHS statutory standards for workplaces, commercial buildings, schools, and outdoor gatherings.',
    badge: 'DOSHS & KEBS Standard'
  },
  {
    id: 'first_aid',
    title: 'First Aid & Trauma Equipment',
    shortTitle: 'First Aid',
    icon: ShieldCheck,
    tagline: 'Accredited Medical Trauma Kits, Clinical Splints & Emergency Resuscitation',
    complianceNote: 'Assembled to Kenyan Red Cross & Directorate of Occupational Safety & Health Services (DOSHS) statutory requirements.',
    badge: 'Medical Grade'
  },
  {
    id: 'tactical_hiking',
    title: 'Hiking & Tactical Equipment',
    shortTitle: 'Hiking & Tactical',
    icon: Compass,
    tagline: 'Expedition-Grade Field Hardware, Navigation & Wilderness Survival Essentials',
    complianceNote: 'Rigorously field-tested across Mount Kenya, the Aberdare Range, and extreme wilderness expeditions by Cross Connect guides.',
    badge: 'Field-Tested Standard'
  },
  {
    id: 'ministry_merch',
    title: 'Ministry Apparel & Merchandise',
    shortTitle: 'Ministry & Merch',
    icon: Shirt,
    tagline: 'Ethical Mission Wear, Scripture Field Journals & CSR Fellowship Essentials',
    complianceNote: '100% of merchandise proceeds directly fund Cross Connect Africa monthly CSR outreaches, children’s homes, and youth mentorship.',
    badge: '100% Impact Proceeds'
  }
];

// Products without a real photo of the item get an icon tile instead of an unrelated stock picture
const PRODUCT_ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>> = {
  'pack-small-office': Package,
  'pack-school-church': Package,
  'pack-home-safety': House,
  'pack-vehicle-safety': Car,
  'fire-blanket-12': Layers,
  'fire-blanket-18': Layers,
  'fire-smoke-hood': Wind,
  'fire-drill-megaphone': Megaphone,
  'fa-trauma-bag-stocked': BriefcaseMedical,
  'fa-cat-tourniquet': Droplet,
  'fa-cpr-pocket-mask': HeartPulse,
  'fa-splint-flexible': Bone,
  'fa-burn-kit-large': Bandage,
  'fa-folding-stretcher': BedSingle,
  'tac-rucksack-65': Backpack,
  'tac-headlamp-1200': Flashlight,
  'tac-compass-prismatic': Compass,
  'tac-water-filter': GlassWater,
  'tac-multitool-18': Wrench,
  'tac-bivy-sack': Tent,
  'tac-trail-gaiters': Footprints,
  'merch-tshirt-fia': Shirt,
  'merch-hoodie-scg': Shirt,
  'merch-polo-facilitator': Shirt,
  'merch-bucket-hat': Sun
};
const SECTION_ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>> = {
  fire_safety: FireExtinguisher,
  first_aid: Cross,
  tactical_hiking: Compass,
  ministry_merch: Shirt
};

const ProductVisual: React.FC<{ product: Product; className?: string; iconSize?: number; lazy?: boolean }> = ({ product, className = '', iconSize = 56, lazy }) => {
  const [failed, setFailed] = useState(false);
  if (product.image && !failed) {
    return <img src={product.image} alt={product.name} loading={lazy ? 'lazy' : undefined} onError={() => setFailed(true)} className={`w-full h-full object-cover ${className}`} />;
  }
  const Icon = PRODUCT_ICONS[product.id] || SECTION_ICONS[product.sectionId || ''] || Package;
  return (
    <div role="img" aria-label={product.name} className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-sand to-brand-stone">
      <span className="rounded-full bg-white/80 shadow-soft flex items-center justify-center text-brand-green" style={{ width: iconSize * 2, height: iconSize * 2 }}>
        <Icon size={iconSize} strokeWidth={1.5} />
      </span>
    </div>
  );
};

interface CartItem extends Product {
  quantity: number;
}

const Shop: React.FC = () => {
  const [activeSection, setActiveSection] = useState<ShopSectionId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => readBag().flatMap(b => {
    const p = PRODUCTS.find(x => x.id === b.id);
    return p ? [{ ...p, quantity: b.qty }] : [];
  }));
  const [checkingOut, setCheckingOut] = useState(false);
  const [payments, setPayments] = useState<Payments>('off');
  // Back from Paystack's payment page
  const [reference, setReference] = useState(() => new URLSearchParams(window.location.search).get('reference'));
  // ?paytest=1 lets us try the payment with pretend money, without offering that to customers
  const [testing] = useState(() => new URLSearchParams(window.location.search).get('paytest') === '1');
  const canPay = payments === 'live' || (payments === 'test' && testing);
  useEffect(() => { saveBag(cart.map(i => ({ id: i.id, qty: i.quantity }))); }, [cart]);
  useEffect(() => { getPayments().then(setPayments).catch(() => { /* WhatsApp ordering still works */ }); }, []);
  useEffect(() => { if (reference) window.history.replaceState({}, '', window.location.pathname); }, []); // eslint-disable-line
  useEffect(() => { if (cart.length === 0) setCheckingOut(false); }, [cart.length]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickAddedToast, setQuickAddedToast] = useState<string | null>(null);


  const formatPrice = (price: string) => `KES ${parseInt(price).toLocaleString()}`;

  // Filtered products
  const filteredProducts = useMemo(() => {
    return PRODUCTS.filter(p => {
      const matchesSection = activeSection === 'all' || p.sectionId === activeSection;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        p.name.toLowerCase().includes(q) || 
        p.description.toLowerCase().includes(q) || 
        p.category.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.specs && p.specs.some(s => s.toLowerCase().includes(q)));
      return matchesSection && matchesSearch;
    });
  }, [activeSection, searchQuery]);

  // Section item counts
  const sectionCounts = useMemo(() => {
    const counts: Record<string, number> = { all: PRODUCTS.length };
    SECTIONS.forEach(s => {
      counts[s.id] = PRODUCTS.filter(p => p.sectionId === s.id).length;
    });
    return counts;
  }, []);

  const addToCart = (product: Product, quantity = 1) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: Math.min(50, item.quantity + quantity) } : item);
      }
      return [...prev, { ...product, quantity }];
    });
    setQuickAddedToast(product.name);
    setTimeout(() => setQuickAddedToast(null), 2500);
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = item.quantity + delta;
        return newQty > 0 && newQty <= 50 ? { ...item, quantity: newQty } : item;
      }
      return item;
    }));
  };

  const cartTotal = cart.reduce((sum, item) => sum + (parseInt(item.price) * item.quantity), 0);
  const totalCartCount = cart.reduce((a, b) => a + b.quantity, 0);

  const handleWhatsAppCheckout = () => {
    if (cart.length === 0) return;
    let message = `*CROSS CONNECT AFRICA — STORE ORDER / QUOTATION REQUEST*\n`;
    message += `--------------------------------------------------\n`;
    cart.forEach(item => {
      message += `• ${item.quantity}x [${item.sku || 'SKU'}] ${item.name} — KES ${(parseInt(item.price) * item.quantity).toLocaleString()}\n`;
    });
    message += `--------------------------------------------------\n`;
    message += `*ORDER TOTAL: KES ${cartTotal.toLocaleString()}*\n\n`;
    message += `Delivery Location: [Please advise delivery address / town]\n`;
    message += `Organization / Name: [Your Name or Company]\n`;
    message += `Need Official Proforma Invoice? [Yes / No]\n`;
    
    window.open(`https://wa.me/254710974670?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleSingleItemInquiry = (product: Product) => {
    const message = `*EQUIPMENT INQUIRY — CROSS CONNECT AFRICA*\n` +
      `Product: ${product.name} (${product.sku || 'N/A'})\n` +
      `Price: KES ${parseInt(product.price).toLocaleString()}\n` +
      `Category: ${product.category}\n` +
      `Please provide stock availability and dispatch time to my location.`;
    window.open(`https://wa.me/254710974670?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleBulkRFQ = (sectionTitle?: string) => {
    const message = `*BULK INSTITUTIONAL PROCUREMENT REQUEST*\n` +
      `Category: ${sectionTitle || 'General Equipment & Safety Supplies'}\n` +
      `Organization / Institution:\n` +
      `Estimated Quantities Required:\n` +
      `Please furnish our procurement department with an official stamped Proforma Invoice and KRA PIN details.`;
    window.open(`https://wa.me/254710974670?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-brand-cream pt-28 md:pt-36 pb-32 text-brand-green selection:bg-brand-gold selection:text-brand-green">
      
      {reference && /^shop-/.test(reference) && (
        <OrderResult reference={reference} onPaid={() => setCart([])} onClose={() => { if (cart.length) setIsCartOpen(true); setReference(null); }} />
      )}

      {/* QUICK ADD TOAST NOTIFICATION */}
      {quickAddedToast && (
        <div className="fixed bottom-44 right-6 z-50 bg-brand-green text-brand-cream border border-brand-gold/40 shadow-2xl px-5 py-3 rounded-xl flex items-center gap-3 animate-fade-in text-xs font-semibold">
          <div className="w-6 h-6 rounded-full bg-brand-gold text-brand-green flex items-center justify-center font-bold">
            <Check size={14} />
          </div>
          <span>Added <strong>{quickAddedToast}</strong> to your bag!</span>
        </div>
      )}

      {/* FLOATING BAG BUTTON */}
      <button 
        onClick={() => setIsCartOpen(true)}
        aria-label="View Mission Bag"
        className="fixed bottom-24 right-6 z-40 bg-brand-green text-brand-gold p-4 md:p-5 rounded-2xl shadow-2xl hover:scale-105 active:scale-95 transition-all flex items-center gap-3 border border-brand-gold/40 group"
      >
        <ShoppingBag size={22} className="group-hover:rotate-6 transition-transform" />
        <span className="hidden sm:inline text-xs font-bold uppercase tracking-widest text-brand-cream">
          Mission Bag
        </span>
        {totalCartCount > 0 && (
          <span className="bg-brand-gold text-brand-green text-xs font-bold h-6 min-w-6 px-1.5 rounded-full flex items-center justify-center font-mono shadow-sm">
            {totalCartCount}
          </span>
        )}
      </button>

      {/* 1. CINEMATIC HERO HEADER */}
      <section className="relative bg-brand-green text-brand-cream py-14 md:py-18 px-6 overflow-hidden border-b border-brand-gold/20 mb-8">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#d4af37_1px,transparent_1px)] [background-size:24px_24px]"></div>
        
        <div className="max-w-6xl mx-auto text-center relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 text-brand-gold text-xs md:text-xs font-bold uppercase tracking-[0.4em]">
            <Sparkles size={14} className="text-brand-gold" />
            Field-Grade Equipment & Mission Procurement
          </div>
          
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-serif font-bold tracking-tight text-white leading-tight">
            Cross Connect <span className="text-brand-gold italic font-light">Supply & Provisioning.</span>
          </h1>
          
          <p className="text-gray-300 text-sm md:text-base max-w-3xl mx-auto font-serif italic leading-relaxed">
            Statutory DOSHS-certified fire suppression hardware, clinical first responder trauma modules, alpine-tested tactical trekking gear, and ethically crafted ministry fellowship merchandise.
          </p>

          {/* Quick Metrics */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs text-brand-cream/80 font-medium">
            <div className="flex items-center gap-2">
              <span className="font-serif font-bold text-base text-brand-gold">38+</span>
              <span className="text-[13px] uppercase tracking-wider text-gray-300">Cataloged SKUs</span>
            </div>
            <span className="text-white/20 hidden sm:inline">·</span>
            <div className="flex items-center gap-2">
              <span className="font-serif font-bold text-base text-brand-gold">DOSHS</span>
              <span className="text-[13px] uppercase tracking-wider text-gray-300">Statutory Compliant</span>
            </div>
            <span className="text-white/20 hidden sm:inline">·</span>
            <div className="flex items-center gap-2">
              <span className="font-serif font-bold text-base text-brand-gold">24h</span>
              <span className="text-[13px] uppercase tracking-wider text-gray-300">Nairobi Dispatch</span>
            </div>
            <span className="text-white/20 hidden sm:inline">·</span>
            <div className="flex items-center gap-2">
              <span className="font-serif font-bold text-base text-brand-gold">100%</span>
              <span className="text-[13px] uppercase tracking-wider text-gray-300">CSR Margin Reinvestment</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SECTION TABS & SEARCH BAR */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        
        {/* SECTION SELECTION GRID (4 Clean Categorized Cards) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6">
          {SECTIONS.map(sec => {
            const Icon = sec.icon;
            const isSelected = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                onClick={() => setActiveSection(isSelected ? 'all' : sec.id)}
                className={`p-4 md:p-5 rounded-2xl text-left transition-all border flex flex-col justify-between relative group ${
                  isSelected 
                    ? 'bg-brand-green text-brand-cream border-brand-gold shadow-lg ring-2 ring-brand-gold/40' 
                    : 'bg-white text-brand-green border-brand-green/10 hover:border-brand-gold/60 hover:shadow-md'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-2.5 rounded-xl ${isSelected ? 'bg-brand-gold text-brand-green' : 'bg-brand-cream text-brand-green group-hover:bg-brand-gold/20'}`}>
                    <Icon size={20} />
                  </div>
                  <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                    isSelected ? 'bg-black/30 text-brand-gold' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {sectionCounts[sec.id]} Items
                  </span>
                </div>
                <div>
                  <h3 className={`font-serif font-bold text-sm md:text-base leading-tight mb-1 ${isSelected ? 'text-brand-gold' : 'text-brand-green'}`}>
                    {sec.shortTitle}
                  </h3>
                  <p className={`text-[13px] line-clamp-1 ${isSelected ? 'text-gray-300' : 'text-gray-500'}`}>
                    {sec.badge}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* SEARCH & FILTER CONTROLS BAR */}
        <div className="bg-white rounded-2xl p-3 md:p-4 shadow-sm border border-brand-green/10 flex flex-col md:flex-row items-center justify-between gap-3 mb-8">
          
          {/* Quick Tab Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
            <button
              onClick={() => setActiveSection('all')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                activeSection === 'all'
                  ? 'bg-brand-green text-brand-gold font-bold shadow-xs'
                  : 'text-gray-600 hover:text-brand-green hover:bg-brand-cream'
              }`}
            >
              All Provisions ({sectionCounts.all})
            </button>
            {SECTIONS.map(s => (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  activeSection === s.id
                    ? 'bg-brand-green text-brand-gold font-bold shadow-xs'
                    : 'text-gray-600 hover:text-brand-green hover:bg-brand-cream'
                }`}
              >
                {s.shortTitle}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search by equipment, spec, or SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 bg-brand-cream/60 border border-brand-green/15 rounded-xl text-xs text-brand-green placeholder:text-gray-400 focus:outline-none focus:border-brand-gold transition-colors font-medium"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-brand-green"
              >
                <X size={14} />
              </button>
            )}
          </div>

        </div>

      </div>

      {/* 3. STRUCTURED SECTION RENDERING */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-16">
        
        {/* If user is filtering by a specific section OR seeing all */}
        {SECTIONS.filter(s => activeSection === 'all' || activeSection === s.id).map(section => {
          const sectionItems = filteredProducts.filter(p => p.sectionId === section.id);
          const SectionIcon = section.icon;

          if (sectionItems.length === 0) return null;

          return (
            <section key={section.id} id={section.id} className="space-y-6 scroll-mt-36">
              
              {/* SECTION HEADER BANNER */}
              <div className="bg-white rounded-2xl p-6 md:p-8 border border-brand-green/10 shadow-sm relative overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-3xl">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-brand-green text-brand-gold rounded-lg inline-flex">
                      <SectionIcon size={18} />
                    </span>
                    <span className="text-xs font-bold uppercase tracking-[0.3em] text-brand-gold">
                      Section {SECTIONS.findIndex(s => s.id === section.id) + 1} • {section.badge}
                    </span>
                  </div>
                  <h2 className="text-2xl md:text-3xl font-serif font-bold text-brand-green tracking-tight">
                    {section.title}
                  </h2>
                  <p className="text-xs md:text-sm text-gray-600 font-serif italic">
                    {section.tagline}
                  </p>
                  <div className="flex items-center gap-2 text-[13px] text-gray-500 pt-1">
                    <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                    <span>{section.complianceNote}</span>
                  </div>
                </div>

                {/* Section Action / Bulk RFQ Link */}
                <div className="shrink-0 flex sm:flex-col items-center sm:items-end gap-2 w-full sm:w-auto">
                  <span className="text-[13px] font-mono text-gray-400 hidden sm:inline">
                    {sectionItems.length} Products Available
                  </span>
                  <button
                    onClick={() => handleBulkRFQ(section.title)}
                    className="w-full sm:w-auto px-4 py-2.5 bg-brand-cream hover:bg-brand-green hover:text-brand-gold border border-brand-green/20 rounded-xl text-xs font-bold uppercase tracking-wider text-brand-green transition-all flex items-center justify-center gap-2"
                  >
                    <FileText size={14} /> Bulk Quote / RFQ
                  </button>
                </div>
              </div>

              {/* PRODUCTS GRID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {sectionItems.map(product => (
                  <div 
                    key={product.id} 
                    className="group bg-white rounded-2xl border border-brand-green/10 hover:border-brand-gold/60 hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden relative"
                  >
                    {/* Image Area */}
                    <div 
                      onClick={() => setSelectedProduct(product)}
                      className="aspect-[4/3] bg-brand-sand/40 overflow-hidden relative cursor-pointer"
                    >
                      <ProductVisual product={product} lazy className="group-hover:scale-105 transition-transform duration-700" />

                      {/* Top Badges */}
                      <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
                        {product.certBadge && (
                          <span className="bg-brand-green/95 backdrop-blur-sm text-brand-gold px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider shadow-sm border border-brand-gold/30">
                            {product.certBadge}
                          </span>
                        )}
                        {product.impactLabel && (
                          <span className="bg-amber-600/95 backdrop-blur-sm text-white px-2 py-0.5 rounded-md text-[8px] font-bold uppercase tracking-wider shadow-sm flex items-center gap-1">
                            <Heart size={10} /> Impact Choice
                          </span>
                        )}
                      </div>

                      {/* Stock Status Badge */}
                      <div className="absolute bottom-3 left-3 z-10">
                        <span className="bg-white/95 backdrop-blur-sm text-emerald-800 text-xs font-bold px-2 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                          {product.stockStatus || 'In Stock'}
                        </span>
                      </div>
                    </div>

                    {/* Content Details */}
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      
                      <div className="space-y-2">
                        {/* SKU & Category */}
                        <div className="flex items-center justify-between text-xs text-gray-400 font-mono">
                          <span>{product.sku || 'CCA-EQUIP'}</span>
                          <span className="text-brand-gold font-sans font-bold uppercase tracking-wider">
                            {product.category}
                          </span>
                        </div>

                        {/* Title */}
                        <h3 
                          onClick={() => setSelectedProduct(product)}
                          className="font-serif font-bold text-base text-brand-green group-hover:text-brand-gold transition-colors leading-snug cursor-pointer line-clamp-2"
                        >
                          {product.name}
                        </h3>

                        {/* Brief Spec Highlights */}
                        {product.specs && product.specs.length > 0 && (
                          <ul className="space-y-1 text-[13px] text-gray-500 font-sans pt-1">
                            {product.specs.slice(0, 2).map((spec, i) => (
                              <li key={i} className="flex items-start gap-1.5 line-clamp-1">
                                <span className="text-brand-gold font-bold">•</span>
                                <span>{spec}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Price & Action Row */}
                      <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs text-gray-400 uppercase font-semibold">Standard Unit</div>
                          <div className="text-base font-serif font-bold text-brand-green">
                            {formatPrice(product.price)}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedProduct(product)}
                            title="Inspect Specifications"
                            className="p-2 rounded-xl text-gray-500 hover:text-brand-green hover:bg-brand-cream border border-gray-200 transition-colors"
                          >
                            <Info size={16} />
                          </button>
                          
                          <button 
                            onClick={() => addToCart(product)}
                            className="px-3.5 py-2 bg-brand-green text-brand-gold hover:bg-brand-gold hover:text-brand-green font-bold text-[13px] uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center gap-1.5"
                          >
                            <Plus size={14} /> Add
                          </button>
                        </div>
                      </div>

                    </div>
                  </div>
                ))}
              </div>

            </section>
          );
        })}

        {filteredProducts.length === 0 && (
          <div className="py-24 text-center bg-white rounded-3xl border border-dashed border-brand-green/20 max-w-xl mx-auto px-6 space-y-4">
            <Search size={40} className="mx-auto text-brand-gold opacity-60" />
            <h3 className="font-serif text-xl font-bold text-brand-green">No equipment matching query</h3>
            <p className="text-xs text-gray-500">
              We couldn't find items matching "{searchQuery}". Try searching for terms like "extinguisher", "tourniquet", "headlamp", or "hoodie".
            </p>
            <button
              onClick={() => { setActiveSection('all'); setSearchQuery(''); }}
              className="px-6 py-2.5 bg-brand-green text-brand-gold text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-brand-green/90 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        )}

      </div>

      {/* 4. INSTITUTIONAL & CORPORATE BULK PROCUREMENT CALLOUT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-20">
        <div className="bg-brand-green text-white rounded-3xl p-8 md:p-12 border border-brand-gold/30 shadow-2xl relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="space-y-4 max-w-2xl text-center lg:text-left">
            <div className="inline-flex items-center gap-2 text-brand-gold text-xs font-bold uppercase tracking-[0.4em]">
              <Package size={14} /> Corporate & School Procurement
            </div>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold tracking-tight">
              Need a Formal <span className="text-brand-gold italic">Proforma Invoice</span> for Bulk Requisition?
            </h2>
            <p className="text-gray-300 text-xs sm:text-sm font-serif italic leading-relaxed">
              We supply schools, corporate headquarters, safari camps, and NGOs across Kenya with certified DOSHS first aid replenishment, fire extinguisher supply/servicing, and customized corporate team merchandise.
            </p>
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 text-[13px] text-gray-300 pt-2 font-mono">
              <span className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-brand-gold" /> KRA PIN {KRA_PIN}</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-brand-gold" /> Statutory DOSHS Approval</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-brand-gold" /> Countrywide Courier Delivery</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 w-full lg:w-auto shrink-0">
            <button
              onClick={() => handleBulkRFQ()}
              className="px-8 py-3.5 bg-brand-gold text-brand-green font-bold text-xs uppercase tracking-widest rounded-xl hover:bg-white transition-all shadow-lg flex items-center justify-center gap-2"
            >
              <FileText size={16} /> Request Official RFQ
            </button>
            <a
              href="https://wa.me/254710974670?text=Hello%20Cross%20Connect%20Africa!%20We%20would%20like%20to%20discuss%20bulk%20procurement%20of%20safety%20gear."
              target="_blank"
              rel="noopener noreferrer"
              className="px-8 py-3.5 bg-white/10 text-white font-bold text-xs uppercase tracking-widest rounded-xl hover:bg-white/20 transition-all border border-white/20 flex items-center justify-center gap-2"
            >
              <MessageCircle size={16} className="text-[#25D366]" /> Talk to Kevin on WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* 5. DETAILED PRODUCT SPECIFICATION MODAL */}
      {selectedProduct && (
        <div 
          onClick={() => setSelectedProduct(null)}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-brand-green/80 backdrop-blur-md animate-fade-in"
        >
          <div 
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-3xl overflow-hidden shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col md:flex-row border border-brand-green/20 relative"
          >
            {/* Close Button */}
            <button 
              onClick={() => setSelectedProduct(null)} 
              aria-label="Close dialog"
              className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-white/80 hover:bg-brand-green hover:text-brand-gold text-gray-500 transition-colors shadow-md"
            >
              <X size={18} />
            </button>

            {/* Left Image Showcase */}
            <div className="md:w-1/2 bg-brand-sand/50 relative min-h-[280px] md:min-h-full">
              <div className="absolute inset-0"><ProductVisual key={selectedProduct.id} product={selectedProduct} iconSize={72} /></div>
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs font-mono bg-black/60 backdrop-blur-md text-white px-3 py-1.5 rounded-lg border border-white/10">
                <span>SKU: {selectedProduct.sku || 'CCA-EQUIP'}</span>
                <span className="text-brand-gold font-bold">{selectedProduct.stockStatus || 'In Stock'}</span>
              </div>
            </div>

            {/* Right Specification Data */}
            <div className="md:w-1/2 p-6 md:p-8 overflow-y-auto flex flex-col justify-between space-y-6">
              
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-brand-gold text-xs font-bold uppercase tracking-[0.3em]">
                      {selectedProduct.category}
                    </span>
                    {selectedProduct.certBadge && (
                      <span className="text-xs bg-brand-green/10 text-brand-green font-bold px-2 py-0.5 rounded-md">
                        {selectedProduct.certBadge}
                      </span>
                    )}
                  </div>
                  <h2 className="text-2xl font-serif font-bold text-brand-green leading-tight">
                    {selectedProduct.name}
                  </h2>
                  <div className="text-2xl font-serif font-bold text-brand-gold mt-2">
                    {formatPrice(selectedProduct.price)}
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs text-gray-600 leading-relaxed font-sans">
                  {selectedProduct.description}
                </p>

                {/* Mission Relevance / Value Prop */}
                <div className="p-3.5 bg-brand-cream/60 rounded-xl border border-brand-green/10 space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-gold block">
                    Operational Relevance
                  </span>
                  <p className="text-xs font-serif italic text-brand-green">
                    "{selectedProduct.valueProp}"
                  </p>
                </div>

                {/* Full Technical Specifications List */}
                {selectedProduct.specs && (
                  <div className="space-y-2 pt-2">
                    <span className="text-xs font-bold uppercase tracking-widest text-gray-400 block">
                      Technical Specifications
                    </span>
                    <ul className="space-y-1.5 text-xs text-gray-700 font-sans">
                      {selectedProduct.specs.map((spec, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 size={13} className="text-brand-gold shrink-0 mt-0.5" />
                          <span>{spec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Impact Note if applicable */}
                {selectedProduct.impactLabel && (
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center gap-2 text-amber-800 text-xs font-medium">
                    <Heart size={16} className="text-amber-600 shrink-0" />
                    <span>{selectedProduct.impactLabel}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-gray-100 flex flex-col gap-2.5">
                <button 
                  onClick={() => {
                    addToCart(selectedProduct);
                    setSelectedProduct(null);
                  }}
                  className="w-full py-3.5 bg-brand-green text-brand-gold font-bold uppercase tracking-widest text-xs rounded-xl shadow-lg hover:brightness-110 transition-all flex items-center justify-center gap-2"
                >
                  <ShoppingCart size={16} /> Add to Mission Bag
                </button>
                
                <button
                  onClick={() => handleSingleItemInquiry(selectedProduct)}
                  className="w-full py-2.5 bg-white text-gray-700 hover:text-brand-green font-semibold text-xs border border-gray-200 rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <MessageCircle size={15} className="text-[#25D366]" /> Ask Question on WhatsApp
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* 6. MISSION BAG (CART DRAWER) */}
      <div className={`fixed inset-y-0 right-0 z-[100] w-full md:w-[460px] bg-white shadow-2xl transform transition-transform duration-500 cubic-bezier(0.16, 1, 0.3, 1) flex flex-col ${
        isCartOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        
        {/* Drawer Header */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-brand-green text-brand-cream">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand-gold text-brand-green rounded-lg">
              <ShoppingBag size={18} />
            </div>
            <div>
              <h2 className="text-lg font-serif font-bold text-white leading-tight">
                Mission Requisition Bag
              </h2>
              <span className="text-[13px] text-gray-300 font-mono">
                {totalCartCount} {totalCartCount === 1 ? 'item' : 'items'} selected
              </span>
            </div>
          </div>
          <button 
            onClick={() => setIsCartOpen(false)} 
            aria-label="Close cart"
            className="p-2 text-gray-300 hover:text-white transition-colors"
          >
            <X size={22} />
          </button>
        </div>

        {checkingOut && <Checkout items={cart.map(i => ({ id: i.id, qty: i.quantity }))} total={cartTotal} test={payments === 'test'} onBack={() => setCheckingOut(false)} />}

        {/* Drawer Items List */}
        {!checkingOut && <>
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="text-center text-gray-400 py-28 space-y-4">
              <ShoppingBag size={48} className="mx-auto opacity-20" />
              <p className="font-serif italic text-base">"Your mission bag is currently empty."</p>
              <button 
                onClick={() => setIsCartOpen(false)} 
                className="text-xs font-bold uppercase tracking-wider text-brand-gold border-b border-brand-gold/40 pb-0.5 hover:text-brand-green transition-colors"
              >
                Browse Equipment Catalog
              </button>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.id} className="flex gap-4 p-3.5 bg-brand-cream/30 rounded-2xl border border-gray-100 relative group">
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-brand-sand shrink-0">
                  <ProductVisual product={item} iconSize={14} />
                </div>
                
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-serif font-bold text-brand-green text-sm leading-snug line-clamp-1">
                      {item.name}
                    </h4>
                    <button 
                      onClick={() => removeFromCart(item.id)} 
                      aria-label="Remove item"
                      className="text-gray-300 hover:text-red-500 transition-colors p-1"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="text-xs text-gray-400 font-mono">
                    {item.sku || 'CCA-EQUIP'} • {formatPrice(item.price)} each
                  </div>

                  {/* Quantity Modifier */}
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center bg-white border border-gray-200 rounded-lg overflow-hidden">
                      <button 
                        onClick={() => updateQuantity(item.id, -1)} 
                        className="px-2 py-1 text-gray-500 hover:text-brand-green hover:bg-gray-100"
                      >
                        <Minus size={11} />
                      </button>
                      <span className="text-xs font-bold font-mono px-2 text-center w-6">{item.quantity}</span>
                      <button 
                        onClick={() => updateQuantity(item.id, 1)} 
                        className="px-2 py-1 text-gray-500 hover:text-brand-green hover:bg-gray-100"
                      >
                        <Plus size={11} />
                      </button>
                    </div>

                    <span className="font-serif font-bold text-sm text-brand-green">
                      KES {(parseInt(item.price) * item.quantity).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Drawer Footer & Checkout */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-gray-100 bg-brand-cream/50 space-y-4">
            
            {/* Delivery Note */}
            <div className="flex items-start gap-2.5 p-3 bg-white rounded-xl border border-brand-green/10 text-[13px] text-gray-600">
              <Truck size={16} className="text-brand-gold shrink-0 mt-0.5" />
              <span>
                <strong>Logistics:</strong> Same-day dispatch within Nairobi. Parcel courier delivery countrywide across Kenya via Fargo / G4S / Easy Coach.
              </span>
            </div>

            <div className="flex justify-between items-baseline pt-1">
              <span className="text-xs font-bold uppercase text-gray-500 tracking-wider">
                Requisition Subtotal
              </span>
              <span className="text-2xl font-serif font-bold text-brand-green">
                KES {cartTotal.toLocaleString()}
              </span>
            </div>

            <div className="space-y-2 pt-1">
              {canPay && cartTotal <= 250000 && (
                <button
                  onClick={() => setCheckingOut(true)}
                  className="w-full py-4 bg-brand-green hover:bg-brand-ink text-white font-bold text-base rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <ShoppingCart size={18} /> Pay now with M-Pesa or card
                </button>
              )}
              <button 
                onClick={handleWhatsAppCheckout}
                className="w-full py-4 bg-[#25D366] hover:bg-[#20ba59] text-white font-bold uppercase tracking-widest text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <MessageCircle size={18} /> Submit Order via WhatsApp
              </button>

              <button 
                onClick={() => handleBulkRFQ('Items in Bag: ' + cart.map(i => i.name).join(', '))}
                className="w-full py-2.5 bg-brand-green text-brand-gold hover:bg-brand-green/90 font-bold uppercase tracking-wider text-xs rounded-xl transition-all border border-brand-gold/30 flex items-center justify-center gap-2"
              >
                <FileText size={14} /> Request Proforma Invoice (PDF)
              </button>
            </div>
          </div>
        )}
        </>}

      </div>

      {/* Cart Backdrop */}
      {isCartOpen && (
        <div 
          onClick={() => setIsCartOpen(false)} 
          className="fixed inset-0 bg-brand-green/60 z-[90] backdrop-blur-xs transition-opacity"
        ></div>
      )}

    </div>
  );
};

export default Shop;
