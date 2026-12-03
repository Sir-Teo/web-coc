import { expect, it } from 'vitest';
import type { CastleRequest } from '../src/game/army';
import { castleDonationLevel, castleReinforcements, validCastleStock, type CastleStack } from '../src/game/castle-request';
import { GameModel, makeBuilding } from '../src/game/model';
import { validateSave } from '../src/game/save';

const request: CastleRequest = {
  troops: [['wallwrecker', 1], ['battleblimp', 1], ['balloon', 7], ['dragon', 1]],
  spells: [['rage', 1], ['freeze', 1]],
};
const received: CastleStack[] = [
  { kind: 'wallwrecker', level: 5, count: 1 }, { kind: 'battleblimp', level: 5, count: 1 },
  { kind: 'rage', level: 6, count: 1 }, { kind: 'freeze', level: 7, count: 1 },
];

function village(raidMedals: number) {
  const m = new GameModel();
  m.state.obstacles = [];
  const castle = m.state.buildings.find(b => b.kind === 'clancastle');
  if (castle) { delete castle.locked; castle.level = 13; }
  else m.state.buildings.push(makeBuilding(m.state.nextId++, 'clancastle', 32, 18, 13));
  m.state.raidMedals = raidMedals;
  m.state.castleStock = structuredClone(received);
  return m;
}

it('prices the photographed 31-medal army, receives only the missing troops, and keeps the funds and levels after reload', () => {
  const m = village(46);
  const home = structuredClone(m.state.army), gold = m.state.gold;
  const offer = castleReinforcements(13, request, received);
  expect(offer).toEqual({
    missing: [{ kind: 'balloon', count: 7, level: castleDonationLevel('balloon', 13) },
      { kind: 'dragon', count: 1, level: castleDonationLevel('dragon', 13) }],
    used: { troops: 55, spells: 3, siege: 2 }, price: 31,
  });
  expect(m.buyCastleReinforcements(request, 31)).toBe(true);
  expect(m.state.castleStock).toEqual([...received, ...offer.missing]);
  expect(m.state.raidMedals).toBe(15);
  expect(m.buyCastleReinforcements(request, 31)).toBe(false);
  expect(m.state.gold).toBe(gold);
  expect(m.state.army).toEqual(home);
  const saved = JSON.parse(JSON.stringify(m.state));
  expect(validateSave(saved)).toBe(true);
  expect(new GameModel(saved).state.castleStock).toEqual(m.state.castleStock);
});

it('preserves existing inventory and requests on insufficient funds, expired quotes or an empty purchase', () => {
  const m = village(30);
  const before = structuredClone(m.state);
  expect(m.buyCastleReinforcements(request, 31)).toBe(false);
  expect(m.buyCastleReinforcements(request, 1)).toBe(false);
  expect(m.buyCastleReinforcements({ troops: [], spells: [] }, 0)).toBe(false);
  expect(m.state).toEqual(before);
});

it('accounts for occupied space and keeps lower-level donations separate from bought units', () => {
  const stock: CastleStack[] = [{ kind: 'balloon', level: 1, count: 2 }, { kind: 'giant', level: 1, count: 3 }];
  const offer = castleReinforcements(13, request, stock);
  expect(offer.missing).toContainEqual({ kind: 'balloon', count: 5, level: castleDonationLevel('balloon', 13) });
  expect(offer.missing.find(entry => entry.kind === 'dragon')).toBeUndefined();
  expect(offer.price).toBe(15 + 30 + 9);
  expect(offer.used).toEqual({ troops: 50, spells: 3, siege: 2 });
});

it('rejects imported duplicate stacks, impossible levels, currencies and capacity, while accepting older villages', () => {
  const m = village(1);
  expect(validCastleStock(received, 13)).toBe(true);
  expect(validCastleStock([...received, received[0]], 13)).toBe(false);
  expect(validCastleStock([{ kind: 'balloon', level: 1, count: 12 }], 13)).toBe(false);
  expect(validCastleStock([{ kind: 'dragon', level: 999, count: 1 }], 13)).toBe(false);
  expect(validCastleStock([{ kind: 'superbarbarian', level: 1, count: 1 }], 13)).toBe(false);
  for (const raidMedals of [0.5, -1, 5001]) expect(validateSave({ ...m.state, raidMedals })).toBe(false);
  delete m.state.raidMedals;
  delete m.state.castleStock;
  expect(validateSave(m.state)).toBe(true);
});
