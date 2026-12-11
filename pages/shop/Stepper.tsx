import React from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';

const Stepper: React.FC<{ name: string; qty: number; onQty: (n: number) => void; full?: boolean; tall?: boolean }> = ({ name, qty, onQty, full, tall }) => (
  <div className={`inline-flex items-center justify-between rounded-full ring-1 ring-brand-green/25 bg-white ${full ? 'w-full' : ''} ${tall ? 'h-14 px-1.5' : 'h-11'}`}>
    <button type="button" onClick={() => onQty(qty - 1)} aria-label={qty > 1 ? `One less ${name}` : `Remove ${name}`} className="w-11 h-11 grid place-items-center rounded-full hover:bg-brand-cream">{qty > 1 ? <Minus size={17} /> : <Trash2 size={17} />}</button>
    <span className="min-w-7 text-center font-bold tabular-nums" aria-live="polite">{qty}</span>
    <button type="button" onClick={() => onQty(qty + 1)} disabled={qty >= 50} aria-label={`One more ${name}`} className="w-11 h-11 grid place-items-center rounded-full hover:bg-brand-cream disabled:opacity-40"><Plus size={17} /></button>
  </div>
);

export default Stepper;
