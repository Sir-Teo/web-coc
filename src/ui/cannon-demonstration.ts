import source from '../../reference/hud/cannon-demonstrations.json';
import { BUILDINGS, TROOPS } from '../game/data';

/** Project the client deployment tiles onto the Info field. The camera framing is reconstructed. */
export function cannonDemonstration(level: number) {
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
  return { attackers, count: scenario.troops.length };
}
