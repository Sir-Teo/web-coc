/** Forty-four buildable tiles, with a two-tile simulation border on each side. */
export const MAP_SIZE = 48;
/** Full-map Practice needs room for source deployment points at local tile 51. */
export const FULL_MAP_SIZE = 52;
export type BattleMapSize = typeof MAP_SIZE | typeof FULL_MAP_SIZE;
export const battleMapSize = (battle?: { boardSize?: BattleMapSize } | null): BattleMapSize =>
  battle?.boardSize === FULL_MAP_SIZE ? FULL_MAP_SIZE : MAP_SIZE;
// Measure from the nearest point on the board, including at a corner.
// A legal aim retains its original coordinates for both impacts and playback.
export function spellTargetInBounds(x: number, y: number, size: number, margin = 0) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const dx = Math.max(0, -x, x - size);
  const dy = Math.max(0, -y, y - size);
  if (!dx || !dy) return dx + dy <= margin;
  return Math.hypot(dx, dy) <= margin;
}

export const DEPLOY_MARGIN = 1.5;
export const BUILD_MIN = 2;
export const BUILD_MAX = MAP_SIZE - 2;
export const LEGACY_MAP_SIZE = 28;
export const SAVE_VERSION = 4;
export type GridVersion = 2 | 3 | 4;
const EXPANDED_DEFENSES = new Set(['cannon', 'archertower', 'mortar']);
const EXPANDED_ARMY = new Set(['camp', 'herohall']);
export const gridSize = (version: GridVersion = SAVE_VERSION) =>
  version === 2 ? LEGACY_MAP_SIZE : MAP_SIZE;
export const footprintSize = (
  kind: string,
  currentSize: number,
  version: GridVersion = SAVE_VERSION,
) =>
  version === 2 && EXPANDED_DEFENSES.has(kind)
    ? 2
    : version < 4 && EXPANDED_ARMY.has(kind)
      ? 3
      : currentSize;
