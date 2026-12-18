import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { createServer } from 'vite';
import { runtimeTables } from './vite-runtime-tables.mjs';

const plugin = runtimeTables();
plugin.configResolved({ publicDir: resolve('public') });
function pair(file) {
  const id = resolve('reference', file + '.json');
  const source = readFileSync(id, 'utf8');
  const result = plugin.transform(source, id);
  assert.ok(result);
  const before = JSON.parse(source);
  assert.ok(gzipSync(result.code).length < gzipSync(JSON.stringify(before)).length);
  return [before, JSON.parse(result.code)];
}

test('art paths and alternate skins round trip, including every effect and projectile binding', () => {
  function compare(before, after) {
    assert.deepEqual(Object.keys(after), Object.keys(before));
    for (const [name, entry] of Object.entries(before)) {
      assert.equal(after[name].path, entry.path);
      if (entry.variants) compare(entry.variants, after[name].variants);
    }
  }
  for (const [name, key] of [
    ['village', 'buildings'],
    ['effect', 'packs'],
    ['projectile', 'packs'],
    ['defense', 'kinds'],
  ]) {
    const [before, after] = pair('full-client/' + name + '-art');
    compare(before[key], after[key]);
    for (const binding of ['effects', 'emitters', 'projectiles'])
      assert.deepEqual(after[binding], before[binding]);
  }
  const id = resolve('reference/full-client/village-art.json');
  const invalid = JSON.parse(readFileSync(id, 'utf8'));
  invalid.buildings.townhall.sha256 = '0'.repeat(64);
  assert.throws(() => plugin.transform(JSON.stringify(invalid), id), /checksum mismatch/);
});

test('keeps runtime sound integrity and non-digest source maps', () => {
  const [before, after] = pair('troop-sounds/sounds');
  delete before.sources;
  assert.deepEqual(after, before);
  const other = JSON.stringify({ sources: { a: 'not a hash' }, sha256: 'a'.repeat(64) });
  assert.equal(plugin.transform(other, '/reference/example.json'), null);
  assert.equal(plugin.transform(other, '/other/progression.json'), null);
});

async function snapshot(compact) {
  const server = await createServer({
    configFile: false,
    plugins: compact ? [{ ...runtimeTables(), apply: 'serve' }] : [],
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: 'error',
  });
  try {
    const load = (name) => server.ssrLoadModule('/src/game/' + name + '.ts');
    const { GameModel, makeBuilding } = await load('model');
    const data = await load('data');
    const { troopFacility, TROOP_UNLOCK } = await load('army-unlocks');
    const { isSiege, superLevelOffset } = await load('special-troops');
    const model = new GameModel();
    const progression = await server.ssrLoadModule('/reference/full-client/progression.json');
    assert.equal('king' in progression.default, !compact);
    const buildings = [],
      troops = [];
    for (const [kind, def] of Object.entries(data.BUILDINGS)) {
      for (let level = 1; level <= def.maxLevel; level++) {
        const building = makeBuilding(1, kind, 10, 10, level);
        model.state.buildings = [building];
        buildings.push([
          kind,
          level,
          data.buildingHp(kind, level),
          data.defenseDps(kind, level),
          model.capacity,
          model.spellCapacity,
        ]);
      }
    }
    for (const kind of data.TROOP_KEYS) {
      for (let level = 1; level <= data.maxTroopLevel(kind); level++)
        troops.push([
          kind,
          level,
          troopFacility(kind),
          isSiege(kind),
          superLevelOffset(kind),
          data.troopStatsAt(kind, level),
        ]);
    }
    const { nativeNames, nativeLevels } = await load('native-data');
    const combat = {};
    for (const table of [
      'characters',
      'heroes',
      'pets',
      'items',
      'spells',
      'abilities',
      'projectiles',
      'buildings',
      'traps',
      'weapons',
      'upgrades',
      'guardians',
    ]) {
      combat[table] = Object.fromEntries(
        nativeNames(table).map((name) => {
          const rows = nativeLevels(table, name);
          assert.equal(rows, nativeLevels(table, name));
          assert.ok(Object.isFrozen(rows) && rows.every(Object.isFrozen));
          return [name, rows];
        }),
      );
    }
    return { combat, buildings, troops, unlocks: TROOP_UNLOCK, definitions: data.BUILDINGS };
  } finally {
    await server.close();
  }
}

test('full and production tables give identical building, capacity, unlock and troop stats', async () => {
  pair('full-client/progression');
  const [raw, packed] = pair('full-client/combat');
  assert.ok(JSON.stringify(packed).length < 0.55 * JSON.stringify(raw).length);
  assert.deepEqual(packed.traps, raw.traps);
  const baseline = await snapshot(false);
  const compact = await snapshot(true);
  assert.deepEqual(compact, baseline);
  console.log(
    Object.values(baseline.combat).flatMap(Object.values).flat().length,
    'combat rows,',
    baseline.buildings.length,
    'building levels and',
    baseline.troops.length,
    'troop levels',
  );
});

test('drops extraction digests while retaining texture coordinates and integrity checks', () => {
  const hash = 'a'.repeat(64);
  const runtime = { textures: { 'ui.sctx': { page: 2, sha256: hash } }, sha256: hash };
  const data = {
    textures: { 'ui_0.sctx': hash },
    rows: [
      { path: 'tile.png', rgbaSha256: hash, originalRgbaSha256: hash, originX: 0.25 },
      runtime,
    ],
    sound: { path: 'sound.ogg', sha256: hash },
    other: { textures: { 'ui.sctx': 'unpacked' }, rgbaSha256: 'unverified' },
  };
  const result = JSON.parse(plugin.transform(JSON.stringify(data), '/reference/example.json').code);
  assert.deepEqual(result, {
    rows: [{ path: 'tile.png', originX: 0.25 }, runtime],
    sound: data.sound,
    other: data.other,
  });
});
