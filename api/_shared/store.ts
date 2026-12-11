import { HttpError } from './http.js';
import { supabaseStore } from '../_camera/supabase.js';
import type { Store } from '../_camera/types.js';

export const getStore = async (): Promise<Store> => {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (SUPABASE_URL && SUPABASE_SECRET_KEY) return supabaseStore(SUPABASE_URL, SUPABASE_SECRET_KEY);
  if (process.env.CAMERA_LOCAL === '1') return (await import('../_camera/memory.js')).memoryStore;
  throw new HttpError(503, 'The camera is not switched on yet. Please check back soon.', 'setup');
};

