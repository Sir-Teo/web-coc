import { it, expect } from 'vitest';
import { asset, buildingTexture } from '../src/game/data';
import { CAMP_ART_LEVELS, campAsset, campTexture } from '../src/game/camp-art';

it('uses a distinct camp render for all fourteen levels, including invalid-level fallback', () => {
  expect(CAMP_ART_LEVELS).toHaveLength(14);
  expect(new Set(CAMP_ART_LEVELS.map(campTexture)).size).toBe(14);
  for (const level of CAMP_ART_LEVELS) {
    expect(asset('camp', level)).toBe(campAsset(level));
    expect(buildingTexture('camp', level)).toBe(campTexture(level));
  }
  expect(campTexture(NaN)).toBe('camp');
  expect(campTexture(0)).toBe('camp');
  expect(campTexture(99)).toBe('camp-level-14');
});
