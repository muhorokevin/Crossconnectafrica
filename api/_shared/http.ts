// Used by both the camera and the shop
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const MIN_PASSWORD = 10;

export class HttpError extends Error {
  constructor(public status: number, message: string, public reason?: string) { super(message); }
}

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

// ---- Host sign-in: one password, kept in the CAMERA_HOST_PASSWORD setting ----
export const hostPassword = () => {
  const p = process.env.CAMERA_HOST_PASSWORD || '';
  if (p.length < MIN_PASSWORD) throw new HttpError(503, `Set CAMERA_HOST_PASSWORD (at least ${MIN_PASSWORD} characters) to switch on host sign-in.`, 'setup');
  return p;
};
export const sameText = (a: string, b: string) => {
  const h = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(h(a), h(b));
};
export const sign = (text: string) =>
  createHmac('sha256', `${hostPassword()}:${process.env.SUPABASE_SECRET_KEY || 'local'}`).update(text).digest('hex');
// Raise TOKEN_ROUND to sign every device out at once
const TOKEN_ROUND = 'host-2:';
const SIGNED_IN_FOR = 12 * 36e5;
export const newToken = () => { const exp = String(Date.now() + SIGNED_IN_FOR); return `${exp}.${sign(TOKEN_ROUND + exp)}`; };
export const isHost = (req: Request) => {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const [exp, sig] = token.split('.');
  return !!exp && !!sig && Number(exp) > Date.now() && sameText(sig, sign(TOKEN_ROUND + exp));
};
export const requireHost = (req: Request) => { if (!isHost(req)) throw new HttpError(401, 'Please sign in again.'); };

export const cleanText = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

// Runs a request and turns anything that goes wrong into a safe reply, without showing the visitor our internals
export const answer = async (label: string, work: () => Promise<Response>): Promise<Response> => {
  try {
    return await work();
  } catch (e: any) {
    if (e instanceof HttpError) return json({ error: e.message, reason: e.reason }, e.status);
    console.error(`[${label}]`, e?.message || e);
    return json({ error: 'Something went wrong on our side. Please try again.' }, 500);
  }
};
