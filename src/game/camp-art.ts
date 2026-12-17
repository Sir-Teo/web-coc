import index from '../../reference/full-client/world-portraits.json' with { type: 'json' };
import { worldPortrait } from './world-portraits';

export const CAMP_ART_LEVELS = index.camp.origins.map((_, i) => i + 1);
const safeLevel = (level: number) =>
  Math.min(CAMP_ART_LEVELS.length, Math.max(1, Math.floor(level) || 1));
export const campTexture = (level: number) =>
  safeLevel(level) === 1 ? 'camp' : `camp-level-${safeLevel(level)}`;
export const campAsset = (level: number) => worldPortrait('camp', safeLevel(level))!;

// Destroyed camps keep the existing rubble sizes, independent of the live pose.
const ruinWidths = [88, 112, 112, 112, 112, 124, 132, 132];
export const campArt = (level: number) => ({
  width: ruinWidths[Math.min(ruinWidths.length, safeLevel(level)) - 1],
});
