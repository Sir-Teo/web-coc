// The Classic field artwork repeats at 56 × 42 source units. Scale that diamond
// uniformly to the renderer's existing horizontal tile width.
import classic from '../../reference/scenery/classic.json' with { type: 'json' };

export const TILE_WIDTH = 64;
export const FIELD_ART_SCALE = TILE_WIDTH / classic.sourceTile[0];
export const TILE_ASPECT = classic.sourceTile[1] / classic.sourceTile[0];
export const TILE_HEIGHT = TILE_WIDTH * TILE_ASPECT;
export const TILE_HALF_WIDTH = TILE_WIDTH / 2;
export const TILE_HALF_HEIGHT = TILE_HEIGHT / 2;

// Client building sockets use the same vertical projection on the village field and in battle.
export const FIELD_ALTITUDE = 0.6;

// Flat offsets in client particle tables use hundredths of a tile.
export const EFFECT_GROUND_X = TILE_HALF_WIDTH / 100;
export const EFFECT_GROUND_Y = TILE_HALF_HEIGHT / 100;
