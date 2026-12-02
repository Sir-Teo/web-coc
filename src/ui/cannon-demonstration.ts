import source from '../../reference/hud/cannon-demonstrations.json';
import type { NativeWeapon } from '../game/native-defense-stats';
import { BUILDINGS, TROOPS } from '../game/data';

/** Project the client deployment tiles onto the Info field. The camera framing is reconstructed. */
export function cannonDemonstration(level: number, weapon?: NativeWeapon, upgrading = false) {
  const scenario = level === 1 ? source.scenarios.CannonLowLevel : source.scenarios.Defense;
  const half = BUILDINGS.cannon.size / 2;
  const project = (dx: number, dy: number) => [50 + (dx - dy) * 5.25, 46 + (dx + dy) * 3.15];
  const attackers = scenario.troops.map(({ tile, timeMs }) => {
    const dx = tile[0] - scenario.building[0] - half, dy = tile[1] - scenario.building[1] - half;
    const edge = half / Math.max(Math.abs(dx), Math.abs(dy));
    const [x, y] = project(dx, dy), [endX, endY] = project(dx * edge, dy * edge);
    const travel = Math.hypot(dx, dy) * (1 - edge) / TROOPS.swordsman.speed;
    return `<i class="ci-attacker" data-tile="${tile.join(',')}" style="--deploy:${timeMs}ms;--walk:${travel.toFixed(3)}s;--spawn-x:${x}%;--spawn-y:${y}%;--end-x:${endX}%;--end-y:${endY}%;--facing:${dx > dy ? -1 : 1}"><i class="ci-barb"></i></i>`;
  }).join('');
  const captured = !!weapon && upgrading && level === 13;
  const slot = captured ? 36 : weapon && level >= 7 ? level + 14 : level - 1;
  const shots = Array.from({ length: weapon?.burst ?? 1 }, (_, i) =>
    `<i class="ci-shot" style="animation-delay:${i * (weapon?.burstDelay ?? 0)}s"></i>`).join('');
  return `<div class="ci-preview" role="img" aria-label="Level ${level} Cannon demonstration with ${scenario.troops.length} Barbarians">
    <div class="ci-field${weapon ? ' ci-burst' : ''}${captured ? ' ci-captured-burst' : ''}" style="--attack-period:${weapon?.interval ?? BUILDINGS.cannon.rate}s"><i class="ci-base"></i>
    <i class="ci-cannon" data-level="${level}" style="background-position:${slot % 7 / 6 * 100}% ${Math.floor(slot / 7) / 5 * 100}%"></i><span class="ci-volley">${shots}</span>
    <i class="ci-health"></i>${attackers}${captured ? '<i class="ci-grave grave-left"></i><i class="ci-grave grave-center"></i><i class="ci-grave grave-right"></i>' : ''}</div></div>`;
}
