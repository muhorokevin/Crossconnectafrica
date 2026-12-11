
import React, { useState, useEffect, lazy, Suspense } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Gallery from './pages/Gallery';
import { Program } from './data/programs';
import Calculator from './pages/Calculator';
import Events from './pages/Events';
import Shop from './pages/Shop';
import Contact from './pages/Contact';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import LiabilityWaiver from './pages/LiabilityWaiver';
import WhatsAppQuickChat from './components/WhatsAppQuickChat';
import ServicePage from './pages/ServicePage';
import ParentalConsent from './pages/ParentalConsent';
import { ViewState, GeneratedItinerary } from './types';
import { Route, parsePath, pathFor, applyHead } from './lib/routes';
import { findService } from './data/services';

// Loaded only when someone opens the disposable camera
const Orders = lazy(() => import('./pages/shop/Orders'));
const Order = lazy(() => import('./pages/shop/Order'));
const CameraPage = lazy(() => import('./pages/camera/CameraPage'));

export interface BookingContextData {
  program?: Program;
  days?: number;
  pax?: number;
  categoryTitle?: string;
  addons?: string[];
  itinerary?: GeneratedItinerary | null;
  durationIndex?: number;
  clientInfo?: {
    company?: string;
    contact?: string;
    email?: string;
    phone?: string;
    needEtims?: boolean;
    companyName?: string;
    kraPin?: string;
    etimsEmail?: string;
    etimsPhone?: string;
  };
}

const App: React.FC = () => {
  // The page shown comes from the web address, so every page and service has its own URL
  const [route, setRoute] = useState<Route>(() => parsePath(window.location.pathname));
  const currentView = route.view;
  const [bookingContext, setBookingContext] = useState<BookingContextData | null>(null);

  const navigate = (view: ViewState, slug?: string) => {
    const path = pathFor(view, slug);
    if (path !== window.location.pathname) window.history.pushState({}, '', path);
    setRoute({ view, slug });
  };
  const setCurrentView = (view: ViewState) => navigate(view);
  const openService = (slug: string) => navigate(ViewState.SERVICE, slug);

  // Back and forward buttons
  useEffect(() => {
    const onPop = () => setRoute(parsePath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Plain <a href="/team-building"> links anywhere on the site open inside the app (and stay crawlable)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest('a');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || /\.[a-z0-9]+$/i.test(url.pathname)) return;
      e.preventDefault();
      const r = parsePath(url.pathname);
      navigate(r.view, r.slug);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // Page title, Google description, canonical address; and start each page at the top
  useEffect(() => {
    applyHead(route);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [route.view, route.slug]);

  // Fade sections in as they scroll into view (elements with the "reveal" class)
  useEffect(() => {
    let io: IntersectionObserver | null = null;
    const t = window.setTimeout(() => {
      const els = Array.from(document.querySelectorAll<HTMLElement>('.reveal:not(.is-in)'));
      if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('is-in')); return; }
      io = new IntersectionObserver((entries) => {
        entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io?.unobserve(e.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      els.forEach(el => io!.observe(el));
    }, 60);
    return () => { window.clearTimeout(t); io?.disconnect(); };
  }, [currentView, route.slug]);

  const handleNavigateToBooking = (data: BookingContextData) => {
    setBookingContext(data);
    navigate(ViewState.CALCULATOR);
  };

  const renderView = () => {
    switch (currentView) {
      case ViewState.SERVICE: {
        const service = route.slug ? findService(route.slug) : undefined;
        return service
          ? <ServicePage key={service.slug} service={service} setView={setCurrentView} openService={openService} onNavigateToBooking={handleNavigateToBooking} />
          : <Home setView={setCurrentView} onNavigateToBooking={handleNavigateToBooking} openService={openService} />;
      }
      case ViewState.HOME:
        return <Home setView={setCurrentView} onNavigateToBooking={handleNavigateToBooking} openService={openService} />;
      case ViewState.ABOUT:
        return <About setView={setCurrentView} />;
      case ViewState.GALLERY:
        return <Gallery setView={setCurrentView} onNavigateToBooking={handleNavigateToBooking} />;

      case ViewState.CALCULATOR:
        return <Calculator initialData={bookingContext} />;
      case ViewState.EVENTS:
        return <Events />;
      case ViewState.SHOP:
        return <Shop />;
      case ViewState.CONTACT:
        return <Contact />;
      case ViewState.PRIVACY_POLICY:
        return <PrivacyPolicy />;
      case ViewState.TERMS_OF_SERVICE:
        return <TermsOfService />;
      case ViewState.LIABILITY_WAIVER:
        return <LiabilityWaiver />;
      case ViewState.PARENTAL_CONSENT:
        return <ParentalConsent />;
      case ViewState.ORDERS:
        return <Suspense fallback={<div className="min-h-screen bg-brand-cream" />}><Orders /></Suspense>;
      case ViewState.ORDER:
        return <Suspense fallback={<div className="min-h-screen bg-brand-cream" />}><Order /></Suspense>;
      case ViewState.CAMERA:
        return (
          <Suspense fallback={<div className="min-h-screen bg-brand-ink" />}>
            <CameraPage key={route.slug || 'home'} slug={route.slug} navigate={navigate} />
          </Suspense>
        );
      default:
        return <Home setView={setCurrentView} onNavigateToBooking={handleNavigateToBooking} openService={openService} />;
    }
  };

  // Guests at an event get the camera full screen, without the site's menu and footer
  const cameraGuest = currentView === ViewState.CAMERA && !!route.slug && route.slug !== 'host';
  if (cameraGuest) return <div className="font-sans antialiased">{renderView()}</div>;

  return (
    <div className="font-sans antialiased text-gray-900 bg-brand-cream min-h-screen flex flex-col">
      <Navbar currentView={currentView} setView={setCurrentView} />
      
      <main className="flex-grow">
        {renderView()}
      </main>

      {/* These pages have their own WhatsApp buttons, and the floating one would cover the cart */}
      {![ViewState.CALCULATOR, ViewState.SHOP, ViewState.ORDER, ViewState.ORDERS].includes(currentView) && <WhatsAppQuickChat />}
      <Footer setView={setCurrentView} />
    </div>
  );
};

export default App;
