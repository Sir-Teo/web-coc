import { SQUAD_KEYS, squadHousing, type SquadLevels } from './squads';
import { isSiege } from './special-troops';
import { TROOPS, SPELLS, TROOP_KEYS, SPELL_KEYS, LATE_TROOP_KEYS, type TroopKind, type SpellKind } from './data';
import { EXTRA_TROOP_KINDS } from './extra-troops';
import type { Army, Battle, SpellBook, Save } from './model';
import type { HeroKind, PetKind, WardenMode } from './native-hero-data';

/** A hero a Quick army attacks with: its two items and its pet, as they were saved. */
export interface PresetHero {
  kind: HeroKind;
  items: string[];
  pet?: PetKind;
  wardenMode?: WardenMode;
}
/** Requested reinforcements, separate from the troops owned by a village. */
export interface CastlePlan {
  troops: [TroopKind, number][];
  spells: [SpellKind, number][];
}
export interface ArmyPreset {
  castle?: CastlePlan;
  name: string;
  army: Army;
  spells: SpellBook;
  /** The hero lineup, in slot order (absent in presets saved before heroes were kept). */
  heroes?: PresetHero[];
}
/** Apply the same insertion to per-slot metadata as to the saved recipes.
 * Empty slots can have unsaved name drafts. Keep missing entries sparse. */
export function moveSlotEntries<T>(map: Map<number, T>, from: number, to: number) {
  if (from === to || !Number.isInteger(from) || !Number.isInteger(to)) return;
  const step = Math.sign(to - from);
  const previous = new Map(map);
  map.clear();
  for (const [slot, value] of previous) {
    const shifted = slot >= Math.min(from, to) && slot <= Math.max(from, to);
    map.set(slot === from ? to : shifted ? slot - step : slot, value);
  }
}

/** Replays keep the original roster for deterministic state hashes. Later units
 * count as zero. Recall can return troops, so callers apply their own adjustment. */
export const deployedCount = (battle: Pick<Battle, 'carriedArmy' | 'remaining'>, kind: keyof Army) =>
  (battle.carriedArmy[kind] ?? 0) - (battle.remaining[kind] ?? 0);

export function deployedSquadHousing(battle: Battle) {
  if (!battle.nativeDeploymentAccounting) return 0;
  return squadHousing(battle.carriedArmy, battle.squadLevels) -
    squadHousing(battle.remaining, battle.squadLevels);
}

// A historical book omits spells introduced after the recording.
export const castCount = (battle: Pick<Battle, 'carried' | 'spells'>, kind: SpellKind) =>
  Math.max(0, (battle.carried[kind] ?? 0) - (battle.spells[kind] ?? 0));

export const ARMY_KEYS = [...TROOP_KEYS, ...SQUAD_KEYS];
export const unitsThatFit = (free: number, size: number) => Math.max(0, Math.floor(free / size));
export const armySpace = (army: Army, levels?: SquadLevels) =>
  squadHousing(army, levels) + TROOP_KEYS.reduce((n, k) => n + (isSiege(k) ? 0 : (army[k] ?? 0) * TROOPS[k].space), 0);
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
