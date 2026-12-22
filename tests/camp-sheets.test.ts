import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import sharp from 'sharp';
import source from '../reference/troops/camp-poses-19.json';
import { maxTroopLevel, TROOP_KEYS } from '../src/game/data';
import { campSheet } from '../src/game/camp-sheets';

/** What a Retina desktop's opening view draws per world pixel; a phone draws 1.2 to 1.33. */
const OPENING_VIEW = 1.67;
/** The largest cell the bake allows. */
const MAX_CELL = 512;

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
      expect(info.width).toBe(art.frames.frameWidth * (art.walkFrames + 1));
      expect(info.height).toBe(art.frames.frameHeight);
      verified.add(animation);
    }
  }
  expect(verified.size).toBe(365);
});

it('keeps every camp troop a player can own as sharp as the buildings around it', () => {
  const sheets = TROOP_KEYS.flatMap((kind) =>
    Array.from({ length: maxTroopLevel(kind) }, (_, i) => campSheet(kind, i + 1)),
  );
  const soft = sheets.filter(
    ({ size, frames }) =>
      frames.frameWidth < MAX_CELL && frames.frameWidth / size < OPENING_VIEW - 1e-6,
  );
  expect(soft.map(({ key }) => key)).toEqual([]);
});
