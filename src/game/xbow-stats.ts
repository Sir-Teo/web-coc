import { homeCombat, homeLevels } from './home-expansion';
import construction from '../../reference/shop/construction-19.json' with { type: 'json' };
import source from '../../reference/xbow/combat.json' with { type: 'json' };

export type XbowMode = 'ground' | 'both';
export const validXbowMode = (v: unknown): v is XbowMode | undefined =>
  v === undefined || v === 'ground' || v === 'both';
const { level, townhall, hp } = homeLevels.xbow;
const row = homeCombat.buildings['X-Bow'];
const [cost, seconds] = construction.buildings.xbow.quotes[level - 1];
export const XBOW_LEVELS = [...source.levels, {
  level, townhall, hp, cost, seconds, dps: Number(row.DPS),
  projectile: Number(row.Projectile.split(' ').at(-1)),
}];
export const XBOW = {
  interval: source.intervalMs / 1000,
  ammunition: source.ammunition,
  groundRange: source.groundRange / 100,
  bothRange: source.groundAirRange / 100,
} as const;
export const XBOW_PROJECTILES = source.projectiles.map((p) => ({
  ...p,
  speed: p.speed / 100,
}));
export const xbowRange = (mode: XbowMode = 'ground') =>
  mode === 'both' ? XBOW.bothRange : XBOW.groundRange;
export const xbowDamage = (level: number) =>
  (XBOW_LEVELS[level - 1].dps * source.intervalMs) / 1000;
export const xbowProjectile = (level: number) => XBOW_LEVELS[level - 1].projectile;
export interface XbowState {
  ammunition: number;
  fired: number;
  aimX: number;
  aimY: number;
  lastShotAt?: number;
  emptyAt?: number;
  /** Exact recent shot clocks for native audio; older samples have finished. */
  shots: { at: number; index: number }[];
  hits: { at: number; index: number }[];
}
