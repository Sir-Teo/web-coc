import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import sharp from 'sharp';
import source from '../reference/troops/camp-poses-19.json';
import { TROOP_KEYS } from '../src/game/data';
import { campSheet, CAMP_FRAMES } from '../src/game/camp-sheets';

it('resolves each camp level to its source animation and a complete local sheet', async () => {
  expect(Object.keys(source.clips).sort()).toEqual([...TROOP_KEYS].sort());
  const verified = new Set<string>();
  for (const kind of TROOP_KEYS) {
    for (const [index, animation] of source.clips[kind].entries()) {
      const art = campSheet(kind, index + 1);
      const pose = source.animations[animation as keyof typeof source.animations];
      expect(art.idleFrame).toBe(pose.walk.frames.length);
      expect(art.frameMs).toBeGreaterThan(0);
      expect(art.size).toBeGreaterThan(0);
      if (verified.has(animation)) continue;
      const file = readFileSync('public' + art.url);
      expect(createHash('sha256').update(file).digest('hex'), animation).toBe(pose.sha256);
      const info = await sharp(file).metadata();
      expect(info.width).toBe(CAMP_FRAMES.frameWidth * (art.walkFrames + 1));
      expect(info.height).toBe(CAMP_FRAMES.frameHeight);
      verified.add(animation);
    }
  }
  expect(verified.size).toBe(365);
});
