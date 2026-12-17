import { homeLevels, expandedPortrait } from './home-expansion';
import catalog from '../../reference/garrison/catalog.json' with { type: 'json' };

export const CASTLE_LEVELS = catalog.castles['Clan Castle'];
export const castleStats = (level: number) =>
  level === homeLevels.clancastle.level ? homeLevels.clancastle : CASTLE_LEVELS[level - 1];
export const castleClock = (sleep: boolean) => sleep ? 35 / 24 : 0;
export const CASTLE_CONTROLS = {
  CoinsBackFull: false,
  CoinsBackHalf: false,
  CoinsFrontFull: false,
  CoinsFrontHalf: false,
  CoinsRoofFull: false,
  CoinsRoofHalf: false,
  badge: false,
  alliance_name: false,
  shadow_edit: false,
} as const;

export const castleTexture = (level = 1) => `clancastle-level-${level}`;
export const castleAsset = (level = 1) => expandedPortrait('clancastle', level) ?? `/assets/garrison-native/castle/castle-${level}.png`;
/** Original portrait bounds; local world registration shares the native building anchor. */
export const CASTLE_ART = {
  width: 199 * 1.2,
  height: 242 * 1.2,
  originX: 105 / 199,
  originY: 180 / 242,
};
