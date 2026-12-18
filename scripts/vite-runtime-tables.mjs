import { recordEncoder } from './pack-records.mjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const digest = /^[0-9a-f]{64}$/;
const mapRows = (rows, project) =>
  Object.fromEntries(Object.entries(rows).map(([name, row]) => [name, project(row)]));

const troopFields = [
  'Name',
  'BarrackLevel',
  'ProductionBuilding',
  'VisualLevel',
  'AttackSpeed',
  'DPS',
  'IsFlying',
  'AttackRange',
  'Speed',
  'HousingSpace',
  'DamageRadius',
  'PreferedTargetBuilding',
  'IsJumper',
  'DieDamageRadius',
];

// Only the importer uses pixel digests and source texture archive checksums.
// The game reads texture descriptors and checks audio hashes at runtime.
function stripArtAudit(row) {
  if (!row || typeof row !== 'object') return false;
  let changed = false;
  for (const key in row) {
    const value = row[key];
    if (
      ((key === 'rgbaSha256' || key === 'originalRgbaSha256') &&
        typeof value === 'string' &&
        digest.test(value)) ||
      (key === 'textures' &&
        value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        Object.keys(value).length > 0 &&
        Object.entries(value).every(
          ([name, hash]) => name.endsWith('.sctx') && typeof hash === 'string' && digest.test(hash),
        ))
    ) {
      delete row[key];
      changed = true;
    } else if (value && typeof value === 'object' && stripArtAudit(value)) {
      changed = true;
    }
  }
  return changed;
}

function packCombat(data) {
  const encoder = recordEncoder();
  // Extra buildings reads raw trap rows. Globals, licences and Town Hall
  // records have their own direct readers and stay available as objects.
  for (const table of [
    'characters',
    'heroes',
    'pets',
    'items',
    'spells',
    'abilities',
    'projectiles',
    'buildings',
  ]) {
    data[table] = mapRows(data[table], (rows) => rows.map(encoder.encode));
  }
  data.rowDictionary = encoder.dictionary();
}

function projectProgression({ buildings, troopDefs }) {
  // The Laboratory and Hero Hall have their own versioned upgrade tables. This
  // archive still supplies unlocks, troop defaults and extended building stats.
  return {
    troopDefs: mapRows(troopDefs, (row) =>
      Object.fromEntries(
        troopFields.filter((key) => Object.hasOwn(row, key)).map((key) => [key, row[key]]),
      ),
    ),
    buildings: mapRows(buildings, ({ name, levels }) => ({
      name,
      levels: levels.map(
        (
          { townhall, hp, dps, rate, capacity, size, damage, range, minRange, splash, targets },
          i,
        ) => ({
          townhall,
          hp,
          dps,
          rate,
          capacity,
          // Only extra-buildings reads these defaults from the first tier.
          ...(i === 0 ? { size, damage, range, minRange, splash, targets } : {}),
        }),
      ),
    })),
  };
}

function graphIndex(data, publicDir) {
  function graph({ path, sha256, variants }) {
    if (!/^assets\/(?:[\w-]+\/)+graph\.json$/.test(path))
      throw Error(`Invalid graph path: ${path}`);
    const actual = createHash('sha256')
      .update(readFileSync(join(publicDir, path)))
      .digest('hex');
    if (actual !== sha256) throw Error(`Graph checksum mismatch: ${path}`);
    return variants ? { path, variants: mapRows(variants, graph) } : { path };
  }
  if (data.buildings) return { buildings: mapRows(data.buildings, graph) };
  if (data.kinds) return { kinds: mapRows(data.kinds, graph) };
  const { effects, emitters, projectiles } = data;
  return { effects, emitters, projectiles, packs: mapRows(data.packs, graph) };
}

// Keep the original extraction records in reference/ and in development. Run
// after atlas assignment and integrity checks. Never remove runtime sha256
// fields (in particular the ones used for audio subresource integrity).
export function runtimeTables() {
  let publicDir;
  return {
    name: 'runtime-tables',
    apply: 'build',
    enforce: 'pre',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    transform(code, id) {
      if (!/\/reference\/.*\.json$/.test(id)) return null;
      let data;
      if (id.endsWith('/reference/full-client/progression.json')) {
        data = projectProgression(JSON.parse(code));
      } else if (
        /\/reference\/full-client\/(village|defense|projectile|effect)-art\.json$/.test(id)
      ) {
        data = graphIndex(JSON.parse(code), publicDir);
      } else {
        const artAudit =
          code.includes('rgbaSha256"') ||
          code.includes('originalRgbaSha256"') ||
          code.includes('.sctx"');
        if (!artAudit && !code.includes('"sources"') && !code.includes('Sha256"')) return null;
        data = JSON.parse(code);
        if (!data || Array.isArray(data) || typeof data !== 'object') return null;
        let changed = artAudit && stripArtAudit(data);
        for (const [key, value] of Object.entries(data)) {
          const sourceHashes =
            key === 'sources' &&
            value &&
            !Array.isArray(value) &&
            typeof value === 'object' &&
            Object.values(value).every((hash) => typeof hash === 'string' && digest.test(hash));
          if (
            sourceHashes ||
            (key.endsWith('Sha256') && typeof value === 'string' && digest.test(value))
          ) {
            delete data[key];
            changed = true;
          }
        }
        if (id.endsWith('/reference/full-client/combat.json')) {
          packCombat(data);
          changed = true;
        }
        if (!changed) return null;
      }
      return { code: JSON.stringify(data), map: null };
    },
  };
}
