import { field } from '../../reference/troops/heroic-19.json' with { type: 'json' };
import type { LazyTextures } from './lazy-textures';
import type { BakedShape, ShapePool } from './shape-atlas';

const key = 'heroic-spell-field';
const url = '/' + field.path;
function pose(name: keyof typeof field.frames): BakedShape {
  return {
    key,
    frame: String(field.frames[name].frame),
    originX: 0.5,
    originY: 0.5,
    resolution: field.frameWidth,
  };
}
const marker = pose('radiusmarker');
const ground = pose('groundglow_02');
const floor = pose('floorglow_01');
const flash = pose('impactflash_01');

export function prefetchHeroicField(art: LazyTextures) {
  void art.request(key, url, field);
}

/** Four poses share one sheet and the existing aura pool. Only opacity pulses.
 * The source poses have a 4:3 footprint before projection onto the village. */
export function drawHeroicField(
  art: LazyTextures,
  pool: ShapePool,
  x: number,
  y: number,
  width: number,
  height: number,
  age: number,
  reduced: boolean,
) {
  if (!art.has(key, url, field)) return false;
  const projectedHeight = height / 0.75;
  const pulse = reduced ? 0 : Math.sin(age * 2 * Math.PI);
  pool.put(ground, x, y, width, projectedHeight, 0xffffff, 0.26);
  pool.put(marker, x, y, width, projectedHeight, 0xffffff, 0.52 + 0.07 * pulse);
  pool.put(floor, x, y, width * 0.68, projectedHeight * 0.68, 0xffffff, 0.34 - 0.06 * pulse);
  if (!reduced && age >= 0 && age < 0.4)
    pool.put(flash, x, y, width * 0.45, width * 0.45, 0xffffff, 1 - age / 0.4);
  return true;
}
