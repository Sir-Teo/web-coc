import scene from '../../reference/mortar/demonstration.json';
import { MORTAR, mortarProjectileRow, mortarStats } from '../game/mortar-stats';
import { nativeGearedWeapon } from '../game/native-defense-stats';
import type { MortarBodyMode } from '../game/mortar-art';
import type { Building } from '../game/model';
import { TROOPS } from '../game/data';

const root = '/assets/hud-native/mortar-info/';
const [cx, cy] = scene.building.map(v => v + 1.5);
const { center, halfTile, size } = scene.projection;
const project = (x: number, y: number) => [
  (center[0] + (x - cx - y + cy) * halfTile[0]) * 100 / size,
  (center[1] + (x - cx + y - cy) * halfTile[1]) * 100 / size,
];
const number = (v: number) => +v.toFixed(4);

export function mortarInfoArt(buildings: Building[]) {
  const paths = new Set<string>();
  for (const b of buildings) {
    if (b.kind !== 'mortar') continue;
    for (const common of ['walls-back', 'walls-front', 'bomb_crater', 'd5', 'r1'])
      paths.add(root + common + '.webp');
    for (let level = b.level; level <= Math.min(18, b.level + 1); level++) {
      paths.add(root + mortarProjectileRow(level).ExportName + '.webp');
      for (const mode of level >= 8 ? ['normal', 'equipped', 'burst'] : ['normal']) {
        paths.add(root + level + '-' + mode + '.webp');
        paths.add('/assets/buildings/mortar-native/level-' + level + (mode === 'normal' ? '' : '-' + mode) + '.webp');
      }
    }
  }
  return [...paths];
}

/** The deployments and enclosure are original. The preview uses level-one troops and a local camera. */
export function mortarDemonstration(level: number, mode: MortarBodyMode) {
  const source = mortarProjectileRow(level);
  const burst = mode === 'burst' ? nativeGearedWeapon('mortar', level) : undefined;
  const interval = burst?.interval ?? MORTAR.interval;
  const damage = burst?.damage ?? mortarStats(level).dps * MORTAR.interval;
  const attackers = scene.troops.map(({ tile: [x, y], ms }) => {
    const dx = x - cx, dy = y - cy;
    // They walk up to the front wooden wall. The missiles retain the point aimed at on release.
    const stop = Math.max((29 - cx) / dx, (29 - cy) / dy);
    const walk = Math.hypot(dx, dy) * (1 - stop) / TROOPS.swordsman.speed;
    const deploy = ms / 1000;
    return {
      x, y, dx, dy, walk, stop, deploy, hp: TROOPS.swordsman.hp, down: Infinity,
      position(time: number): [number, number] {
        const progress = Math.max(0, Math.min(1, (time - deploy) / walk)) * (1 - stop);
        return [x - dx * progress, y - dy * progress];
      },
    };
  });
  const shots: { launch: number; impact: number; x: number; y: number }[] = [];
  const pending: typeof shots = [];
  const resolve = (until: number) => {
    pending.sort((a, b) => a.impact - b.impact);
    while (pending[0]?.impact <= until) {
      const shell = pending.shift()!;
      for (const u of attackers) {
        const [x, y] = u.position(shell.impact);
        if (u.hp <= 0 || shell.impact < u.deploy || Math.hypot(x - shell.x, y - shell.y) > MORTAR.splash) continue;
        u.hp -= damage;
        if (u.hp <= 0) u.down = shell.impact;
      }
    }
  };
  for (let start = attackers[0].deploy + (burst?.windup ?? 0); start < 30; start += interval) {
    for (let i = 0; i < (burst?.burst ?? 1); i++) {
      const launch = start + i * (burst?.burstDelay ?? 0);
      resolve(launch);
      const targets = attackers.filter(u => u.hp > 0 && u.deploy <= launch).map(u => {
        const [x, y] = u.position(launch);
        return { x, y, distance: Math.hypot(x - cx, y - cy) };
      }).filter(t => t.distance >= MORTAR.minRange && t.distance <= MORTAR.range);
      const target = targets.sort((a, b) => a.distance - b.distance)[0];
      if (!target) break;
      const shot = { launch, impact: launch + target.distance / (Number(source.Speed) / 100), x: target.x, y: target.y };
      shots.push(shot);
      pending.push(shot);
    }
    if (attackers.every(u => u.hp <= 0)) break;
  }
  resolve(Infinity);
  const units = attackers.map(u => {
    const [sx, sy] = project(u.x, u.y), [ex, ey] = project(...u.position(Infinity));
    const down = Number.isFinite(u.down) ? u.down : 60;
    return `<i class="ci-attacker mo-barbarian" data-tile="${u.x},${u.y}" style="--deploy:${u.deploy}s;--walk:${number(u.walk)}s;--down:${number(down)}s;--spawn-x:${number(sx)}%;--spawn-y:${number(sy)}%;--end-x:${number(ex)}%;--end-y:${number(ey)}%;--facing:${u.dx > u.dy ? -1 : 1}"><i class="ci-barb"></i></i>`;
  }).join('');
  const flights = shots.map(shot => {
    const [x, y] = project(shot.x, shot.y);
    const dx = shot.x - cx, dy = shot.y - cy, d = Math.hypot(dx, dy);
    const offset = Number(source.StartOffset) / 100;
    const [ox, oy] = project(cx + offset * dx / d, cy + offset * dy / d);
    const sy = oy - Number(source.StartHeight) * .8 * .85 / size * 100;
    const impact = `left:${number(x)}%;top:${number(y)}%;--at:${number(shot.impact)}s`;
    const crater = level >= 6 ? `<i class="mo-crater" style="${impact}"></i>` : '';
    return `${crater}<i class="mo-flight" style="--x0:${number(ox)}%;--y0:${number(sy)}%;--x1:${number(x)}%;--y1:${number(y)}%;--launch:${number(shot.launch)}s;--travel:${number(shot.impact - shot.launch)}s"><i></i></i>
      <i class="mo-hit" style="${impact}"></i>`;
  }).join('');
  const replay = Math.max(...shots.map(s => s.impact), 0) + 1.4;
  return `<div class="ci-preview" role="img" aria-label="Level ${level} Mortar in ${burst ? 'Burst' : 'Normal'} mode against four Barbarians">
    <div class="ci-field mo-field" data-scenario="${scene.name}" style="--replay:${number(replay)}s;--shell:url('${root + source.ExportName}.webp');--hit:url('${root}${level >= 6 ? 'd5' : 'r1'}.webp')">
      <div class="mo-plane"><img src="${root}walls-back.webp" alt=""><img class="mo-tower" src="${root}${level}-${mode}.webp" alt=""><img src="${root}walls-front.webp" alt="">${units}${flights}</div>
    </div></div>`;
}
