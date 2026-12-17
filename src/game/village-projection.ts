import { MAP_SIZE, FULL_MAP_SIZE } from './grid';

// The painted surround covers the full supported zoom-out view beyond the playable grid.
export const TERRAIN_SCALE = 1.35;
export const WORLD = {
  left: 896 - MAP_SIZE * 32,
  width: MAP_SIZE * 64,
  height: MAP_SIZE * 32 + 299,
  ox: 896,
  oy: 112,
  tw: 64,
  th: 32,
};
export const FULL_MAP_WORLD = {
  ...WORLD,
  left: 896 - FULL_MAP_SIZE * 32,
  width: FULL_MAP_SIZE * 64,
  height: FULL_MAP_SIZE * 32 + 299,
};
/** Non-allocating `iso` for hot loops: writes into and returns `out`. */
export const isoInto = <T extends { x: number; y: number }>(out: T, x: number, y: number) => {
  out.x = WORLD.ox + (x - y) * 32;
  out.y = WORLD.oy + (x + y) * 16;
  return out;
};
