import type { OreKind } from '../game/equipment';
import { heroPortraitImage, type HeroKind } from '../game/native-hero-data';
import { heroRosterIcon } from './roster-art';

export const oreImage = (kind: OreKind) =>
  `<img src="/assets/hud-native/v19/smith-${kind}.png" alt="">`;

/** Native hero roster portraits in HUD panels; King retains the pinned v1 portrait contract. */
export const heroPortrait = (kind: HeroKind, mode?: 'ground' | 'air') =>
  kind === 'king' ? heroPortraitImage('king') : heroRosterIcon(kind, mode);
export const nativeItemImage = (slug: string, cls = '') =>
  `<img class="${cls}" src="/assets/catalog-native/roster/equipment-${slug}.png" alt="">`;
