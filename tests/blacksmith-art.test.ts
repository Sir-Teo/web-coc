import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { it, expect } from 'vitest';
import sharp from 'sharp';
import art from '../reference/hud/blacksmith-19.json' with { type: 'json' };
import { asset } from '../src/game/data';
import { ORE_KEYS } from '../src/game/equipment';
import { ITEM_BY_SLUG } from '../src/game/native-hero-data';
import { equipmentAttributes } from '../src/ui/equipment-attributes';
import { equipmentStatIcon, oreImage } from '../src/ui/equipment-art';

it('keeps the full Blacksmith building registered inside a transparent border', async () => {
  const { data, info } = await sharp(`public${asset('blacksmith')}`)
    .extractChannel('alpha')
    .raw()
    .toBuffer({ resolveWithObject: true });
  expect([info.width, info.height]).toEqual([512, 512]);
  let border = 0;
  let visible = 0;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++) {
      const alpha = data[y * info.width + x];
      if (x < 4 || y < 4 || x >= info.width - 4 || y >= info.height - 4) border += alpha;
      if (alpha > 32) visible++;
    }
  expect(border).toBe(0);
  expect(visible).toBeGreaterThan(70000);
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
