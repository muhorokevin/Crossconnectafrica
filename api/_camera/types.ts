export interface CameraEvent {
  code: string;
  name: string;
  event_date: string;
  shots_per_guest: number; // 0 = unlimited
  reveal_mode: 'live' | 'timed';
  reveal_at: string | null;
  is_open: boolean;
  sell_film: boolean;
  view_code: string; // for invite links: look, but no taking photos
  created_at: string;
  photo_count?: number;
}

export interface CameraPhoto {
  id: string;
  event_code: string;
  guest_id: string;
  guest_name: string;
  status: 'pending' | 'ready';
  created_at: string;
}

export interface FilmOrder {
  reference: string;
  event_code: string;
  event_name: string;
  guest_id: string;
  photos: number;
  amount_kes: number;
  status: 'pending' | 'paid';
  created_at?: string;
}

export interface ShopOrder {
  reference: string;
  items: { id: string; name: string; qty: number; kes: number }[]; // kes is the price of one
  amount_kes: number;
  name: string;
  phone: string;
  email: string;
  delivery: 'pickup' | 'nairobi' | 'kenya';
  address: string;
  note: string;
  pay: 'online' | 'later';
  company: string; // for the eTIMS invoice, if they want one
  kra_pin: string;
  etims_no: string;
  etims_pdf: boolean; // is there a file in shop_invoices?
  is_test: boolean;
  status: 'pending' | 'paid' | 'done' | 'cancelled';
  created_at: string;
  paid_at: string | null;
}

export type ReserveResult = 'ok' | 'done' | 'missing' | 'conflict' | 'closed' | 'full' | 'limit';

export interface Store {
  ping(): Promise<void>;
  listEvents(): Promise<CameraEvent[]>;
  getEvent(code: string): Promise<CameraEvent | null>;
  getEventByInvite(viewCode: string): Promise<CameraEvent | null>;
  createEvent(e: CameraEvent): Promise<void>;
  updateEvent(code: string, patch: Partial<CameraEvent>): Promise<void>;
  deleteEvent(code: string): Promise<void>;
  reserve(p: { id: string; code: string; guest: string; name: string; max: number }): Promise<ReserveResult>;
  markReady(id: string): Promise<void>;
  listPhotos(code: string, includePending?: boolean): Promise<CameraPhoto[]>;
  getPhoto(id: string): Promise<CameraPhoto | null>;
  deletePhotoRow(id: string): Promise<void>;
  createOrder(o: FilmOrder): Promise<void>;
  getOrder(reference: string): Promise<FilmOrder | null>;
  markPaid(reference: string): Promise<void>;
  boughtPhotos(code: string, guest: string): Promise<number>;
  sales(code: string): Promise<{ orders: number; kes: number; codes: { code: string; kes: number; at: string }[] }>;
  putFile(path: string, bytes: Uint8Array): Promise<void>;
  deleteFiles(paths: string[]): Promise<void>;
  signUrls(paths: string[]): Promise<Record<string, string>>;
  hit(key: string, seconds: number): Promise<number>; // counts a request, for slowing down abuse
  createShopOrder(o: ShopOrder): Promise<void>;
  getShopOrder(reference: string): Promise<ShopOrder | null>;
  listShopOrders(): Promise<ShopOrder[]>;
  findShopOrders(start: string): Promise<ShopOrder[]>;
  saveInvoice(reference: string, no: string, pdf: string): Promise<void>; // pdf is base64, or empty to leave it alone
  getInvoice(reference: string): Promise<string | null>;
  setShopNote(reference: string, note: string): Promise<void>;
  moveShopOrder(reference: string, from: ShopOrder['status'], to: ShopOrder['status']): Promise<void>;
}
