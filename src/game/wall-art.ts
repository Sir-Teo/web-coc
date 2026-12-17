import index from '../../reference/full-client/world-portraits.json' with { type: 'json' };
import { worldPortrait } from './world-portraits';

export const WALL_ART_LEVELS = index.wall.origins.map((_, i) => i + 1);
const safeLevel = (level: number) =>
  Math.min(WALL_ART_LEVELS.length, Math.max(1, Math.floor(level) || 1));
export const wallTexture = (level: number) =>
  safeLevel(level) === 1 ? 'wall' : `wall-level-${safeLevel(level)}`;
export const wallAsset = (level: number) => worldPortrait('wall', safeLevel(level))!;

// The two source arms run up-left and up-right. A tile owns the links to its
// two rear neighbors. Ends, turns and T-junctions have a separate cap.
export function wallBodyFields(
  left: boolean,
  right: boolean,
  frontLeft: boolean,
  frontRight: boolean,
  level = 20,
) {
  const count = Number(left) + Number(right) + Number(frontLeft) + Number(frontRight);
  const turn = count === 2 && !(left && frontRight) && !(right && frontLeft);
  const corner = level >= 9 && (count === 1 || turn || count === 3);
  return WALL_FIELDS[(corner ? 4 : 0) + Number(left) + 2 * Number(right)];
}

const WALL_FIELDS = ['', '_corner'].flatMap((cap) =>
  ['', '_1', '_2', '_3'].map((arms) => [`ExportName${cap}${arms}`]),
);
