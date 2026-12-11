// Saving photos: one at a time, or the whole album as a zip.
import { CamPhoto } from './api';

export const saveBlob = (blob: Blob, filename: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
};

const fetchBlob = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error('A photo could not be downloaded. Please try again.');
  return r.blob();
};

// On phones this opens the share sheet, where "Save image" puts it in the photo gallery
export type Look = 'film' | 'hd';
const linkOf = (p: CamPhoto, look: Look) => (look === 'hd' && p.hd) || p.url;

export const savePhoto = async (p: CamPhoto, look: Look) => {
  const blob = await fetchBlob(linkOf(p, look));
  const file = new File([blob], `cca-${p.id.slice(0, 8)}${look === 'hd' && p.hd ? '-hd' : ''}.jpg`, { type: 'image/jpeg' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e: any) { if (e?.name === 'AbortError') return; }
  }
  saveBlob(file, file.name);
};

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

// JPEGs are already compressed, so the zip simply stores them
export const downloadAll = async (photos: CamPhoto[], name: string, look: Look, progress: (done: number) => void) => {
  const parts: BlobPart[] = [];
  const index: BlobPart[] = [];
  let offset = 0, indexSize = 0, done = 0;
  const list = [...photos].reverse(); // oldest first

  const add = (filename: string, at: Date, crc: number, blob: Blob) => {
    const n = new TextEncoder().encode(filename);
    const time = (at.getHours() << 11) | (at.getMinutes() << 5) | (at.getSeconds() >> 1);
    const date = ((at.getFullYear() - 1980) << 9) | ((at.getMonth() + 1) << 5) | at.getDate();
    const shared = (v: DataView, o: number) => {
      v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 4, 0, true);
      v.setUint16(o + 6, time, true); v.setUint16(o + 8, date, true); v.setUint32(o + 10, crc, true);
      v.setUint32(o + 14, blob.size, true); v.setUint32(o + 18, blob.size, true); v.setUint16(o + 22, n.length, true);
    };
    const head = new DataView(new ArrayBuffer(30));
    head.setUint32(0, 0x04034b50, true); shared(head, 4);
    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true); entry.setUint16(4, 20, true); shared(entry, 6); entry.setUint32(42, offset, true);
    parts.push(head.buffer as ArrayBuffer, n, blob);
    index.push(entry.buffer as ArrayBuffer, n);
    offset += 30 + n.length + blob.size;
    indexSize += 46 + n.length;
  };

  for (let i = 0; i < list.length; i += 4) {
    const batch = await Promise.all(list.slice(i, i + 4).map(async p => {
      const blob = await fetchBlob(linkOf(p, look));
      const crc = crc32(new Uint8Array(await blob.arrayBuffer()));
      progress(++done);
      return { p, blob, crc };
    }));
    batch.forEach(({ p, blob, crc }, k) => {
      const who = p.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim();
      add(`${String(i + k + 1).padStart(4, '0')}${who ? ' ' + who : ''}.jpg`, new Date(p.at), crc, blob);
    });
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, list.length, true); end.setUint16(10, list.length, true);
  end.setUint32(12, indexSize, true); end.setUint32(16, offset, true);
  saveBlob(new Blob([...parts, ...index, end.buffer as ArrayBuffer], { type: 'application/zip' }), `${name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'album'}${look === 'hd' ? ' HD' : ''}.zip`);
};
