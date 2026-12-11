// Slows down anyone hammering the site: guessing passwords or codes, or flooding it with orders or photos
import { createHmac } from 'node:crypto';
import { HttpError } from './http.js';
import type { Store } from '../_camera/types.js';

// Vercel sets these itself, so a visitor cannot fake them. An IPv6 visitor owns a whole /64, so count that.
const addressOf = (req: Request) => {
  const ip = (req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip') || 'local').split(',')[0].trim();
  return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;
};

const local = new Map<string, { n: number; until: number }>(); // used only if the database cannot count
const localHit = (key: string, seconds: number) => {
  if (local.size > 5000) local.clear();
  const old = local.get(key);
  const h = old && old.until > Date.now() ? old : { n: 0, until: Date.now() + seconds * 1000 };
  h.n++;
  local.set(key, h);
  return h.n;
};

export const limit = async (req: Request, store: Store, what: string, max: number, seconds: number, message = 'You are going too fast. Please wait a few minutes and try again.', everyone = false) => {
  // Addresses are stored scrambled, never as they are
  const who = everyone ? 'all' : createHmac('sha256', process.env.SUPABASE_SECRET_KEY || 'local').update(addressOf(req)).digest('hex').slice(0, 24);
  const key = `${what}:${who}`;
  const n = await store.hit(key, seconds).catch(e => { console.error('[limit]', e?.message || e); return localHit(key, seconds); });
  if (n > max) throw new HttpError(429, message, 'slow');
};
