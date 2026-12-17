import equipment from '../../reference/hud/equipment-previews-19.json' with { type: 'json' };
import source from '../../reference/hud/unit-previews-19.json' with { type: 'json' };
import { SQUADS, isSquad, type SquadKind } from './squads';
import { homeFamilies } from './home-expansion';
import { emptyArmy, emptySpells } from './army';
import {
  BUILDINGS,
  TROOPS,
  SPELLS,
  TROOP_KEYS,
  SPELL_KEYS,
  isSpellKind,
  maxTroopLevel,
  type TroopKind,
  type BuildingKind,
  type ResearchKind,
} from './data';
import { makeBuilding } from './model';
import {
  HERO_KINDS,
  HERO_SOURCE,
  PET_DISPLAY,
  PET_SOURCE,
  validHero,
  validPet,
  heroMaxLevel,
  ITEM_BY_SLUG,
  itemHero,
  itemMaxLevel,
  itemName,
  petMaxLevel,
  type HeroKind,
  type PetKind,
} from './native-hero-data';
import { TROOP_SOURCE } from './native-units';
import { REPLAY_VERSION, type ReplayAction, type ReplayData, type ReplaySetup } from './replay';
import { SPELL_NAMES, maxSpellLevelFor } from './troop-progression';
import { superLevelOffset, superOriginal } from './special-troops';
import { isGuardianKind, GUARDIAN_NAMES, type GuardianKind } from './native-guardians';
import { guardianPreview } from './guardian-preview';
import type { SiegeCargoSetup } from './siege-cargo';

export type PreviewKind = SquadKind | ResearchKind | HeroKind | PetKind | GuardianKind;
export interface PreviewContext {
  family: 'equipment' | 'squad' | 'defense' | 'guardian' | 'hero' | 'pet' | 'spell' | 'troop';
  title: string;
  level: number;
  equipmentSlug?: string;
  cameraScale?: number;
  cargo?: SiegeCargoSetup;
  guards?: { kind: 'giant' | 'wizard' | 'valkyrie'; x: number; y: number; ms: number; level: number }[];
  balloons?: { x: number; y: number; step: number }[];
  petStart?: { x: number; y: number };
}
interface Scene {
  camera: [number, number, number][];
  buildings: [string, number, number, boolean, number][];
  actors: [string, number, number, number, boolean, string, string?, (number | null)?][];
  spells: [string, number, number, number][];
  passengers: [string, string][];
}
const structures: Record<string, BuildingKind> = {
  Bomb: 'bomb',
  'Air Bomb': 'airbomb',
  'Bomb Tower': 'bombtower',
  'Air Defense': 'airdefense',
  'Air Sweeper': 'airsweeper',
  'Archer Tower': 'archertower',
  'Army Camp': 'camp',
  Barracks: 'barracks',
  Cannon: 'cannon',
  'Clan Castle': 'clancastle',
  'Dark Barracks': 'darkbarracks',
  'Dark Elixir Drill': 'darkdrill',
  'Dark Elixir Storage': 'darkstorage',
  'Eagle Artillery': 'eagleartillery',
  'Elixir Collector': 'collector',
  'Elixir Storage': 'elixirstorage',
  'Giant Bomb': 'giantbomb',
  'Gold Mine': 'goldmine',
  'Gold Storage': 'goldstorage',
  'Hidden Tesla': 'tesla',
  'Inferno Tower': 'inferno',
  Monolith: 'monolith',
  Mortar: 'mortar',
  'Multi Gear Tower': 'multigeartower',
  'Ricochet Cannon': 'ricochetcannon',
  Scattershot: 'scattershot',
  'Seeking Air Mine': 'seekingairmine',
  'Skeleton Trap': 'skeletontrap',
  'Town Hall': 'townhall',
  Wall: 'wall',
  'Wizard Tower': 'wizardtower',
  'X-Bow': 'xbow',
};

function subject(kind: Exclude<PreviewKind, GuardianKind>, level: number) {
  if (isSquad(kind))
    return { name: SQUADS[kind].source, title: SQUADS[kind].name, family: 'squad' as const, max: SQUADS[kind].housing.length, level };
  if (validHero(kind))
    return {
      name: HERO_SOURCE[kind],
      title: HERO_SOURCE[kind],
      family: 'hero' as const,
      max: heroMaxLevel(kind),
      level,
    };
  if (validPet(kind))
    return {
      name: PET_SOURCE[kind],
      title: PET_DISPLAY[kind],
      family: 'pet' as const,
      max: petMaxLevel(kind),
      level,
    };
  if (isSpellKind(kind))
    return {
      name: SPELL_NAMES[kind],
      title: SPELLS[kind].name,
      family: 'spell' as const,
      max: maxSpellLevelFor(kind),
      level,
    };
  return {
    name: TROOP_SOURCE[kind],
    title: TROOPS[kind].name,
    family: 'troop' as const,
    max: maxTroopLevel(kind),
    level: level + (superOriginal(kind) ? superLevelOffset(kind) : 0),
  };
}

interface ScenarioTable {
  levels: Record<string, (string | number)[][]>;
  scenes: Record<string, unknown>;
}

export function previewScene(name: string, level: number, table: ScenarioTable = source): Scene | undefined {
  if (!Object.hasOwn(table.levels, name)) return;
  const entry = table.levels[name].slice().reverse().find(([from]) => level >= Number(from));
  if (entry) return table.scenes[entry[1]] as Scene;
}

export function unitPreview(
  kind: PreviewKind,
  level: number,
  squadMemberLevel?: (troop: TroopKind) => number,
): { data: ReplayData; context: PreviewContext } | null {
  if (!Number.isInteger(level) || level < 1) return null;
  if (isGuardianKind(kind)) {
    const data = guardianPreview(kind, level);
    return data && { data, context: { family: 'guardian', title: GUARDIAN_NAMES[kind], level } };
  }
  const unit = subject(kind, level);
  if (level > unit.max) return null;
  return scenarioPreview(unit, level, kind, squadMemberLevel);
}

export function equipmentPreview(slug: string, level: number) {
  const name = ITEM_BY_SLUG.get(slug);
  if (!name || !Number.isInteger(level) || level < 1 || level > itemMaxLevel(slug)) return null;
  return scenarioPreview({
    name, level, slug, title: itemName(slug), family: 'equipment', max: itemMaxLevel(slug),
  }, level);
}

function scenarioPreview(
  unit: ReturnType<typeof subject> | {
    name: string; title: string; slug: string; family: 'equipment'; max: number; level: number;
  },
  level: number,
  kind?: PreviewKind,
  squadMemberLevel?: (troop: TroopKind) => number,
) {
  const scene = previewScene(unit.name, level, unit.family === 'equipment' ? equipment : source);
  if (!scene) return null;
  const context: PreviewContext = {
    family: unit.family,
    equipmentSlug: unit.family === 'equipment' ? unit.slug : undefined,
    title: unit.title,
    level: unit.level,
    cameraScale: scene.camera[0][0] / 100,
  };
  // The scenarios give level offsets, not absolute defense levels. Match the
  // selected unit's progression through its range, including at level one.
  const scale = (max: number) =>
    1 + Math.round(((max - 1) * (level - 1)) / Math.max(1, unit.max - 1));
  const initial: ReplaySetup = {
    index: 0,
    practice: true,
    buildings: [],
    nextId: 1,
    townhall: 18,
    army: emptyArmy(),
    spells: emptySpells(),
    ...(isSquad(kind) ? { squadLevels: { [kind]: level } } : {}),
    troopLevels: emptyArmy(),
    spellLevels: emptySpells(),
  };
  for (const k of TROOP_KEYS)
    initial.troopLevels[k] = isSquad(kind) && squadMemberLevel ? squadMemberLevel(k) : scale(maxTroopLevel(k));
  for (const k of SPELL_KEYS) initial.spellLevels![k] = scale(maxSpellLevelFor(k));
  for (const [name, x, y, alt, offset] of scene.buildings) {
    if (name === 'EmptyHeroFlag') continue; // The defending hero itself carries this anchor.
    const id = structures[name];
    if (!id) return null;
    const max = BUILDINGS[id].maxLevel;
    const b = makeBuilding(initial.nextId++, id, x, y, Math.max(1, Math.min(max, scale(max) + offset)));
    if (id === 'xbow') b.xbowMode = alt ? 'both' : 'ground';
    if (id === 'skeletontrap' && unit.family === 'equipment') b.skeletonMode = alt ? 'air' : 'ground';
    if (id === 'inferno') b.infernoMode = alt ? 'multi' : 'single';
    initial.buildings.push(b);
  }
  const events: { ms: number; action: ReplayAction }[] = [];
  const balloons: { x: number; y: number; ms: number }[] = [];
  for (const [raw, ms, x, y, defense, master, item, activation] of scene.actors) {
    const name = raw === '<selected>' ? unit.name : raw;
    if (master) {
      if (!validPet(kind) || master !== 'Barbarian King') return null;
      context.petStart = { x, y };
      continue;
    }
    if (isSquad(kind) && raw === '<selected>') {
      initial.army[kind] = (initial.army[kind] ?? 0) + 1;
      events.push({ ms, action: { step: 0, type: 'squad', kind, x, y } });
      continue;
    }
    const hero = HERO_KINDS.find((k) => HERO_SOURCE[k] === name);
    if (hero) {
      // The Queen must fall before Revive resolves. A fully upgraded Queen
      // can destroy the tower before the scheduled cast.
      const tier = scale(kind === 'revive' ? 50 : heroMaxLevel(hero));
      if (defense) {
        (initial.defendingHeroes ??= []).push({ kind: hero, level: tier, x, y });
        continue;
      }
      // Portal Pendant schedules the same Prince twice. The second marker deploys
      // the recalled hero and must keep his original item, ability state and HP.
      if (!initial.heroes?.some(h => h.kind === hero)) {
        const featured = unit.family === 'equipment' && item;
        if (featured && itemHero(unit.slug) !== hero) return null;
        (initial.heroes ??= []).push({
          kind: hero,
          level: tier,
          items: featured ? [{ slug: unit.slug, level }] : [],
          ...(validPet(kind) ? { pet: { kind, level } } : {}),
        });
      }
      // Two King rows at one timestamp carry separate activation inputs.
      // A later deployment (Portal Pendant) must still be emitted.
      if (!events.some(e => e.ms === ms && e.action.type === 'hero' &&
          e.action.hero === hero && e.action.x === x && e.action.y === y))
        events.push({ ms, action: { step: 0, type: 'hero', hero, x, y } });
      if (activation != null && activation >= 0) {
        events.push({ ms: activation, action: { step: 0, type: 'ability', hero } });
      }
    } else if (defense) {
      if (name === 'Balloon') balloons.push({ x, y, ms });
      else {
        const guard = TROOP_KEYS.find(k => TROOP_SOURCE[k] === name);
        if (guard !== 'giant' && guard !== 'wizard' && guard !== 'valkyrie') return null;
        // Valkyrie 7 is the captured defending variant.
        const level = guard === 'valkyrie' ? 7 : initial.troopLevels[guard];
        (context.guards ??= []).push({ kind: guard, x, y, ms, level });
      }
    } else {
      const troop = TROOP_KEYS.find((k) => TROOP_SOURCE[k] === name);
      if (!troop) return null;
      initial.army[troop]++;
      events.push({ ms, action: { step: 0, type: 'troop', kind: troop, x, y } });
    }
  }
  if (balloons.length) {
    const castle = initial.buildings.find((b) => b.kind === 'clancastle');
    if (!castle) return null;
    // Declare the reserve for combat rules and on-demand character art.
    // The defensive simulator has two Balloon tiers.
    initial.garrisons = [
      {
        castleId: castle.id,
        mode: 'guard',
        troops: [
          {
            kind: 'balloon',
            level: initial.troopLevels.balloon <= 6 ? 5 : 8,
            count: balloons.length,
          },
        ],
      },
    ];
  }
  if (scene.passengers.length) {
    const [[carrier, passenger]] = scene.passengers;
    const troop = TROOP_KEYS.find((k) => TROOP_SOURCE[k] === passenger);
    if (
      !troop ||
      carrier !== unit.name ||
      scene.passengers.some(([a, b]) => a !== carrier || b !== passenger)
    )
      return null;
    context.cargo = {
      castleLevel: BUILDINGS.clancastle.maxLevel,
      troops: [{ kind: troop, level: initial.troopLevels[troop], count: scene.passengers.length }],
    };
  }
  for (const [raw, ms, x, y] of scene.spells) {
    const spell = SPELL_KEYS.find(
      (k) => SPELL_NAMES[k] === (raw === '<selected>' ? unit.name : raw),
    );
    if (!spell) return null;
    // The second Recall marker places the returned troop at its new position.
    if (spell === 'recall' && initial.spells.recall) {
      events.push({ ms, action: { step: 0, type: 'troop', kind: 'electrodragon', x, y } });
      continue;
    }
    initial.spells[spell]++;
    events.push({ ms, action: { step: 0, type: 'spell', kind: spell, x, y } });
  }
  return timedPreview(initial, context, events, balloons);
}

/** The supplied defense scenarios specify deployments but no attacker levels. */
export function spikyTowerPreview(level: number) {
  const family = homeFamilies.spikytower;
  const scene = family.previews[level - 1];
  if (!scene) return null;
  const initial: ReplaySetup = {
    index: 0, practice: true, townhall: family.levels[level - 1].townhall,
    buildings: [makeBuilding(1, 'spikytower', scene.x, scene.y, level)], nextId: 2,
    army: emptyArmy(), spells: emptySpells(), troopLevels: emptyArmy(), spellLevels: emptySpells(),
  };
  for (const k of TROOP_KEYS) initial.troopLevels[k] = maxTroopLevel(k);
  for (const k of SPELL_KEYS) initial.spellLevels![k] = 1;
  const events: { ms: number; action: ReplayAction }[] = [];
  for (const { name, x, y, ms } of scene.troops) {
    const kind = TROOP_KEYS.find(k => TROOP_SOURCE[k] === name);
    if (!kind) return null;
    initial.army[kind]++;
    events.push({ ms, action: { step: 0, type: 'troop', kind, x, y } });
  }
  return timedPreview(initial, {
    family: 'defense', title: family.title, level, cameraScale: scene.scale / 100,
  }, events);
}

function timedPreview(
  initial: ReplaySetup,
  context: PreviewContext,
  events: { ms: number; action: ReplayAction }[],
  balloons: { x: number; y: number; ms: number }[] = [],
) {
  const data: ReplayData = { version: REPLAY_VERSION, initial, steps: [], actions: [] };
  let time = 0;
  function advance(to: number) {
    while (time < to) {
      const dt = Math.min(50, to - time);
      data.steps.push(dt / 1000);
      time += dt;
    }
  }
  for (const event of [...events, ...balloons].sort((a, b) => a.ms - b.ms)) {
    advance(event.ms);
    const step = data.steps.length;
    if ('action' in event) data.actions.push({ ...event.action, step });
    else (context.balloons ??= []).push({ x: event.x, y: event.y, step });
  }
  // Keep the viewer responsive. Playback advances only while the preview is visible.
  advance(time + 15000);
  data.actions.push({ type: 'end', step: data.steps.length });
  return { data, context };
}
