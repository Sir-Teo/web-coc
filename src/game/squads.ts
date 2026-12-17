import profile from '../../reference/full-client/squads-19.json' with { type: 'json' };
import type { Army } from './model';
import type { TroopKind } from './data';
import { TROOP_SOURCE, unitKindForName } from './native-units';

export const SQUADS = profile.squads;
export const squadLabels = { stats: profile.stats, troops: profile.troops, help: profile.help };
export type SquadKind = keyof typeof SQUADS;
export type SquadStock = Partial<Record<SquadKind, number>>;
export const SQUAD_KEYS = (Object.keys(SQUADS) as SquadKind[]).sort(
  (a, b) => SQUADS[a].unlock - SQUADS[b].unlock,
);
export const isSquad = (key: unknown): key is SquadKind =>
  typeof key === 'string' && Object.hasOwn(SQUADS, key);
export type SquadLevels = Partial<Record<SquadKind, number>>;
export const validSquadLevels = (levels: unknown): levels is SquadLevels =>
  !!levels && typeof levels === 'object' && !Array.isArray(levels) &&
  Object.entries(levels).every(([k, n]) =>
    isSquad(k) && Number.isInteger(n) && n >= 1 && n <= SQUADS[k].housing.length);
export const squadAbility = (kind: SquadKind, level: number) =>
  level > 1 ? SQUADS[kind].abilities[level - 2] : undefined;
export const squadSpace = (kind: SquadKind, level = 1) => SQUADS[kind].housing[level - 1];
export const squadHousing = (army: SquadStock, levels?: SquadLevels) =>
  SQUAD_KEYS.reduce((n, k) => n + (army[k] ?? 0) * squadSpace(k, levels?.[k]), 0);
export const hasSquads = (army: SquadStock) => SQUAD_KEYS.some(k => (army[k] ?? 0) > 0);
export const validSquadStock = (army: SquadStock) =>
  SQUAD_KEYS.every(k => !Object.hasOwn(army, k) ||
    (Number.isInteger(army[k]) && army[k]! >= 0 && army[k]! < 10000));

function members(kind: SquadKind) {
  return SQUADS[kind].groups.map(group => {
    const troop = unitKindForName(group.member);
    if (!troop || !Object.hasOwn(TROOP_SOURCE, troop))
      throw new Error('Missing squad member ' + group.member);
    return { ...group, troop: troop as TroopKind };
  });
}
const formations = new Map(SQUAD_KEYS.map(k => [k, members(k)]));
export const squadGroups = (kind: SquadKind) => formations.get(kind)!;
export const squadSize = (kind: SquadKind) =>
  squadGroups(kind).reduce((sum, group) => sum + group.count, 0);
export const squadUnits = (army: SquadStock) => SQUAD_KEYS.reduce(
  (n, k) => n + (army[k] ? army[k] * squadSize(k) : 0), 0,
);

/** Count actual bodies for camps and combat flags without changing deployable stock. */
export function withSquadMembers(army: Army): Army {
  if (!hasSquads(army)) return army;
  const counts = { ...army };
  for (const k of SQUAD_KEYS) {
    const stacks = army[k];
    if (stacks)
      for (const group of squadGroups(k)) counts[group.troop] += group.count * stacks;
  }
  return counts;
}

/** Renderers and audio load the individual units. The squad itself only has a card. */
export function* armyBodies(army: Record<string, number>) {
  for (const [kind, count] of Object.entries(army)) {
    if (!count) continue;
    if (isSquad(kind)) {
      for (const group of squadGroups(kind)) yield group.troop;
    } else yield kind;
  }
}

export type SquadArrival = { command?: import('./squad-combat').SquadCommand; kind: TroopKind; x: number; y: number; at: number };

/** Position a whole command once. Later waves retain its heading and legal drop area. */
export function formationAt(
  kind: SquadKind, x: number, y: number, center: number, at: number,
  blocked: (x: number, y: number) => boolean,
) {
  const heading = Math.atan2(center - y, center - x);
  const dx = Math.cos(heading), dy = Math.sin(heading);
  const arrivals: SquadArrival[] = [];
  for (const { troop, count, delays, distance, pattern } of squadGroups(kind)) {
    for (let i = 0; i < count; i++) {
      const fraction = count === 1 ? 0 : i / (count - 1) - 0.5;
      let forward = 0, lateral = 0;
      // Distances are in hundredths of a tile. Treat a line's distance as its
      // full width, and a curved group's distance as its diameter.
      if (pattern === 'LineAcross') lateral = fraction * distance;
      else if (pattern) {
        const angle = fraction * (pattern === 'SemiCircleBehind' ? Math.PI : Math.PI / 2);
        forward = Math.cos(angle) * distance / 2 * (pattern.endsWith('Behind') ? -1 : 1);
        lateral = Math.sin(angle) * distance / 2;
      }
      const offsetX = forward * dx - lateral * dy, offsetY = forward * dy + lateral * dx;
      let scale = 1;
      while (scale && blocked(x + offsetX * scale, y + offsetY * scale)) scale -= 0.125;
      arrivals.push({ kind: troop, x: x + offsetX * scale, y: y + offsetY * scale,
        at: at + (delays[i] ?? delays[0]) / 1000 });
    }
  }
  return arrivals.sort((a, b) => a.at - b.at);
}
