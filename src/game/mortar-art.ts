import { MORTAR_LEVELS } from './mortar-stats';

export const MORTAR_ART_LEVELS = MORTAR_LEVELS.map((row) => row.level);
export const mortarTexture = (level = 1) => (level === 1 ? 'mortar' : `mortar-level-${level}`);
export type MortarBodyMode = 'normal' | 'equipped' | 'burst';
export const mortarAsset = (level = 1, mode: MortarBodyMode = 'normal') =>
  `/assets/buildings/mortar-native/level-${level}${mode === 'normal' || level < 8 ? '' : '-' + mode}.png`;
/** Common source bounds [-84,-22,89,146], registered to the local 3×3 footprint. */
export const MORTAR_ART = {
  scale: 1.2,
  anchorX: 0,
  anchorY: 60,
  altitudeScale: 0.8,
  width: 173 * 1.2,
  height: 168 * 1.2,
  originX: 84 / 173,
  originY: (60 + 22) / 168,
};

export function mortarBodyMode(building: { level: number; geared?: true; mortarMode?: 'normal' | 'burst' }): MortarBodyMode {
  if (building.level < 8 || (!building.geared && building.mortarMode !== 'normal')) return 'normal';
  return building.mortarMode === 'normal' ? 'equipped' : 'burst';
}
