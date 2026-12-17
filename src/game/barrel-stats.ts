import { nativeUnitRow, nativeUnitStats } from './native-units';
import { nativeRow, num, seconds, text } from './native-data';
import { splitTiming } from './garrison-kinds';

type Launcher = 'trooplauncher' | 'skywagon';
const caches = {
  trooplauncher: new Map<number, ReturnType<typeof resolveStats>>(),
  skywagon: new Map<number, ReturnType<typeof resolveStats>>(),
};
function resolveStats(kind: Launcher, level: number) {
  const stats = nativeUnitStats(kind, level),
    row = nativeUnitRow(kind, stats.level),
    projectile = nativeRow('projectiles', stats.projectile),
    spell = text(projectile, 'HitSpell'),
    spellLevel = num(projectile, 'HitSpellLevel', 1),
    payload = nativeRow('spells', spell, spellLevel),
    names = text(payload, 'SummonTroop').split(';'),
    counts = text(payload, 'UnitsToSpawn').split(';').map(Number),
    levels = text(payload, 'SpawnUpgradeLevel').split(';').map(Number);
  return {
    count: stats.attackCount,
    spawnIdle: seconds(row, 'SpawnIdle'),
    charge: splitTiming(row).firstHit,
    flight: seconds(projectile, 'FixedTravelTime'),
    spell,
    spellLevel,
    payload: names.map((name, i) => ({ name, count: counts[i], level: levels[i] })),
    healthLoss: stats.loseHpInterval ? stats.loseHp / stats.loseHpInterval : 0,
  };
}
export function barrelStats(kind: Launcher, level: number) {
  const cache = caches[kind];
  let result = cache.get(level);
  if (!result) cache.set(level, (result = resolveStats(kind, level)));
  return result;
}
