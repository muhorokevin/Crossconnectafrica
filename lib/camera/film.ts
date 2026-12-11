// Turns a clean phone picture into a disposable-camera print: hard flash falloff, warm highlights,
// green-ish faded shadows, grain, soft lens, glow, the odd light leak, and the orange date stamp.
// Redrawing it also removes hidden details such as GPS location.

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

const canvasOf = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
};

// One colour response curve per channel, worked out once
const curves = (() => {
  const make = (f: (t: number) => number) => Uint8ClampedArray.from({ length: 256 }, (_, i) => f(i / 255) * 255);
  const contrast = (t: number) => { const e = Math.min(1, t * 1.07); return e + (e * e * (3 - 2 * e) - e) * 0.55; };
  return {
    r: make(t => 0.03 + 0.97 * Math.pow(contrast(t), 0.92)),
    g: make(t => 0.04 + 0.94 * Math.pow(contrast(t), 0.99)),
    b: make(t => 0.065 + 0.80 * Math.pow(contrast(t), 1.04))
  };
})();

const grain = (() => {
  const a = new Float32Array(1 << 16);
  for (let i = 0; i < a.length; i++) a[i] = (Math.random() + Math.random() + Math.random() - 1.5) * 26;
  return a;
})();

// Seven-segment numbers, like the clock chip in a date-back camera
const SEGMENTS: Record<string, string> = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const drawStamp = (ctx: CanvasRenderingContext2D, w: number, h: number, date: Date) => {
  const two = (n: number) => String(n).padStart(2, '0');
  const text = `'${two(date.getFullYear() % 100)} ${two(date.getMonth() + 1)} ${two(date.getDate())}`;
  const H = Math.max(w, h) * 0.027, W = H * 0.5, gap = H * 0.2, t = H * 0.13;
  const widthOf = (ch: string) => (ch === ' ' ? W * 0.75 : ch === "'" ? t * 1.5 : W);
  const total = [...text].reduce((s, ch) => s + widthOf(ch) + gap, 0);
  ctx.save();
  ctx.translate(w - total - w * 0.055, h - H - h * 0.045);
  ctx.transform(1, 0, -0.07, 1, 0, 0);
  ctx.fillStyle = '#ff9a3c';
  ctx.shadowColor = '#ff5a00';
  ctx.shadowBlur = H * 0.35;
  let x = 0;
  const bar = (bx: number, by: number, bw: number, bh: number) => ctx.fillRect(x + bx, by, bw, bh);
  for (const ch of text) {
    if (ch === "'") bar(0, 0, t, H * 0.26);
    for (const s of SEGMENTS[ch] || '') {
      if (s === 'a') bar(t * 0.6, 0, W - t * 1.2, t);
      if (s === 'g') bar(t * 0.6, (H - t) / 2, W - t * 1.2, t);
      if (s === 'd') bar(t * 0.6, H - t, W - t * 1.2, t);
      if (s === 'f') bar(0, t * 0.6, t, H / 2 - t * 0.8);
      if (s === 'b') bar(W - t, t * 0.6, t, H / 2 - t * 0.8);
      if (s === 'e') bar(0, H / 2 + t * 0.2, t, H / 2 - t * 0.8);
      if (s === 'c') bar(W - t, H / 2 + t * 0.2, t, H / 2 - t * 0.8);
    }
    x += widthOf(ch) + gap;
  }
  ctx.restore();
};

export interface DevelopOptions { mirror?: boolean; flash?: boolean; stamp?: Date | null; long?: number; leak?: boolean }

export const develop = (src: CanvasImageSource, sw: number, sh: number, opts: DevelopOptions = {}): HTMLCanvasElement => {
  const { mirror = false, flash = false, stamp = null, long = 1440, leak = Math.random() < 0.2 } = opts;

  // Crop to a 3:4 print (4:3 when the phone was held sideways)
  const ratio = sw > sh ? 4 / 3 : 3 / 4;
  let cw = sw, ch = sw / ratio;
  if (ch > sh) { ch = sh; cw = sh * ratio; }
  const scale = Math.min(1, long / Math.max(cw, ch));
  const c = canvasOf(cw * scale, ch * scale);
  const w = c.width, h = c.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  ctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Cheap plastic lens: mix in a softer copy
  const soft = canvasOf(w / 2.6, h / 2.6);
  soft.getContext('2d')!.drawImage(c, 0, 0, soft.width, soft.height);
  ctx.globalAlpha = 0.4;
  ctx.drawImage(soft, 0, 0, w, h);
  ctx.globalAlpha = 1;

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const half = Math.hypot(w, h) / 2;
  const fall = flash ? 0.6 : 0.4, lift = flash ? 1.16 : 1.03;
  const offset = (Math.random() * 65536) | 0;
  for (let y = 0, i = 0; y < h; y++) {
    const dy = (y - h * 0.48) / half;
    const row = (y >> 1) * 1741 + offset;
    for (let x = 0; x < w; x++, i += 4) {
      const dx = (x - w / 2) / half;
      const r2 = dx * dx + dy * dy;
      const edge = r2 < 0.12 ? 0 : Math.min(1, (r2 - 0.12) / 0.88);
      const light = lift * (1 - fall * edge * (1.3 - 0.3 * edge));
      let r = d[i] * light, g = d[i + 1] * light, b = d[i + 2] * light;
      const l = 0.3 * r + 0.59 * g + 0.11 * b;
      r = curves.r[clamp(l + (r - l) * 1.14) | 0];
      g = curves.g[clamp(l + (g - l) * 1.10) | 0];
      b = curves.b[clamp(l + (b - l) * 1.10) | 0];
      const n = (grain[(row + (x >> 1)) & 65535] * 0.75 + grain[(row * 3 + x) & 65535] * 0.3) * (l > 190 ? 0.55 : 1);
      d[i] = r + n; d[i + 1] = g + n; d[i + 2] = b + n;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Glow around bright lights, tinted warm
  const glow = canvasOf(w / 14, h / 14);
  const gx = glow.getContext('2d', { willReadFrequently: true })!;
  gx.drawImage(c, 0, 0, glow.width, glow.height);
  const gi = gx.getImageData(0, 0, glow.width, glow.height);
  for (let i = 0; i < gi.data.length; i += 4) {
    const l = Math.max(gi.data[i], gi.data[i + 1]);
    const k = Math.max(0, (l - 195) / 60);
    gi.data[i] = 255 * k; gi.data[i + 1] = 130 * k; gi.data[i + 2] = 60 * k;
  }
  gx.putImageData(gi, 0, 0);
  const wide = canvasOf(glow.width / 2, glow.height / 2);
  wide.getContext('2d')!.drawImage(glow, 0, 0, wide.width, wide.height);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.3;
  ctx.drawImage(wide, 0, 0, w, h);
  ctx.globalAlpha = 1;

  if (leak) {
    const right = Math.random() < 0.5;
    const ly = h * (0.15 + Math.random() * 0.6);
    const g = ctx.createRadialGradient(right ? w : 0, ly, 0, right ? w : 0, ly, w * 0.6);
    g.addColorStop(0, 'rgba(255,110,30,.75)');
    g.addColorStop(0.4, 'rgba(255,70,20,.28)');
    g.addColorStop(1, 'rgba(255,40,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.globalCompositeOperation = 'source-over';
  if (stamp) drawStamp(ctx, w, h, stamp);
  return c;
};

// The same shot without the film look: light and colour corrected, then sharpened. No grain, stamp or leaks.
export const enhance = (src: CanvasImageSource, sw: number, sh: number, mirror = false, long = 2560): HTMLCanvasElement => {
  const ratio = sw > sh ? 4 / 3 : 3 / 4;
  let cw = sw, ch = sw / ratio;
  if (ch > sh) { ch = sh; cw = sh * ratio; }
  const scale = Math.min(1, long / Math.max(cw, ch));
  const c = canvasOf(cw * scale, ch * scale);
  const w = c.width, h = c.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  ctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  // Measure the photo: how dark, how bright, and any colour cast
  const hist = new Uint32Array(256), sum = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < d.length; i += 28) {
    hist[(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) | 0]++;
    sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2];
    n++;
  }
  const level = (share: number) => { let t = 0; for (let v = 0; v < 256; v++) { t += hist[v]; if (t >= share * n) return v; } return 255; };
  const black = Math.min(20, level(0.005)), white = Math.max(200, level(0.995));
  const mid = Math.max(0.05, Math.min(0.95, (level(0.5) - black) / (white - black)));
  const gamma = Math.max(0.78, Math.min(1.08, Math.log(0.45) / Math.log(mid))); // mostly brightens, never washes out
  const grey = (sum[0] + sum[1] + sum[2]) / 3 || 1;
  const lut = sum.map(s => {
    const balance = Math.max(0.95, Math.min(1.05, 1 + (grey / (s || 1) - 1) * 0.25)); // only a nudge, to protect skin tones and party lights
    return Uint8ClampedArray.from({ length: 256 }, (_, v) => {
      const t = Math.pow(Math.max(0, Math.min(1, (v * balance - black) / (white - black))), gamma);
      return 255 * (t + (t * t * (3 - 2 * t) - t) * 0.06);
    });
  });

  // Sharpen by adding back the difference from a slightly blurred copy
  const small = canvasOf(w / 2, h / 2);
  small.getContext('2d')!.drawImage(c, 0, 0, small.width, small.height);
  const blur = canvasOf(w, h);
  const bx = blur.getContext('2d', { willReadFrequently: true })!;
  bx.drawImage(small, 0, 0, w, h);
  const b = bx.getImageData(0, 0, w, h).data;
  for (let i = 0; i < d.length; i += 4) {
    let edge = 0.3 * (d[i] - b[i]) + 0.59 * (d[i + 1] - b[i + 1]) + 0.11 * (d[i + 2] - b[i + 2]);
    edge = Math.abs(edge) < 2.5 ? 0 : Math.max(-18, Math.min(18, edge * 0.7)); // ignore noise in dark areas
    const r = lut[0][d[i]] + edge, g = lut[1][d[i + 1]] + edge, bl = lut[2][d[i + 2]] + edge;
    const l = 0.3 * r + 0.59 * g + 0.11 * bl;
    const dull = 1 - (Math.max(r, g, bl) - Math.min(r, g, bl)) / 255;
    const k = 1 + 0.07 * dull; // lifts dull colours more than strong ones
    d[i] = l + (r - l) * k; d[i + 1] = l + (g - l) * k; d[i + 2] = l + (bl - l) * k;
  }
  ctx.putImageData(img, 0, 0);
  return c;
};

const HD_BYTES = 2_600_000; // leaves room for the film copy inside one upload
export const exportHd = async (c: HTMLCanvasElement) => {
  let blob = await toJpeg(c, 0.84);
  for (const q of [0.72, 0.58]) if (blob.size > HD_BYTES) blob = await toJpeg(c, q);
  return blob.size > HD_BYTES ? undefined : blob.arrayBuffer();
};

const toJpeg = (c: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((ok, fail) => c.toBlob(b => (b ? ok(b) : fail(new Error('Could not save the photo'))), 'image/jpeg', quality));

// The full print, plus a small copy so the album loads fast on mobile data
export const exportPrint = async (print: HTMLCanvasElement) => {
  const k = Math.min(1, 520 / Math.max(print.width, print.height));
  const small = canvasOf(print.width * k, print.height * k);
  const sx = small.getContext('2d')!;
  sx.imageSmoothingQuality = 'high';
  sx.drawImage(print, 0, 0, small.width, small.height);
  const [full, thumb] = await Promise.all([toJpeg(print, 0.76), toJpeg(small, 0.68)]);
  return { full: await full.arrayBuffer(), thumb: await thumb.arrayBuffer() };
};

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => fail(new Error('That picture could not be opened.'));
    im.src = src;
  });
