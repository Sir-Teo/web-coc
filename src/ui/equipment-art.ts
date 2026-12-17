import type { EquipmentKind, OreKind } from '../game/equipment';
import { heroPortraitImage, type HeroKind } from '../game/native-hero-data';
import { heroRosterIcon } from './roster-art';

const EQUIPMENT_NATIVE_SLUG: Partial<Record<EquipmentKind, string>> = {
  puppet: 'barbarian-puppet',
  vial: 'rage-vial',
  boots: 'earthquake-boots',
};
export const gearImage = (kind: EquipmentKind | OreKind, cls = '') => {
  const nativeSlug = EQUIPMENT_NATIVE_SLUG[kind as EquipmentKind];
  return nativeSlug
    ? `<img class="${cls}" src="/assets/catalog-native/roster/equipment-${nativeSlug}.png" alt="">`
    : `<img class="${cls}" src="/assets/equipment/${kind}-v1.webp" alt="">`;
};
/** Native hero roster portraits in HUD panels; King retains the pinned v1 portrait contract. */
const HERO_PORTRAIT: Record<HeroKind, string> = {
  king: heroPortraitImage('king'),
  queen: heroRosterIcon('queen'),
  prince: heroRosterIcon('prince'),
  warden: heroRosterIcon('warden'),
  champion: heroRosterIcon('champion'),
  duke: heroRosterIcon('duke'),
};
export const heroPortrait = (kind: HeroKind) => HERO_PORTRAIT[kind];
export const nativeItemImage = (slug: string, cls = '') =>
  `<img class="${cls}" src="/assets/catalog-native/roster/equipment-${slug}.png" alt="">`;
