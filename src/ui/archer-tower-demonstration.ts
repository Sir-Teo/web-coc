import source from '../../reference/archer-tower/demonstrations.json';
import { archerTowerSource } from '../game/archer-tower-art';
import { archerTowerProjectileRow, archerTowerWeapon } from '../game/archer-tower-stats';
import type { Building } from '../game/model';
import { gearUpQuote } from '../game/native-merges';
import { BUILDINGS, TROOPS } from '../game/data';

const gearLevel = gearUpQuote('archertower')!.level;
const demoRoot = '/assets/archer-tower-native/demo/';

/** Warm the current and upgrade previews of the towers this village can inspect offline. */
export function archerTowerInfoArt(buildings: Building[]) {
  const paths = new Set<string>();
  for (const b of buildings) {
    if (b.kind !== 'archertower') continue;
    paths.add(demoRoot + 'balloon.webp');
    for (let level = b.level; level <= Math.min(BUILDINGS.archertower.maxLevel, b.level + 1); level++) {
      for (const mode of level >= gearLevel ? ['long', 'fast'] : ['long']) {
        const fast = mode === 'fast';
        paths.add(demoRoot + level + '-' + mode + '.webp');
        paths.add(demoRoot + archerTowerProjectileRow(level, fast).ExportName + '.webp');
        paths.add('/assets/archer-tower-native/portrait/' + level + (fast ? '-fast' : '') + '.webp');
      }
    }
  }
  return [...paths];
}

export function archerTowerDemonstration(level: number, fastAttack: boolean) {
  const fast = fastAttack && level >= gearLevel;
  const row = archerTowerSource(level);
  const name = row[fast ? 'AltPreviewScenario' : 'PreviewScenario'] as keyof typeof source.scenarios;
  const scene = source.scenarios[name];
  const weapon = archerTowerWeapon(level, fast);
  const frames = Math.round(weapon.intervalMs * 24 / 1000);
  const half = BUILDINGS.archertower.size / 2;
  const projectile = archerTowerProjectileRow(level, fast);
  const projectileSpeed = Number(projectile.Speed) / 100;
  const period = weapon.intervalMs / 1000;
  const release = 5 / 24;
  let available = 0;
  const waves = scene.troops.map(troop => {
    const flying = troop.character === 'Balloon';
    const unit = TROOPS[flying ? 'balloon' : 'swordsman'];
    const dx = troop.tile[0] - scene.building[0] - half;
    const dy = troop.tile[1] - scene.building[1] - half;
    const spawn = Math.hypot(dx, dy);
    const edge = spawn * half / Math.max(Math.abs(dx), Math.abs(dy));
    const deploy = troop.timeMs / 1000;
    const distanceAt = (seconds: number) => Math.max(edge, spawn - Math.max(0, seconds - deploy) * unit.speed);
    const y = (distance: number) => 50 + (dx + dy) * distance / spawn * 3.15 - (flying ? 13 : 0);
    // Both original scenarios approach on the center diagonal and begin within range.
    const start = Math.max(deploy, available);
    const hits = Math.ceil(unit.hp / (weapon.dps * period));
    let defeated = start;
    const arrows = Array.from({ length: hits }, (_, i) => {
      const launch = start + release + i * period;
      const travel = Math.max(edge / projectileSpeed, distanceAt(launch) / (projectileSpeed + unit.speed));
      defeated = launch + travel;
      return `<i class="at-arrow" style="--launch:${launch}s;--travel:${travel}s;--impact:${y(distanceAt(defeated)) - (flying ? 4 : 2)}%"></i>`;
    }).join('');
    available = defeated;
    return `<i class="at-platform at-drawing" style="--start:${start}s;--shots:${hits};--armed:${hits * period}s"></i>
      <i class="ci-attacker ${flying ? 'at-air' : 'at-ground'}" data-tile="${troop.tile.join(',')}" style="--deploy:${troop.timeMs}ms;--walk:${(spawn - edge) / unit.speed}s;--spawn-x:50%;--end-x:50%;--spawn-y:${y(spawn)}%;--end-y:${y(edge)}%;--down:${defeated}s;--facing:1">
      ${flying ? '<img src="/assets/archer-tower-native/demo/balloon.webp" alt="">' : '<i class="ci-barb"></i>'}</i>${arrows}`;
  }).join('');
  const mode = fast ? 'fast' : 'long';
  const style = `--tower:url('${demoRoot}${level}-${mode}.webp');--arrow:url('${demoRoot}${projectile.ExportName}.webp');--period:${weapon.intervalMs}ms;--frames:${frames};--end-frame:${100 * frames / (frames - 1)}%;--replay:${available + 1}s`;
  return `<div class="ci-preview" role="img" aria-label="Level ${level} Archer Tower in ${fast ? 'Fast Attack' : 'Long Range'} mode against a Barbarian and a Balloon">
    <div class="ci-field at-field at-${mode}" data-scenario="${name}" style="${style}"><i class="at-platform"></i>${waves}</div></div>`;
}
