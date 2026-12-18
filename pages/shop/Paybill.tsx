import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

const Row: React.FC<{ label: string; value: string; copy?: boolean }> = ({ label, value, copy }) => {
  const [done, setDone] = useState(false);
  const press = async () => {
    try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 2000); } catch { /* they can read it */ }
  };
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-current/15 last:border-0">
      <span>{label}</span>
      <span className="flex items-center gap-1">
        <strong className="text-xl tabular-nums tracking-wide">{value}</strong>
        {copy && <button type="button" onClick={press} aria-label={`Copy ${label.toLowerCase()}`} className="w-11 h-11 grid place-items-center rounded-full hover:bg-black/10">{done ? <Check size={18} /> : <Copy size={18} />}</button>}
      </span>
    </div>
  );
};

// What to type in M-Pesa: Lipa na M-Pesa, Pay Bill
const Paybill: React.FC<{ paybill: { number: string; account: string; bank: string }; kes: number }> = ({ paybill, kes }) => (
  <div className="mt-3">
    <p>In M-Pesa choose <strong>Lipa na M-Pesa</strong>, then <strong>Pay Bill</strong>.</p>
    <div className="mt-2 rounded-2xl bg-white text-brand-ink px-4">
      <Row label="Business number" value={paybill.number} copy />
      <Row label="Account number" value={paybill.account} copy />
      <Row label="Amount" value={`KES ${kes.toLocaleString('en-KE')}`} />
    </div>
    <p className="mt-2 text-sm">The payment goes to Cross Connect Africa's {paybill.bank} account.</p>
  </div>
);

export default Paybill;
