import { existsSync } from 'node:fs';
import sharp from 'sharp';
import { expect, it } from 'vitest';
import { BUILDINGS, type BuildingKind } from '../src/game/data';
import { DECORATIONS } from '../src/game/decorations';
import { makeBuilding } from '../src/game/model';
import { ownedPortrait } from '../src/ui/building-portrait-art';
import { largePortrait, listPortrait } from '../src/ui/large-portrait';

const sizes = async (image: string) => {
  const { width, height } = await sharp('public' + image).metadata();
  return { width: width!, height: height! };
};
const owned = (Object.keys(BUILDINGS) as BuildingKind[]).flatMap((kind) =>
  Array.from({ length: BUILDINGS[kind].maxLevel }, (_, i) =>
    ownedPortrait(makeBuilding(1, kind, 10, 10, i + 1)),
  ),
);

it('gives every building and decoration a picture that fills a Shop card without heavy stretching', async () => {
  const pictures = [...owned, ...Object.values(DECORATIONS).map((d) => '/' + d.art.path)];
  const soft: string[] = [];
  for (const picture of new Set(pictures.map(largePortrait))) {
    const { width, height } = await sizes(picture);
    // The picture area of a card on a Retina desktop.
    if (Math.min(584 / width, 396 / height) > 2.4) soft.push(`${picture} ${width}×${height}`);
  }
  expect(soft).toEqual([]);
});

it('keeps the shape of the catalog picture, so nothing moves in the menus', async () => {
  let swapped = 0;
  for (const picture of new Set(owned)) {
    const large = largePortrait(picture);
    if (large === picture) continue;
    swapped++;
    expect(existsSync('public' + large), large).toBe(true);
    const [a, b] = [await sizes(picture), await sizes(large)];
    // The Cannon's menu icon is cropped more tightly than its catalog pose.
    if (!picture.includes('/cannon-native/'))
      expect(Math.abs(a.width / a.height / (b.width / b.height) - 1), large).toBeLessThan(0.02);
  }
  expect(swapped).toBeGreaterThan(350);
});

it('matches the names of the production build and leaves other pictures alone', () => {
  expect(largePortrait('/assets/catalog-native/wall/level-3.webp')).toBe(
    '/assets/menu-portraits/wall/level-3.webp',
  );
  expect(largePortrait('/assets/catalog-native/wall/level-99.png')).toBe(
    '/assets/catalog-native/wall/level-99.png',
  );
  expect(largePortrait('/assets/home-19/wall/portrait.png')).toBe(
    '/assets/home-19/wall/portrait.png',
  );
  // A list icon of an ordinary building stays small; a wall's would be stretched there too.
  const hall = '/assets/catalog-native/town-hall/level-5.png';
  expect(listPortrait(hall)).toBe(hall);
  expect(listPortrait('/assets/catalog-native/wall/level-5.png')).toBe(
    '/assets/menu-portraits/wall/level-5.webp',
  );
});
