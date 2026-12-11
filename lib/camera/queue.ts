// Photos wait here until they are safely uploaded, so bad signal or closing the page does not lose them.
import { sendPhoto, ApiError } from './api';

export interface QueuedShot { id: string; code: string; name: string; full: ArrayBuffer; thumb: ArrayBuffer; hd?: ArrayBuffer; at: number }

const memory = new Map<string, QueuedShot>(); // used when the phone will not give us storage
let opening: Promise<IDBDatabase | null> | null = null;

const db = () => (opening ??= new Promise(ok => {
  try {
    const r = indexedDB.open('cca-camera', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('shots', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ok(null);
  } catch { ok(null); }
}));

const run = async <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> => {
  const d = await db();
  if (!d) return null;
  return new Promise(ok => {
    try {
      const tx = d.transaction('shots', mode);
      const r = fn(tx.objectStore('shots'));
      tx.oncomplete = () => ok(r.result);
      tx.onerror = tx.onabort = () => ok(null);
    } catch { ok(null); }
  });
};

export const addShot = async (s: QueuedShot) => {
  if ((await run('readwrite', st => st.put(s))) === null) memory.set(s.id, s);
};
const removeShot = async (id: string) => { memory.delete(id); await run('readwrite', st => st.delete(id)); };
export const shotsFor = async (code: string): Promise<QueuedShot[]> => {
  const saved = ((await run('readonly', st => st.getAll())) || []) as QueuedShot[];
  return [...saved, ...memory.values()].filter(s => s.code === code).sort((a, b) => a.at - b.at);
};

let busy = false;
// Sends everything waiting. Returns a message if the server turned a photo away for good.
export const sendWaiting = async (code: string): Promise<string | null> => {
  if (busy) return null;
  busy = true;
  let refused: string | null = null;
  try {
    for (const s of await shotsFor(code)) {
      try {
        await sendPhoto(s);
        await removeShot(s.id);
      } catch (e) {
        const err = e as ApiError;
        const final = [400, 403, 404, 413].includes(err.status) && err.reason !== 'retry';
        if (!final) break; // no signal or a hiccup: keep it and try again soon
        await removeShot(s.id);
        refused = err.message;
      }
    }
  } finally { busy = false; }
  return refused;
};
