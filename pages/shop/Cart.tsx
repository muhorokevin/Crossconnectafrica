import React, { useEffect, useState } from 'react';
import { ShoppingCart, X } from 'lucide-react';
import { Product } from '../../types';
import Checkout from './Checkout';
import Stepper from './Stepper';
import Visual from './Visual';
import { kes } from './api';

export interface Line { product: Product; qty: number }
interface Props {
  lines: Line[]; total: number; canPay: boolean; test: boolean;
  onQty: (id: string, qty: number) => void; onClose: () => void; onOrdered: (number: string) => void;
}

const Cart: React.FC<Props> = ({ lines, total, canPay, test, onQty, onClose, onOrdered }) => {
  const [paying, setPaying] = useState(false);
  useEffect(() => { if (!lines.length) setPaying(false); }, [lines.length]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, []); // eslint-disable-line

  return (
    <div className="fixed inset-0 z-[100] print:hidden" role="dialog" aria-modal="true" aria-labelledby="cart-title">
      <div className="absolute inset-0 bg-brand-ink/60" onClick={onClose} />
      <div className="absolute inset-y-0 right-0 w-full max-w-md bg-white text-brand-green shadow-lift flex flex-col">
        <header className="flex items-center justify-between px-6 h-16 border-b border-brand-green/10 shrink-0">
          <h2 id="cart-title" className="font-display font-bold text-2xl">{paying ? 'Checkout' : 'Your cart'}</h2>
          <button autoFocus onClick={onClose} aria-label="Close cart" className="w-11 h-11 -mr-2 rounded-full grid place-items-center hover:bg-brand-cream"><X size={22} /></button>
        </header>
        {!lines.length ? (
          <div className="flex-1 grid place-content-center text-center p-8">
            <ShoppingCart size={44} strokeWidth={1.4} className="mx-auto text-brand-green/40" />
            <p className="mt-4 text-lg">Your cart is empty.</p>
            <button onClick={onClose} className="mt-5 h-12 px-6 rounded-full bg-brand-green text-white font-semibold">Keep shopping</button>
          </div>
        ) : paying ? (
          <Checkout items={lines.map(l => ({ id: l.product.id, qty: l.qty }))} total={total} canPay={canPay} test={test} onBack={() => setPaying(false)} onOrdered={onOrdered} />
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto px-6 divide-y divide-brand-green/10">
              {lines.map(({ product: p, qty }) => (
                <li key={p.id} className="py-4 flex gap-4">
                  <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0"><Visual product={p} icon={28} /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold leading-snug">{p.name}</p>
                    <p className="text-brand-green/70">{kes(Number(p.price))} each</p>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <Stepper name={p.name} qty={qty} onQty={n => onQty(p.id, n)} />
                      <strong className="whitespace-nowrap">{kes(Number(p.price) * qty)}</strong>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <footer className="p-6 border-t border-brand-green/10 shrink-0">
              <div className="flex justify-between text-xl font-bold"><span>Total</span><span>{kes(total)}</span></div>
              <p className="text-brand-green/70 mt-1">Pick up free in Nairobi, or delivery at cost.</p>
              <button onClick={() => setPaying(true)} className="mt-4 w-full h-14 rounded-full bg-brand-amber text-brand-ink font-bold text-lg hover:bg-brand-gold transition-colors">Checkout</button>
            </footer>
          </>
        )}
      </div>
    </div>
  );
};

export default Cart;
