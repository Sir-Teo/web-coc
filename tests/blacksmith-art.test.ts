import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { it, expect } from 'vitest';
import sharp from 'sharp';
import art from '../reference/hud/blacksmith-19.json' with { type: 'json' };
import catalog from '../reference/full-client/catalog.json' with { type: 'json' };
import { worldOrigin } from '../src/game/world-portraits';
import { BUILDINGS, asset } from '../src/game/data';
import { ORE_KEYS } from '../src/game/equipment';
import { ITEM_BY_SLUG } from '../src/game/native-hero-data';
import { equipmentAttributes } from '../src/ui/equipment-attributes';
import { equipmentStatIcon, oreImage } from '../src/ui/equipment-art';

it('registers each Blacksmith level at its source origin with the complete frame', async () => {
  const rows = catalog.portraits.filter(row => row.path.startsWith('assets/catalog-native/blacksmith/'));
  expect(rows.map(row => row.level)).toEqual(Array.from({ length: 10 }, (_, i) => i + 1));
  const top = asset('blacksmith', BUILDINGS.blacksmith.maxLevel);
  expect(top).toBe('/assets/home-19/blacksmith/portrait.png');
  expect((await sharp(`public${top}`).metadata()).hasAlpha).toBe(true);
  for (const row of rows) {
    const path = asset('blacksmith', row.level);
    expect(path).toBe('/' + row.path);
    expect(worldOrigin('blacksmith', row.level)).toEqual(row.bounds.slice(0, 2));
    const { data, info } = await sharp(`public${path}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect([info.width, info.height]).toEqual([row.width, row.height]);
    expect(createHash('sha256').update(data).digest('hex'), path).toBe(row.rgbaSha256);
  }
});

it('ships the inspected tile, socket, shared level badges and ore exports', async () => {
  for (const { path, size, sha256 } of Object.values(art.assets)) {
    const png = await readFile('public/' + path);
    expect(createHash('sha256').update(png).digest('hex'), path).toBe(sha256);
    const { width, height, hasAlpha } = await sharp(png).metadata();
    expect([width, height, hasAlpha], path).toEqual([...size, true]);
  }
  for (const ore of ORE_KEYS) expect(oreImage(ore)).toContain('/' + art.assets[ore].path);
});

it('resolves every equipment stat icon to a shipped PNG', async () => {
  const paths = new Set(
    [...ITEM_BY_SLUG.keys()].flatMap((slug) =>
      equipmentAttributes(slug, 1).map(([label]) => equipmentStatIcon(label)),
    ),
  );
  for (const path of paths) {
    const image = await sharp('public' + path).metadata();
    expect(image.format, path).toBe('png');
    expect(image.hasAlpha, path).toBe(true);
  }
});
