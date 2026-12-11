import React, { useState } from 'react';
import {
  Backpack, Bandage, BedSingle, Bone, BriefcaseMedical, Car, Compass, Cross, Droplet, FireExtinguisher, Flashlight,
  Footprints, GlassWater, HeartPulse, House, Layers, Megaphone, Package, Shirt, Sun, Tent, Wind, Wrench
} from 'lucide-react';
import { Product } from '../../types';

type Icon = React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
// Products without a real photo of the item get an icon instead of an unrelated stock picture
const ICONS: Record<string, Icon> = {
  'pack-small-office': Package, 'pack-school-church': Package, 'pack-home-safety': House, 'pack-vehicle-safety': Car,
  'fire-blanket-12': Layers, 'fire-blanket-18': Layers, 'fire-smoke-hood': Wind, 'fire-drill-megaphone': Megaphone,
  'fa-trauma-bag-stocked': BriefcaseMedical, 'fa-cat-tourniquet': Droplet, 'fa-cpr-pocket-mask': HeartPulse,
  'fa-splint-flexible': Bone, 'fa-burn-kit-large': Bandage, 'fa-folding-stretcher': BedSingle,
  'tac-rucksack-65': Backpack, 'tac-headlamp-1200': Flashlight, 'tac-water-filter': GlassWater, 'tac-multitool-18': Wrench,
  'tac-bivy-sack': Tent, 'tac-trail-gaiters': Footprints, 'merch-bucket-hat': Sun
};
const SECTION_ICONS: Record<string, Icon> = { fire_safety: FireExtinguisher, first_aid: Cross, tactical_hiking: Compass, ministry_merch: Shirt };

const Visual: React.FC<{ product: Product; icon?: number; lazy?: boolean }> = ({ product, icon = 44, lazy = true }) => {
  const [failed, setFailed] = useState(false);
  if (product.image && !failed) {
    return <img src={product.image} alt={product.name} loading={lazy ? 'lazy' : undefined} onError={() => setFailed(true)} className="w-full h-full object-cover" />;
  }
  const I = ICONS[product.id] || SECTION_ICONS[product.sectionId || ''] || Package;
  return (
    <div role="img" aria-label={product.name} className="w-full h-full flex items-center justify-center bg-brand-sand text-brand-green/70">
      <I size={icon} strokeWidth={1.4} />
    </div>
  );
};

export default Visual;
