import { homeCombat, homeLevels } from './home-expansion';
import construction from '../../reference/shop/construction-19.json' with { type: 'json' };
import source from '../../reference/tesla/combat.json' with { type: 'json' };

const { level, townhall, hp } = homeLevels.tesla;
const row = homeCombat.buildings['Hidden Tesla'];
const [cost, seconds] = construction.buildings.tesla.quotes[level - 1];
export const TESLA_LEVELS = [...source.levels, {
  level, townhall, hp, cost, seconds, dps: Number(row.DPS),
  attackEffect: row.AttackEffect, secondaryEffect: row.AttackEffect2,
}];
export const TESLA = {
  interval: source.intervalMs / 1000,
  range: source.attackRange / 100,
  trigger: source.triggerRange / 100,
} as const;
export const teslaStats = (level: number) => TESLA_LEVELS[level - 1];
