import { isSquad, SQUADS, type SquadKind } from '../game/squads';
import { isSpellKind, type TroopKind, type SpellKind } from '../game/data';
import { TROOP_SOURCE } from '../game/native-units';
import { HERO_SOURCE, PET_SOURCE, type HeroKind, type PetKind } from '../game/native-hero-data';
import { SPELL_NAMES } from '../game/troop-progression';

/** Roster cards use the source table's standalone UI icon, separate from world art. */
export function rosterIcon(kind: string) {
  if (isSquad(kind)) return '/' + SQUADS[kind].icon;
  const spell = isSpellKind(kind);
  const name = spell
    ? SPELL_NAMES[kind]
    : Object.hasOwn(TROOP_SOURCE, kind)
      ? TROOP_SOURCE[kind as TroopKind]
      : undefined;
  if (!name) return undefined;
  return iconPath(spell ? 'spell' : 'troop', name);
}

export const heroRosterIcon = (kind: HeroKind, mode?: 'ground' | 'air') =>
  kind === 'warden' && mode === 'air'
    ? '/assets/hud-native/v19/deployment-warden-air.png'
    : iconPath('hero', HERO_SOURCE[kind]);
export const petRosterIcon = (kind: PetKind) => iconPath('pet', PET_SOURCE[kind]);

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** The info screen uses BigPicture. Two exports are also present on the results screen. */
export function unitPortrait(kind: TroopKind | SpellKind | SquadKind) {
  if (isSquad(kind)) return '/' + SQUADS[kind].portrait;
  if (isSpellKind(kind)) return rosterIcon(kind)!;
  const picture =
    kind === 'archer' || kind === 'wizard'
      ? `result-${kind}.png`
      : `units/${slug(TROOP_SOURCE[kind])}.webp`;
  return `/assets/hud-native/v19/${picture}`;
}

function iconPath(category: 'hero' | 'spell' | 'troop' | 'pet', name: string) {
  return `/assets/catalog-native/roster/${category}-${slug(name)}.png`;
}

/** Workshop cards and self-destruct controls use distinct exports from the siege slot. */
export function siegeIcon(kind: TroopKind, role: 'train' | 'release') {
  return `/assets/hud-native/v19/siege-${role}-${slug(TROOP_SOURCE[kind])}.png`;
}
