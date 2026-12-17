import { storm } from '../../reference/equipment/blizzard-axe-19.json' with { type: 'json' };
import type { LazyTextures } from './lazy-textures';
import type { BakedShape, ShapePool } from './shape-atlas';

const key = 'blizzard-axe-storm';
const url = '/' + storm.path;
const [surface, wind, crest] = storm.layers.map(({ start }, layer) =>
  Array.from({ length: storm.frames }, (_, index): BakedShape => ({
    key,
    frame: String(start + index),
    originX: 0.5,
    originY: layer === 2 ? 0.75 : 0.5,
    resolution: storm.frameWidth,
  })),
);

export function blizzardFrame(age: number, reduced: boolean) {
  const elapsed = age - storm.delayMS / 1000;
  if (elapsed < -1e-9) return;
  return reduced ? 0 : Math.floor((elapsed + 1e-9) * storm.fps) % storm.frames;
}

export function prefetchBlizzard(art: LazyTextures) {
  void art.request(key, url, storm);
}

/** Use battle time so pausing or seeking also restores each clip's frame.
 * The three export placements and opacity are local rendering choices. */
export function drawBlizzard(
  art: LazyTextures,
  pool: ShapePool,
  x: number,
  y: number,
  width: number,
  height: number,
  age: number,
  reduced: boolean,
) {
  const frame = blizzardFrame(age, reduced);
  if (frame === undefined || !art.has(key, url, storm)) return false;
  pool.put(surface[frame], x, y, width * 1.35, height * 1.8, 0xffffff, 0.82);
  pool.put(wind[frame], x, y, width, height * 1.4, 0xffffff, 0.72);
  pool.put(crest[frame], x, y, width, height * 1.4, 0xffffff, 0.72);
  return true;
}
