import playground from '../../reference/hud/super-trials-19.json' with { type: 'json' };
import { superLevelOffset, superOriginal } from './special-troops';
import catalog from '../../reference/practice/catalog.json' with { type: 'json' };
import { emptyArmy, emptySpells } from './army';
import {
  SPELL_KEYS,
  TROOPS as TROOP_DEFINITIONS,
  TROOP_KEYS,
  type SpellKind,
  type TroopKind,
} from './data';
import { HERO_SOURCE, heroDefaultItems, type HeroKind } from './native-hero-data';
import type { HeroSetup } from './native-heroes';
import { TROOP_SOURCE } from './native-units';
import { SPELL_NAMES } from './troop-progression';
import { BUILD_MIN } from './grid';
import { BANNER_SIZE } from './decorations';
import type { SiegeCargoEntry } from './siege-cargo';
import type { Army, SpellBook } from './model';

/**
 * Practice Mode: the client's single-player Practice levels, each fought with the army it
 * provides instead of the player's own (logic/npcs.csv, imported by
 * scripts/import-native-practice.py). The villages are campaign stages 91 to 103 and 151 to 156. See
 * docs/PRACTICE-MODE.md.
 */
export interface PracticeLevel {
  id: string;
  name: string;
  /** The Town Hall that opens the level. */
  townHall: number;
  /** The stable one-based campaign stage. */
  stage: number;
  gold: number;
  elixir: number;
  /** Troops and siege machines deployable directly from the tray. */
  army: Army;
  spells: SpellBook;
  troopLevels: Army;
  spellLevels: SpellBook;
  heroes: HeroSetup[];
  /** Directly selectable cards in the order of the NPC's fixed army rows. */
  lineup: readonly PracticeUnit[];
  /** Clan Castle reinforcements carried by this lesson’s siege machine. */
  siegeCargo?: SiegeCargoEntry[];
  /** The first attempt's step-by-step guide (csv/deploy_steps.csv). */
  steps: PracticeStep[];
  /** Where each defending hero stands guard: the centre of its 2×2 hero flag. */
  heroFlags: { kind: HeroKind; x: number; y: number }[];
}
export type PracticeUnit = { troop: TroopKind } | { spell: SpellKind } | { hero: HeroKind };
/**
 * One step of a level's guide, on this game's grid (the client's tile plus `BUILD_MIN`). A
 * step asks for `count` of a `unit` (around `at`, within `radius` tiles), for a hero's
 * `ability`, or waits: for `duration` seconds or until the building at `waitFor` falls.
 */
export interface PracticeStep {
  name: string;
  /** The client's words, with its <cRRGGBB>…</c> colour markup. */
  text?: string;
  unit?: PracticeUnit;
  count: number;
  at?: { x: number; y: number };
  radius: number;
  /** The battle waits for the step: frozen, or at `slowdown` percent of its speed. */
  pause: boolean;
  slowdown?: number;
  /** Only the step's unit (nothing, while it waits) may be deployed. */
  forceType: boolean;
  /** Deploys must land within `radius` of `at`; with `exact`, they land on it. */
  forceLocation: boolean;
  exact: boolean;
  ability: boolean;
  duration?: number;
  /** A building's top-left tile: the one to wait for, or the one to point out. */
  absentWaitId?: number;
  waitFor?: { x: number; y: number };
  show?: { x: number; y: number };
}
/** Practice Mode's strings: its title, description and the lock below Town Hall 4. */
export const PRACTICE_TEXTS = catalog.texts;

interface CatalogUnit {
  unit: string;
  level: number;
  count: number;
  castle?: boolean;
}
const inverse = <K extends string>(source: Record<K, string>) =>
  new Map(Object.entries(source).map(([kind, name]) => [name as string, kind as K]));
const TROOPS = inverse<TroopKind>(TROOP_SOURCE as Record<TroopKind, string>);
const SPELLS = inverse<SpellKind>(SPELL_NAMES);
const HEROES = inverse<HeroKind>(HERO_SOURCE);

interface CatalogStep {
  name: string;
  text?: string;
  unit?: string;
  count?: number;
  at?: number[];
  radius?: number;
  pause?: boolean;
  slowdown?: number;
  forceType?: boolean;
  forceLocation?: boolean;
  exact?: boolean;
  ability?: boolean;
  duration?: number;
  absentWaitId?: number;
  waitFor?: { x: number; y: number };
  show?: { x: number; y: number };
}
const unitOf = (name: string): PracticeUnit => {
  const troop = TROOPS.get(name),
    spell = SPELLS.get(name),
    hero = HEROES.get(name);
  if (troop) return { troop };
  if (spell) return { spell };
  if (hero) return { hero };
  throw Error(`Practice guide names an unknown unit: ${name}`);
};
const tile = (p: { x: number; y: number } | number[]) =>
  Array.isArray(p)
    ? { x: p[0] + BUILD_MIN, y: p[1] + BUILD_MIN }
    : { x: p.x + BUILD_MIN, y: p.y + BUILD_MIN };
function step(row: CatalogStep): PracticeStep {
  return {
    name: row.name,
    ...(row.text ? { text: row.text } : {}),
    ...(row.unit ? { unit: unitOf(row.unit) } : {}),
    count: row.count ?? 1,
    ...(row.at ? { at: tile(row.at) } : {}),
    radius: row.radius ?? 0,
    pause: !!row.pause,
    ...(row.slowdown ? { slowdown: row.slowdown } : {}),
    forceType: !!row.forceType,
    forceLocation: !!row.forceLocation,
    exact: !!row.exact,
    ability: !!row.ability,
    ...(row.duration ? { duration: row.duration / 1000 } : {}),
    ...(row.absentWaitId ? { absentWaitId: row.absentWaitId } : {}),
    ...(row.waitFor ? { waitFor: tile(row.waitFor) } : {}),
    ...(row.show ? { show: tile(row.show) } : {}),
  };
}

function providedArmy(units: CatalogUnit[]) {
  const army = emptyArmy(),
    spells = emptySpells();
  const troopLevels: Partial<Record<TroopKind, number>> = {},
    spellLevels: Partial<Record<SpellKind, number>> = {};
  const heroes: HeroSetup[] = [],
    lineup: PracticeUnit[] = [],
    siegeCargo: SiegeCargoEntry[] = [];
  for (const unit of units) {
    const card = unitOf(unit.unit);
    if (unit.castle && 'troop' in card) {
      siegeCargo.push({ kind: card.troop, count: unit.count, level: unit.level });
      continue;
    }
    lineup.push(card);
    if ('hero' in card) {
      const items = heroDefaultItems(card.hero).map((slug) => ({ slug, level: 1 }));
      heroes.push({ kind: card.hero, level: unit.level, items });
    } else if ('spell' in card) {
      spells[card.spell] += unit.count;
      spellLevels[card.spell] ??= unit.level;
    } else {
      army[card.troop] += unit.count;
      troopLevels[card.troop] ??= unit.level;
    }
  }
  return {
    army,
    spells,
    troopLevels: Object.fromEntries(TROOP_KEYS.map((k) => [k, troopLevels[k] ?? 1])) as Army,
    spellLevels: Object.fromEntries(SPELL_KEYS.map((k) => [k, spellLevels[k] ?? 1])) as SpellBook,
    heroes,
    lineup,
    ...(siegeCargo.length
      ? {
          siegeCargo: siegeCargo.sort(
            (a, b) => TROOP_DEFINITIONS[a.kind].space - TROOP_DEFINITIONS[b.kind].space,
          ),
        }
      : {}),
  };
}

function level(row: (typeof catalog.levels)[number]): PracticeLevel {
  return {
    id: row.id,
    name: row.name,
    townHall: row.townHall,
    stage: row.stage,
    gold: row.gold,
    elixir: row.elixir,
    ...providedArmy(row.army as CatalogUnit[]),
    steps: (row.steps as CatalogStep[]).map(step),
    heroFlags: (row.heroFlags as { hero: string; x: number; y: number }[]).map((flag) => ({
      kind: HEROES.get(flag.hero)!,
      x: flag.x + BUILD_MIN + BANNER_SIZE / 2,
      y: flag.y + BUILD_MIN + BANNER_SIZE / 2,
    })),
  };
}
/** All 19 Practice levels in Town Hall order. */
export const PRACTICE_LEVELS: readonly PracticeLevel[] = catalog.levels.map(level);
/** The Practice level a campaign village is, by its index on the Goblin map, if any. */
export const practiceLevelAt = (index: number) =>
  PRACTICE_LEVELS.find((level) => level.stage === index + 1);
/** The Town Hall that opens Practice Mode (Town Hall 4). */
export const PRACTICE_TOWN_HALL = Math.min(...PRACTICE_LEVELS.map((level) => level.townHall));
/** Whether two guide units are the same troop, spell or hero. */
export const sameUnit = (a: PracticeUnit, b: PracticeUnit) =>
  ('troop' in a && 'troop' in b && a.troop === b.troop) ||
  ('spell' in a && 'spell' in b && a.spell === b.spell) ||
  ('hero' in a && 'hero' in b && a.hero === b.hero);
/** A guide unit's name, as the client's tables give it. */
export const practiceUnitName = (unit: PracticeUnit) =>
  'troop' in unit
    ? TROOP_SOURCE[unit.troop as keyof typeof TROOP_SOURCE]
    : 'spell' in unit
      ? `${SPELL_NAMES[unit.spell]}${SPELL_NAMES[unit.spell].endsWith('Spell') ? '' : ' Spell'}`
      : HERO_SOURCE[unit.hero];

export const PLAYGROUND = { title: playground.title, action: playground.button.text };

export function trialFor(kind: TroopKind) {
  if (!Object.hasOwn(TROOP_SOURCE, kind) || !superOriginal(kind)) return;
  return playground.trials[TROOP_SOURCE[kind] as keyof typeof playground.trials];
}

/** The package supplies the army but omits its level file. Use the existing
 * full-size Town Hall 13 board without opening or advancing its lesson. */
export function superTrial(kind: TroopKind) {
  const trial = trialFor(kind);
  const layout = PRACTICE_LEVELS.find((p) => p.id === 'CHALLENGE_TH13_HYBRID');
  if (!trial || !layout || layout.townHall !== playground.townHall) return;
  // NPC rows give displayed levels. The simulator indexes Super Troop
  // combat rows starting at one, even when the first displayed tier is five.
  const supply = providedArmy(trial.army);
  supply.troopLevels[kind] -= superLevelOffset(kind);
  return { ...supply, kind, index: layout.stage - 1, townHall: playground.townHall };
}
