import { isSiege } from './special-troops';
import { TROOPS, SPELLS, TROOP_KEYS, SPELL_KEYS, LATE_TROOP_KEYS } from './data';
import { EXTRA_TROOP_KINDS } from './extra-troops';
import type { Army, SpellBook, Save } from './model';
import type { HeroKind, PetKind, WardenMode } from './native-hero-data';

export type ArmySection = 'troops' | 'spells' | 'siege';

/** A hero a Quick army attacks with: its two items and its pet, as they were saved. */
export interface PresetHero {
  kind: HeroKind;
  items: string[];
  pet?: PetKind;
  wardenMode?: WardenMode;
}
export interface ArmyPreset {
  name: string;
  army: Army;
  spells: SpellBook;
  /** Desired reinforcements stored with the army recipe. */
  castle?: CastleRequest;
  /** The hero lineup, in slot order (absent in presets saved before heroes were kept). */
  heroes?: PresetHero[];
  /** The player explicitly chose these slots, including any they left empty. */
  exactHeroLineup?: true;
}
export interface CastleRequest {
  maxLevelOnly?: true;
  troops: [keyof Army, number][];
  spells: [keyof SpellBook, number][];
}

export function validCastleRequest(value: unknown): value is CastleRequest {
  if (!value || typeof value !== 'object' || !('troops' in value) || !('spells' in value)) return false;
  const valid = (entries: unknown, keys: readonly string[]) => Array.isArray(entries) &&
    entries.length <= keys.length && entries.every(entry => Array.isArray(entry) && entry.length === 2 &&
      keys.includes(entry[0]) && Number.isInteger(entry[1]) && entry[1] > 0 && entry[1] < 1000) &&
    new Set(entries.map(entry => entry[0])).size === entries.length;
  if ('maxLevelOnly' in value && value.maxLevelOnly !== true) return false;
  return valid(value.troops, TROOP_KEYS) && valid(value.spells, SPELL_KEYS);
}

export const castleTroopSpace = (castle: CastleRequest) => castle.troops.reduce(
  (space, [kind, count]) => space + (isSiege(kind) ? 0 : TROOPS[kind].space * count), 0,
);
export const unitsThatFit = (free: number, size: number) => Math.max(0, Math.floor(free / size));
export const armySpace = (army: Army) =>
  TROOP_KEYS.reduce((n, k) => n + (isSiege(k) ? 0 : (army[k] ?? 0) * TROOPS[k].space), 0);
export const spellSpace = (spells: SpellBook) =>
  SPELL_KEYS.reduce((n, k) => n + (spells[k] ?? 0) * SPELLS[k].space, 0);
export const emptyArmy = () => Object.fromEntries(TROOP_KEYS.map((k) => [k, 0])) as Army;
export const emptySpells = (): SpellBook =>
  Object.fromEntries(SPELL_KEYS.map((k) => [k, 0])) as SpellBook;
/** Every spell at level one, for a village or recording that has no research yet. */
export const defaultSpellLevels = (): SpellBook =>
  Object.fromEntries(SPELL_KEYS.map((k) => [k, 1])) as SpellBook;
/** The name this game used for the same book before the native roster arrived. */
export const baseSpellLevels = defaultSpellLevels;
/** Spells added after the first three, which an older save has no field for. */
const LATE_SPELL_KEYS = SPELL_KEYS.filter(
  (kind) => kind !== 'rage' && kind !== 'heal' && kind !== 'lightning',
);

/** Add absent roster fields without repairing malformed imported values. */
export function expandArmyRoster(save: Partial<Save>) {
  const expand = (value: unknown, initial: number) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    const record = value as Record<string, unknown>;
    for (const kind of [...LATE_TROOP_KEYS, ...EXTRA_TROOP_KINDS])
      if (!Object.hasOwn(record, kind)) record[kind] = initial;
  };
  const expandSpells = (value: unknown, initial: number) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    const record = value as Record<string, unknown>;
    for (const kind of LATE_SPELL_KEYS) if (!Object.hasOwn(record, kind)) record[kind] = initial;
  };
  expand(save.army, 0);
  expand(save.lastArmy, 0);
  expand(save.troopLevels, 1);
  expandSpells(save.spells, 0);
  expandSpells(save.lastSpells, 0);
  expandSpells(save.spellLevels, 1);
  if (Array.isArray(save.armyPresets))
    for (const preset of save.armyPresets) {
      expand(preset?.army, 0);
      expandSpells(preset?.spells, 0);
    }
  if (Array.isArray(save.raidLog))
    for (const raid of save.raidLog) {
      expand(raid?.deployed, 0);
      expandSpells(raid?.spells, 0);
    }
}
