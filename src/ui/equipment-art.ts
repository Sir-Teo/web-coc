import type { OreKind } from '../game/equipment';
import { heroPortraitImage, type HeroKind } from '../game/native-hero-data';
import { fieldIcons, statArt, statIcons } from './unit-stat-art';
import { heroRosterIcon } from './roster-art';

export const oreImage = (kind: OreKind) =>
  `<img src="/assets/hud-native/v19/smith-${kind}.png" alt="">`;

/** Native hero roster portraits in HUD panels; King retains the pinned v1 portrait contract. */
export const heroPortrait = (kind: HeroKind, mode?: 'ground' | 'air') =>
  kind === 'king' ? heroPortraitImage('king') : heroRosterIcon(kind, mode);
export const nativeItemIcon = (slug: string) => `/assets/catalog-native/roster/equipment-${slug}.png`;
export const nativeItemImage = (slug: string, cls = '') =>
  `<img class="${cls}" src="${nativeItemIcon(slug)}" alt="">`;

// The stat_icon field is populated at runtime. Share the unit and spell
// artwork for equivalent attributes and keep a generic ability icon for others.
const equipmentIcons: Record<string, string> = {
  'Hitpoint increase': 'hp',
  'Maximum bonus HP': 'hp',
  'Hitpoint recovery': 'heal_hero',
  'Recall healing': 'heal_hero',
  'Recall capacity': 'capacity_housing',
  'Healing per counter': 'heal_hero',
  'Healing per hit': 'heal_hero',
  'Regeneration per pulse': 'heal_hero',
  'Ability healing': 'heal_hero',
  'Health bonus': 'hp_percentage',
  'Maximum health bonus': 'hp_percentage',
  'Damage absorbed': 'hp',
  'Attack speed': 'attack_speed',
  'Attack interval while active': 'attack_speed',
  'Dash speed': 'unitSpeed',
  'Movement speed boost': 'unitSpeed',
  'Movement bonus': 'unitSpeed',
  'Chain reach': 'range',
  'Additional chain targets': 'targets',
  'Queen copies': 'spawntroops',
  'Snake level': 'spawntroops',
  Projectiles: 'burst_amount',
  Pulses: 'burst_amount',
  Range: 'range',
  Interval: 'stun_duration',
  Duration: 'stun_duration',
};

export function equipmentStatIcon(label: string) {
  if (label === 'Target slowdown' || label === 'Slowdown')
    return '/assets/hud-native/v19/smith-freeze_percentage.png';
  if (label === 'Invisibility duration') return '/assets/hud-native/v19/smith-invisibility.png';
  const shared = equipmentIcons[label] ?? statIcons[label] ?? fieldIcons[label];
  if (shared) return statArt(shared);
  if (/radius$/i.test(label)) return statArt('damage_radius');
  if (/ summoned$|^Summoned /.test(label)) return statArt('spawntroops');
  if (/ (duration|interval|time|delay)$/.test(label)) return statArt('stun_duration');
  if (/damage/i.test(label)) return statArt('damage');
  return '/assets/hud-native/v19/smith-troop_ability.png';
}
