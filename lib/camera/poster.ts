// The printable QR table card (A5 at 300 dpi), drawn as one picture so it prints and shares anywhere.
import qrcode from './qrcode.mjs';
import { CamEvent, eventUrl, longDate, prettyCode } from './api';
import { loadImage } from './film';

const INK = '#081c16', GREEN = '#0c2a21', AMBER = '#f2b544', CREAM = '#f6f2ea', CLAY = '#7a3e0c';

// CCA’s own QR style: rounded dots that touch (gaps between them stop some phones reading it), branded corners and the logo in the middle. Level H error
// correction keeps it scannable with the centre covered.
export const drawQr = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, logo: HTMLImageElement | null) => {
  const qr = qrcode(0, 'H');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const cell = Math.floor(size / (n + 8)); // whole pixels scan best; 4 blank cells each side
  const ox = x + Math.floor((size - cell * n) / 2), oy = y + Math.floor((size - cell * n) / 2);
  const box = (bx: number, by: number, w: number, r: number, fill: string) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(bx, by, w, w, r); ctx.fill(); };
  box(x, y, size, size * 0.06, '#fff');
  const corner = (r: number, c: number) => (r < 7 && (c < 7 || c >= n - 7)) || (r >= n - 7 && c < 7);
  const hole = Math.floor(n * 0.23) | 1, h0 = (n - hole) / 2;
  const centre = (r: number, c: number) => !!logo && r >= h0 && r < h0 + hole && c >= h0 && c < h0 + hole;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (qr.isDark(r, c) && !corner(r, c) && !centre(r, c)) box(ox + c * cell, oy + r * cell, cell, cell * 0.38, INK);
  }
  for (const [r, c] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    const bx = ox + c * cell, by = oy + r * cell;
    box(bx, by, cell * 7, cell * 2, INK);
    box(bx + cell, by + cell, cell * 5, cell * 1.2, '#fff');
    box(bx + cell * 2, by + cell * 2, cell * 3, cell * 0.9, CLAY);
  }
  if (logo) ctx.drawImage(logo, ox + (h0 + 0.5) * cell, oy + (h0 + 0.5) * cell, (hole - 1) * cell, (hole - 1) * cell);
};

// The card colours a host can pick from
export const LOOKS = {
  forest: { label: 'Forest', bg: INK, title: CREAM, text: '#fff', soft: 'rgba(255,255,255,.8)', accent: AMBER, panel: AMBER, onPanel: GREEN },
  gold: { label: 'Gold', bg: AMBER, title: INK, text: INK, soft: 'rgba(8,28,22,.85)', accent: CLAY, panel: INK, onPanel: CREAM },
  cream: { label: 'Cream', bg: CREAM, title: GREEN, text: GREEN, soft: 'rgba(12,42,33,.8)', accent: CLAY, panel: GREEN, onPanel: CREAM }
};
export type CardLook = keyof typeof LOOKS;
export const HEADLINE = 'You are the photographer.';

const display = (px: number, weight = 700) => `${weight} ${px}px Archivo, system-ui, sans-serif`;
const body = (px: number, weight = 500) => `${weight} ${px}px "Inter Tight", system-ui, sans-serif`;
const ready = async () => {
  await Promise.all([display(100), display(100, 800), body(50), body(50, 600)].map(f => document.fonts.load(f).catch(() => [])));
  return loadImage('/logo.png').catch(() => null);
};

// Just the branded QR code, for invitations, slides and social posts
export const drawQrOnly = async (ev: CamEvent): Promise<HTMLCanvasElement> => {
  const c = document.createElement('canvas');
  c.width = c.height = 1400;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff'; // no see-through corners, so it scans on any background
  ctx.fillRect(0, 0, 1400, 1400);
  drawQr(ctx, eventUrl(ev.code), 0, 0, 1400, await ready());
  return c;
};

export const drawPoster = async (ev: CamEvent, look: CardLook = 'forest', headline = HEADLINE): Promise<HTMLCanvasElement> => {
  const k = LOOKS[look];
  const W = 1748, H = 2480, M = 140;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const logo = await ready();

  ctx.fillStyle = k.bg;
  ctx.fillRect(0, 0, W, H);

  // The logo is drawn for dark backgrounds, so lighter cards sit it on a dark tile
  if (look !== 'forest') { ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(M - 12, 108, 154, 154, 36); ctx.fill(); }
  if (logo) ctx.drawImage(logo, M, 120, 130, 130);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = k.text;
  ctx.font = display(50);
  ctx.fillText('CROSS CONNECT', M + 165, 183);
  ctx.fillStyle = k.accent;
  ctx.font = body(33, 600);
  ctx.letterSpacing = '12px';
  ctx.fillText('AFRICA', M + 167, 235);

  // Headline: the largest size that fits on two lines
  const words = (headline.trim() || HEADLINE).split(/\s+/);
  let size = 190, lines: string[] = [];
  do {
    size -= 6;
    ctx.letterSpacing = `${(-size * 0.027).toFixed(1)}px`;
    ctx.font = display(size, 800);
    lines = words.reduce<string[]>((l, w) => {
      const tried = l.length ? l[l.length - 1] + ' ' + w : w;
      return l.length && ctx.measureText(tried).width <= W - 2 * M ? [...l.slice(0, -1), tried] : [...l, w];
    }, []);
  } while (size > 60 && (lines.length > 2 || lines.some(l => ctx.measureText(l).width > W - 2 * M)));
  ctx.fillStyle = k.title;
  const top = lines.length === 1 ? 590 : 500;
  lines.forEach((l, i) => ctx.fillText(l, M - 6, top + i * size * 0.99));
  ctx.letterSpacing = '0px';

  ctx.fillStyle = k.panel;
  ctx.beginPath(); ctx.roundRect(M, 790, W - 2 * M, 1010, 70); ctx.fill();
  drawQr(ctx, eventUrl(ev.code), W / 2 - 400, 860, 800, logo);
  ctx.fillStyle = k.onPanel;
  ctx.textAlign = 'center';
  ctx.font = body(50, 600);
  ctx.fillText(`Scan me, or enter code  ${prettyCode(ev.code)}`, W / 2, 1745);
  ctx.textAlign = 'left';

  // Event name, shrunk to fit
  ctx.fillStyle = k.text;
  let px = 108;
  do { ctx.font = display(px); px -= 4; } while (px > 44 && ctx.measureText(ev.name).width > W - 2 * M);
  let name = ev.name;
  while (ctx.measureText(name).width > W - 2 * M) name = name.slice(0, -2).trimEnd() + '…';
  ctx.fillText(name, M, 1965);
  ctx.fillStyle = k.soft;
  ctx.font = body(50);
  ctx.fillText(longDate(ev.event_date), M, 2045);

  ctx.font = body(48);
  const take = ev.shots_per_guest ? `You get ${ev.shots_per_guest} photos, so make them count.` : 'Take as many photos as you like.';
  const see = ev.reveal_mode === 'timed' ? 'Everyone sees the album when the film is developed.' : 'Everyone who scans sees the same album.';
  ctx.fillText(take, M, 2160);
  ctx.fillText(see, M, 2228);

  ctx.font = body(40);
  ctx.fillText('crossconnectafrica.co.ke/camera', M, 2350);
  return c;
};
