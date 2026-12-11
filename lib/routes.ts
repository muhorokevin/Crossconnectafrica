// Web addresses for each page, and the title/description Google shows for it.
import { ViewState } from '../types';
import { SERVICE_PAGES, findService } from '../data/services';

export const SITE_URL = 'https://www.crossconnectafrica.co.ke';

const VIEW_PATHS: Partial<Record<ViewState, string>> = {
  [ViewState.HOME]: '/',
  [ViewState.ABOUT]: '/about',
  [ViewState.GALLERY]: '/gallery',
  [ViewState.CALCULATOR]: '/get-a-quote',
  [ViewState.EVENTS]: '/events',
  [ViewState.SHOP]: '/safety-equipment',
  [ViewState.CONTACT]: '/contact',
  [ViewState.PRIVACY_POLICY]: '/privacy-policy',
  [ViewState.TERMS_OF_SERVICE]: '/terms',
  [ViewState.LIABILITY_WAIVER]: '/liability-waiver',
  [ViewState.PARENTAL_CONSENT]: '/parental-consent',
  [ViewState.CAMERA]: '/camera',
  [ViewState.ORDERS]: '/orders',
  [ViewState.ORDER]: '/order'
};

export interface Route { view: ViewState; slug?: string }

export const pathFor = (view: ViewState, slug?: string) =>
  view === ViewState.SERVICE && slug ? `/${slug}` : view === ViewState.CAMERA && slug ? `/camera/${slug}` : VIEW_PATHS[view] || '/';

export const parsePath = (pathname: string): Route => {
  const clean = '/' + pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  const view = (Object.keys(VIEW_PATHS) as ViewState[]).find(v => VIEW_PATHS[v] === clean);
  if (view) return { view };
  // /camera/host is the sign-in for hosts; /camera/<code> is one event
  if (clean.startsWith('/camera/')) return { view: ViewState.CAMERA, slug: clean.slice(8) };
  const slug = clean.slice(1);
  if (findService(slug)) return { view: ViewState.SERVICE, slug };
  return { view: ViewState.HOME };
};

const PAGE_META: Partial<Record<ViewState, { title: string; description: string }>> = {
  [ViewState.ORDER]: { title: 'Your order | Cross Connect Africa', description: 'Find your Cross Connect Africa order, print your receipt and download your eTIMS invoice.' },
  [ViewState.ORDERS]: { title: 'Shop orders | Cross Connect Africa', description: 'For Cross Connect Africa staff.' },
  [ViewState.HOME]: {
    title: 'Cross Connect Africa | Team Building, First Aid & Fire Safety Training Kenya',
    description: 'Nairobi company running team building, first aid and CPR training, fire safety training and drills, event medics, MCs and safety equipment anywhere in Kenya. Instant quotes.'
  },
  [ViewState.ABOUT]: {
    title: 'About Cross Connect Africa | Nairobi Team Building & Safety Training',
    description: 'Cross Connect Africa is a Christian company in Nairobi, founded in 2023, running team building, first aid and fire safety training, drills, MCs and event medics across Kenya.'
  },
  [ViewState.GALLERY]: {
    title: 'Gallery: Team Building & Safety Training Photos | Cross Connect Africa',
    description: 'Photos and videos from our team-building days, first aid and fire safety training, drills, hikes and events across Kenya.'
  },
  [ViewState.CALCULATOR]: {
    title: 'Get a Quote in a Minute | Cross Connect Africa Kenya',
    description: 'See your price for team building, first aid, fire safety, drills, event medics or an MC in a minute, using our 2026 rate card. Send it to us on WhatsApp.'
  },
  [ViewState.EVENTS]: {
    title: 'Upcoming Events, Trainings & Guided Hikes in Kenya | Cross Connect Africa',
    description: 'Join our upcoming public fire safety and first aid trainings, guided hikes and community events across Kenya.'
  },
  [ViewState.SHOP]: {
    title: 'Fire Extinguishers & First Aid Kits in Nairobi | Cross Connect Africa',
    description: 'Buy fire extinguishers, fire blankets, smoke alarms, first aid kits, signs and safety packs in Nairobi, supplied and fitted. Prices from our 2026 rate card.'
  },
  [ViewState.CONTACT]: {
    title: 'Contact Cross Connect Africa | Valley View Office Park, Nairobi',
    description: 'Call or WhatsApp 0710 974 670, or visit us at Valley View Office Park, Nairobi. We reply with a written quote.'
  },
  [ViewState.PRIVACY_POLICY]: { title: 'Privacy Policy | Cross Connect Africa', description: 'How Cross Connect Africa handles your personal information.' },
  [ViewState.TERMS_OF_SERVICE]: { title: 'Terms & Conditions | Cross Connect Africa', description: 'Booking terms for Cross Connect Africa: quotes, the 50% deposit, payment, travel outside Nairobi, cancellations and refunds.' },
  [ViewState.LIABILITY_WAIVER]: { title: 'Liability Waiver & Medical Declaration | Cross Connect Africa', description: 'Printable liability waiver and medical declaration for participants in Cross Connect Africa team building, training, hikes and camps.' },
  [ViewState.PARENTAL_CONSENT]: { title: 'Parent or Guardian Consent Form | Cross Connect Africa', description: 'Printable consent form for participants under 18 in Cross Connect Africa school, youth and family activities.' },
  [ViewState.CAMERA]: {
    title: 'Disposable Camera for Events in Kenya | Cross Connect Africa',
    description: 'Guests scan one QR code, take film-style photos on their phones, and everyone shares the same album. For weddings, team days, schools and parties in Kenya.'
  }
};

const setMeta = (selector: string, attr: string, value: string) => {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
};

// Update the browser tab, Google snippet, canonical address and page structured data
export const applyHead = (route: Route) => {
  const service = route.view === ViewState.SERVICE && route.slug ? findService(route.slug) : undefined;
  const meta = service
    ? { title: service.titleTag, description: service.metaDescription }
    : PAGE_META[route.view] || PAGE_META[ViewState.HOME]!;
  const url = SITE_URL + pathFor(route.view, route.slug);

  document.title = meta.title;
  setMeta('meta[name="description"]', 'content', meta.description);
  setMeta('meta[name="title"]', 'content', meta.title);
  setMeta('link[rel="canonical"]', 'href', url);
  setMeta('meta[property="og:url"]', 'content', url);
  setMeta('meta[property="og:title"]', 'content', meta.title);
  setMeta('meta[property="og:description"]', 'content', meta.description);
  setMeta('meta[name="twitter:url"]', 'content', url);
  setMeta('meta[name="twitter:title"]', 'content', meta.title);
  setMeta('meta[name="twitter:description"]', 'content', meta.description);

  // Event albums are private to whoever has the code, so keep them out of Google
  document.getElementById('page-noindex')?.remove();
  if ((route.view === ViewState.CAMERA && route.slug) || route.view === ViewState.ORDERS || route.view === ViewState.ORDER) {
    const m = document.createElement('meta');
    m.id = 'page-noindex';
    m.name = 'robots';
    m.content = 'noindex, nofollow';
    document.head.appendChild(m);
  }

  // Service pages get Service + FAQ + breadcrumb structured data, which can earn rich results
  document.getElementById('page-jsonld')?.remove();
  if (service) {
    const data = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Service',
          name: service.h1,
          serviceType: service.name,
          description: service.metaDescription,
          url,
          image: SITE_URL + service.image,
          areaServed: { '@type': 'Country', name: 'Kenya' },
          provider: { '@id': `${SITE_URL}/#localbusiness` }
        },
        {
          '@type': 'FAQPage',
          mainEntity: service.faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL + '/' },
            { '@type': 'ListItem', position: 2, name: service.name, item: url }
          ]
        }
      ]
    };
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.id = 'page-jsonld';
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  }
};

export const ALL_PATHS = [
  ...Object.values(VIEW_PATHS),
  ...SERVICE_PAGES.map(s => `/${s.slug}`)
];
