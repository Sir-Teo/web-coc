import { expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { buildingTexture, type BuildingKind } from '../src/game/data';
import { worldOrigin, worldPortrait } from '../src/game/world-portraits';
import world from '../reference/full-client/world-portraits.json';
import { expandedLevel } from '../src/game/home-expansion';
import catalog from '../reference/full-client/catalog.json';
import barracks from '../public/assets/village-native/barracks/graph.json';
import laboratory from '../public/assets/village-native/laboratory/graph.json';
import spellFactory from '../public/assets/village-native/spellfactory/graph.json';
import { buildingPortrait } from '../src/ui/building-portrait-art';

it('binds resource and Army facility cards to the pinned body and base of each level', () => {
  let portraits = 0;
  for (const [kind, name] of [
    ['goldmine', 'Gold Mine'],
    ['collector', 'Elixir Collector'],
    ['goldstorage', 'Gold Storage'],
    ['elixirstorage', 'Elixir Storage'],
    ['barracks', 'Barracks'],
    ['laboratory', 'Laboratory'],
    ['spellfactory', 'Spell Factory'],
  ]) {
    for (const row of catalog.portraits.filter((row) => row.name === name)) {
      expect(row.artReferences).toMatchObject({
        ExportName: expect.any(String),
        ExportNameBase: expect.any(String),
      });
      expect(buildingPortrait(kind, row.level)).toBe(`/${row.path}`);
      portraits++;
    }
  }
  expect(portraits).toBe(116);
});

it('matches the body and base selected by the village renderer for every Army facility tier', () => {
  const facilities = [
    ['Barracks', barracks],
    ['Laboratory', laboratory],
    ['Spell Factory', spellFactory],
  ] as const;
  for (const [name, pack] of facilities) {
    const rows = catalog.portraits.filter((row) => row.name === name);
    expect(rows).toHaveLength(pack.levels.length);
    for (const row of rows) {
      const refs = pack.levels.find(({ level }) => level === row.level)?.refs;
      expect(refs, row.id).toBeDefined();
      expect(row.artReferences.ExportName, row.id).toBe(refs?.ExportName.export);
      expect(row.artReferences.ExportNameBase, row.id).toBe(refs?.ExportNameBase.export);
    }
  }
});

it('binds Town Hall, core support, Air Defense, traps, and low-tier Builder Huts to native catalog portraits', () => {
  for (const [kind, name] of [
    ['townhall', 'Town Hall'],
    ['herohall', 'Hero Hall'],
    ['blacksmith', 'Blacksmith'],
    ['airdefense', 'Air Defense'],
    ['bomb', 'Bomb'],
    ['giantbomb', 'Giant Bomb'],
    ['airbomb', 'Air Bomb'],
    ['springtrap', 'Spring Trap'],
  ]) {
    const rows = catalog.portraits.filter((row) => row.name === name);
    expect(rows.length, kind).toBeGreaterThan(0);
    for (const row of rows) expect(buildingPortrait(kind, row.level)).toBe(`/${row.path}`);
  }
  for (const level of [1, 2, 3, 4])
    expect(buildingPortrait('builder', level)).toBe(
      `/assets/catalog-native/builders-hut/level-${level}.png`,
    );
  for (const level of [5, 6, 7, 8]) expect(buildingPortrait('builder', level)).toBeUndefined();
});

it('keeps each shared village pose registered under a distinct level key', () => {
  const rows = new Map(catalog.portraits.map((row) => [row.id, row]));
  const keys = new Set<string>();
  let expansion = 0;
  for (const [kind, family] of Object.entries(world)) {
    family.origins.forEach((origin, i) => {
      const level = i + 1;
      const id = `${family.slug}-${level}`;
      const path = worldPortrait(kind, level);
      expect(path, id).toBe(`/assets/catalog-native/${family.slug}/level-${level}.png`);
      expect(existsSync('public' + path), id).toBe(true);
      expect(worldOrigin(kind, level), id).toEqual(origin);
      const row = rows.get(id);
      if (row) expect(origin, id).toEqual(row.bounds.slice(0, 2));
      else {
        expect(expandedLevel(kind, level), id).toBeDefined();
        expansion++;
      }
      const key = buildingTexture(kind as BuildingKind, level);
      expect(keys.has(key), id).toBe(false);
      keys.add(key);
    });
  }
  expect(expansion).toBe(16);
  expect(keys.size).toBe(370);
});

it('preserves transparent APK crops and all RGBA pixels for camps and wall posts', async () => {
  const rows = catalog.portraits.filter((r) => ['army-camp', 'wall'].includes(r.kind));
  expect(rows).toHaveLength(33);
  for (const row of rows) {
    const { data, info } = await sharp('public/' + row.path)
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect([info.width, info.height, info.channels]).toEqual([row.width, row.height, 4]);
    expect(createHash('sha256').update(data).digest('hex'), row.id).toBe(row.rgbaSha256);
    expect(data[3]).toBe(0);
  }
});
