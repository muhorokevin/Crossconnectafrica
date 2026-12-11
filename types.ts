export interface ItineraryItem {
  id: string;
  time: string;
  activity: string;
  category: 'spiritual' | 'physical' | 'social' | 'leisure';
  description: string;
}

export interface GeneratedItinerary {
  title: string;
  items: ItineraryItem[];
  theme: string;
  estimatedCost: number;
}

export type ClientType = 'school' | 'corporate';

export interface Service {
  id: string;
  title: string;
  tagline: string;
  description: string;
  image: string;
  basePrice: number;
  features: string[];
}

export interface Event {
  id: string;
  title: string;
  date: string; // ISO date
  month: string; // Display Month
  location: string;
  price: number;
  seatsAvailable: number;
  image: string;
  description: string;
  gift: string; // The "Free" gift
  includes: string[];
  addons: { name: string; price: number }[];
}

export type ShopSectionId = 'fire_safety' | 'first_aid' | 'tactical_hiking' | 'ministry_merch';

export interface Product {
  id: string;
  name: string;
  category: string;
  sectionId?: ShopSectionId;
  price: string;
  description: string;
  valueProp: string;
  image: string;
  specs?: string[];
  certBadge?: string;
  sku?: string;
  stockStatus?: 'In Stock' | 'Fast Dispatch' | 'Pre-Order' | 'Bulk Available';
  unit?: string;
  isBundle?: boolean;
  impactLabel?: string; // e.g., "Supports Children's Home Outreach"
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export enum ViewState {
  HOME = 'HOME',
  ABOUT = 'ABOUT',
  GALLERY = 'GALLERY',
  ADVENTURE_BUILDER = 'ADVENTURE_BUILDER',
  CALCULATOR = 'CALCULATOR',
  EVENTS = 'EVENTS',
  SHOP = 'SHOP',
  CONTACT = 'CONTACT',
  PRIVACY_POLICY = 'PRIVACY_POLICY',
  TERMS_OF_SERVICE = 'TERMS_OF_SERVICE',
  LIABILITY_WAIVER = 'LIABILITY_WAIVER',
  SERVICE = 'SERVICE',
  PARENTAL_CONSENT = 'PARENTAL_CONSENT',
  CAMERA = 'CAMERA',
  ORDERS = 'ORDERS',
  ORDER = 'ORDER'
}
