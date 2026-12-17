import { describe, it, expect } from 'vitest';
import { wallAsset, wallBodyFields, wallTexture, WALL_ART_LEVELS } from '../src/game/wall-art';
import { asset, buildingTexture, BUILDINGS } from '../src/game/data';

describe('wall level artwork', () => {
  it('joins rear arms and caps only ends, turns and T-junctions', () => {
    expect(wallBodyFields(false, false, false, false)).toEqual(['ExportName']);
    expect(wallBodyFields(false, false, false, true)).toEqual(['ExportName_corner']);
    expect(wallBodyFields(true, false, false, true)).toEqual(['ExportName_1']);
    expect(wallBodyFields(false, true, true, false)).toEqual(['ExportName_2']);
    expect(wallBodyFields(true, true, false, false)).toEqual(['ExportName_corner_3']);
    expect(wallBodyFields(true, false, true, true)).toEqual(['ExportName_corner_1']);
    expect(wallBodyFields(true, true, true, true)).toEqual(['ExportName_3']);
  });

  it('maps every supported level to distinct art and preserves a safe legacy fallback', () => {
    expect(WALL_ART_LEVELS).toHaveLength(20);
    expect(new Set(WALL_ART_LEVELS.map(wallTexture)).size).toBe(20);
    expect(wallTexture(1)).toBe('wall');
    expect(buildingTexture('wall', 1)).toBe('wall');
    expect(asset('wall', 1)).toBe(wallAsset(1));
    expect(wallTexture(0)).toBe('wall');
    expect(wallBodyFields(true, false, false, false, 8)).toEqual(['ExportName_1']);
    expect(wallBodyFields(true, false, false, false, 9)).toEqual(['ExportName_corner_1']);
    expect(asset('wall', 8)).toBe(wallAsset(8));
    expect(asset('wall', 12)).toBe('/assets/catalog-native/wall/level-12.png');
    expect(wallTexture(NaN)).toBe('wall');
    expect(wallTexture(-2)).toBe('wall');
    expect(BUILDINGS.wall.name).toBe('Wall');
  });
  it('keeps every supported post at its exact level for row placement', () => {
    for (const level of WALL_ART_LEVELS) {
      expect(wallAsset(level)).toBe(`/assets/catalog-native/wall/level-${level}.png`);
      expect(buildingTexture('wall', level)).toBe(wallTexture(level));
    }
    expect(wallTexture(99)).toBe('wall-level-20');
  });
});
