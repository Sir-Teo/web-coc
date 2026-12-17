import heroic from '../../reference/troops/heroic-19.json' with { type: 'json' };
import { TROOP_SOURCE } from './native-units';
import laboratory from '../../reference/troops/laboratory-17.json' with { type: 'json' };
import catalog from '../../reference/troops/catalog.json' with { type: 'json' };
import research from '../../reference/troops/research-19.json' with { type: 'json' };
import type { SpellKind, TroopKind } from './data';

/**
 * Every original level of the troops and spells this game trains. See
 * reference/troops/README.md; a row describes its destination level, and its price and
 * duration are what reaching that level costs.
 */
export interface TroopLevel {
  level: number;
  hp: number;
  dps: number;
  housing: number;
  laboratory: number;
  cost: number;
  seconds: number;
  resource: 'gold' | 'elixir' | 'dark';
  /** The Healer alone heals, which the source carries as a negative damage rate. */
  heal?: number;
  /** Wall Breakers and Balloons alone damage what they die on. */
  deathDamage?: number;
}
export interface RosterEntry {
  /** Barracks, Dark Barracks or Siege Workshop. */
  building: string;
  /** A paid, temporary upgrade of an ordinary troop rather than a troop of its own. */
  superTroop: boolean;
  /** Production building level that unlocks it. */
  barracks: number;
  /** Town Hall the source says first offers it. */
  townhall: number;
  levels: readonly TroopLevel[];
}
// Apply price revisions before appending destinations. Keep the archive intact for replays.
function withResearch<T extends { levels: readonly { level: number }[] }>(
  roster: Record<string, T>,
  prices: Record<string, Record<number, { cost: number; seconds: number }>>,
  destinations: Record<string, T['levels'][number]>,
): Readonly<Record<string, T>> {
  const updated = { ...roster };
  for (const [name, changes] of Object.entries(prices)) {
    const entry = roster[name];
    updated[name] = {
      ...entry,
      levels: entry.levels.map((row) =>
        changes[row.level] ? { ...row, ...changes[row.level] } : row,
      ),
    };
  }
  for (const [name, destination] of Object.entries(destinations)) {
    const entry = updated[name];
    updated[name] = { ...entry, levels: [...entry.levels, destination] };
  }
  return updated;
}

/** Every producible troop the source defines, by its original name. */
export const TROOP_ROSTER = withResearch(
  catalog.roster as unknown as Record<string, RosterEntry>,
  research.roster,
  laboratory.roster as Record<string, TroopLevel>,
);
// The combat roster and the Laboratory use the same client character keys.
export const TROOP_NAMES: Readonly<Record<TroopKind, string>> = TROOP_SOURCE;
export const TROOP_LEVELS = Object.fromEntries(
  Object.entries(TROOP_NAMES).map(([kind, name]) => [kind, TROOP_ROSTER[name].levels]),
) as Readonly<Record<TroopKind, readonly TroopLevel[]>>;
export const troopProgression = (kind: TroopKind, level: number) => TROOP_LEVELS[kind][level - 1];
/** Highest level the Laboratory can research, per troop. */
export const maxTroopLevelFor = (kind: TroopKind) => TROOP_LEVELS[kind].length;
export const MAX_TROOP_LEVEL = Math.max(...Object.values(TROOP_LEVELS).map((r) => r.length));

/** Mechanical columns a spell carries, in tiles and seconds. Absent means the source has
 * no such column for that spell, which is different from a column that is zero. */
export interface SpellMechanics {
  radius?: number;
  pulses?: number;
  interval?: number;
  deploy?: number;
  buildingDamage?: number;
  troopDamage?: number;
  preferredDamage?: number;
  freeze?: number;
  freezeOuter?: number;
  boost?: number;
  speedBoost?: number;
  speedBoost2?: number;
  attackSpeedBoost?: number;
  damageBoost?: number;
  poisonDps?: number;
  invisibility?: number;
  jump?: number;
  /** Housing space of copies the Clone Spell makes, and how long a copy lives. */
  duplicateHousing?: number;
  duplicateLifetime?: number;
  /** Housing space the Recall Spell may take back into the hand. */
  recallHousing?: number;
  /** Fraction of its maximum a revived hero returns with, and how far the spell reaches. */
  resurrect?: number;
  targeting?: number;
  stun?: number;
}
export interface SpellLevel {
  level: number;
  housing: number;
  laboratory: number;
  damage: number;
  heal: number;
  damageBoost: number;
  speedBoost: number;
  cost: number;
  seconds: number;
  resource: 'gold' | 'elixir' | 'dark';
  mechanics?: SpellMechanics;
}
export interface SpellRosterEntry {
  /** Spell Factory or Dark Spell Factory. */
  building: string;
  /** The Earthquake alone names one: it hits Walls five times as hard. */
  preferredTarget: string;
  /** What this spell cannot touch, read from the source rather than assumed. */
  immune: readonly string[];
  /** Factory level that unlocks it. */
  forge: number;
  levels: readonly SpellLevel[];
}
/** Every producible spell the source defines, by its original name. */
export const SPELL_ROSTER = withResearch(
  { ...catalog.spellRoster, ...heroic.spellRoster } as unknown as Record<string, SpellRosterEntry>,
  research.spellRoster,
  laboratory.spellRoster as Record<string, SpellLevel>,
);
/** The original record behind each local spell key. */
/**
 * The nine released spells come from the catalog map; the native roster added the rest, whose
 * rows the same pinned source already carries under their client names.
 */
const NATIVE_SPELL_NAMES = {
  totem: 'Totem Spell',
  poison: 'Poison',
  earthquake: 'Earthquake',
  haste: 'Haste',
  skeleton: 'Skeleton Spell',
  bat: 'Bat Spell',
  overgrowth: 'Overgrowth',
  iceblock: 'Ice Block',
  angry: 'AngrySpell',
  heroic: 'Heroic Spell',
} as const;
export const SPELL_NAMES = { ...catalog.spells, ...NATIVE_SPELL_NAMES } as Readonly<
  Record<SpellKind, string>
>;
export const SPELL_LEVELS = Object.fromEntries(
  Object.entries(SPELL_NAMES).map(([kind, name]) => [kind, SPELL_ROSTER[name].levels]),
) as Readonly<Record<SpellKind, readonly SpellLevel[]>>;
export const spellProgression = (kind: SpellKind, level: number) => SPELL_LEVELS[kind][level - 1];
export const maxSpellLevelFor = (kind: SpellKind) => SPELL_LEVELS[kind].length;
export const archivedTroopLimit = (kind: TroopKind) =>
  catalog.roster[TROOP_NAMES[kind] as keyof typeof catalog.roster].levels.length;
export const archivedSpellLimit = (kind: SpellKind) =>
  catalog.spellRoster[SPELL_NAMES[kind] as keyof typeof catalog.spellRoster]?.levels.length ?? 0;
export const MAX_SPELL_LEVEL = Math.max(...Object.values(SPELL_LEVELS).map((r) => r.length));
