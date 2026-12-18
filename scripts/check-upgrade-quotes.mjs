// Called by check-apk-upgrades.py. Exercise the same model getters as the menus.
import assert from 'node:assert/strict';
import { json } from 'node:stream/consumers';
import { createServer } from 'vite';

const source = await json(process.stdin);
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
});
try {
  const load = (name) => server.ssrLoadModule(`/src/game/${name}.ts`);
  const { GameModel } = await load('model');
  const { TROOP_SOURCE } = await load('native-units');
  const { SPELL_SOURCE } = await load('spell-progression');
  const { SQUADS } = await load('squads');
  const { superOriginal } = await load('special-troops');
  const { researchMaximum } = await load('laboratory');
  const {
    HERO_SOURCE,
    PET_SOURCE,
    heroUpgradeQuote,
    heroMaxLevel,
    petRow,
    petMaxLevel,
    petUpgradeQuote,
    petUnlockHouse,
  } = await load('native-hero-data');
  const m = new GameModel();
  console.log('Checking upgrade quotes against APK content', source.version);
  function check(group, table, names, maximum, read, expected) {
    let count = 0;
    for (const [kind, name] of Object.entries(names)) {
      const entry = source[table][name];
      assert.ok(entry, `Missing ${table} record for ${name}`);
      assert.equal(maximum(kind), entry.upgrades.length + 1, `${name} maximum`);
      if (table === 'pets') assert.equal(petUnlockHouse(kind), entry.firstGate, `${name} unlock`);
      for (const [i, price] of entry.upgrades.entries()) {
        assert.deepEqual(read(kind, i + 1), price, `${name} level ${i + 2}`);
        count++;
      }
    }
    assert.equal(count, expected, `Review ${group} coverage`);
    console.log(group, Object.keys(names).length, 'entries,', count, 'upgrades');
  }
  const lab = (field) => (kind, level) => {
    m.state[field] = { [kind]: level };
    return {
      cost: m.researchCost(kind),
      seconds: m.researchSeconds(kind),
      resource: m.researchResource(kind),
      laboratory: m.researchLaboratory(kind),
    };
  };
  const troops = Object.fromEntries(
    Object.entries(TROOP_SOURCE).filter(([kind]) => !superOriginal(kind)),
  );
  const squads = Object.fromEntries(
    Object.entries(SQUADS).map(([kind, squad]) => [kind, squad.source]),
  );
  check(
    'Troops and siege machines',
    'characters',
    troops,
    researchMaximum,
    lab('troopLevels'),
    343,
  );
  check('Spells', 'spells', SPELL_SOURCE, researchMaximum, lab('spellLevels'), 123);
  check('Squads', 'characters', squads, researchMaximum, lab('squadLevels'), 24);
  check(
    'Heroes',
    'heroes',
    HERO_SOURCE,
    heroMaxLevel,
    (kind, current) => {
      const { level, ...quote } = heroUpgradeQuote(kind, current);
      assert.equal(level, current + 1);
      return quote;
    },
    504,
  );
  check(
    'Pets',
    'pets',
    PET_SOURCE,
    petMaxLevel,
    (kind, current) => {
      const { level, ...quote } = petUpgradeQuote(kind, current);
      assert.equal(level, current + 1);
      return { ...quote, laboratory: Number(petRow(kind, level).LaboratoryLevel) };
    },
    148,
  );
} finally {
  await server.close();
}
