import { describe, expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import {
  HERO_KINDS,
  PET_KINDS,
  PET_DISPLAY,
  petLevelCap,
  petMaxLevel,
  petRow,
  petUnlockHouse,
  petUpgradeQuote,
  type PetKind,
} from '../src/game/native-hero-data';
import { petStatsFor } from '../src/game/native-heroes';
import { num } from '../src/game/native-data';
import {
  petHouseState,
  petHouseView,
  petAssignmentView,
  petAttributes,
  PET_DESCRIPTIONS,
} from '../src/ui/pet-house';

function village(house: number, th = 18) {
  const m = new GameModel();
  m.state.buildings = [
    makeBuilding(1, 'townhall', 20, 20, th),
    makeBuilding(3, 'builder', 3, 3, 1),
  ];
  m.state.buildings.push(makeBuilding(2, 'herohall', 30, 20, m.maxLevel('herohall')));
  if (house) m.state.buildings.push(makeBuilding(4, 'pethouse', 30, 26, house));
  m.state.king = { level: 1 };
  m.state.heroes = Object.fromEntries(
    HERO_KINDS.filter((h) => h !== 'king').map((h) => [h, { level: 1 }]),
  );
  m.state.heroLineup = ['king', 'queen', 'prince', 'warden'];
  m.state.pets = {
    levels: Object.fromEntries(
      PET_KINDS.filter((k) => petUnlockHouse(k) <= house).map((k) => [k, 1]),
    ),
    assigned: {},
  };
  m.state.magicItems = { 'hammer-of-heroes': 1 };
  m.state.dark = 1e7;
  m.state.gems = 1e6;
  for (let i = 0; i < m.maxCount('darkstorage'); i++)
    m.state.buildings.push(
      makeBuilding(100 + i, 'darkstorage', 4 + i * 4, 28, m.maxLevel('darkstorage')),
    );
  return m;
}

describe('Pet House projection', () => {
  it('distinguishes locked, absent, constructing and completed facilities', () => {
    expect(petHouseState(village(0, 13)).state).toBe('locked');
    expect(petHouseState(village(0, 14)).state).toBe('missing');
    const m = village(1, 14),
      house = m.petHouse!;
    house.constructing = true;
    house.upgradeEnd = m.clock + 60000;
    expect(petHouseState(m).state).toBe('building');
    house.constructing = false;
    expect(petHouseState(m).state).toBe('ready');
  });
  for (let house = 1; house <= 12; house++)
    it(`House ${house}: every pet unlock, joining, next gate and actual maximum`, () => {
      const m = village(house);
      for (const k of PET_KINDS) {
        const view = petHouseView(m, k),
          cap = petLevelCap(k, house),
          max = petMaxLevel(k);
        expect(view.cap).toBe(cap);
        expect(view.max).toBe(max);
        if (petUnlockHouse(k) > house) {
          expect(view.state).toBe('locked');
          continue;
        }
        expect(view.state).toBe('ready');
        m.state.pets!.levels[k] = cap;
        const capped = petHouseView(m, k);
        expect(capped.state).toBe(cap === max ? 'maximum' : 'capped');
        if (cap < max) expect(capped.nextGate).toBe(num(petRow(k, cap + 1), 'LaboratoryLevel'));
        expect(capped.canResearch).toBe(false);
        delete m.state.pets!.levels[k];
        expect(petHouseView(m, k).state).toBe('joining');
      }
    });
  for (const kind of PET_KINDS)
    it(`${kind}: stats, researched level, assignment and exact resource/payment gates`, () => {
      const m = village(12),
        q = petUpgradeQuote(kind, 1)!;
      expect(PET_DESCRIPTIONS[kind]).toBeTruthy();
      for (let level = 1; level <= petMaxLevel(kind); level++) {
        const attributes = petAttributes(kind, level);
        expect(attributes.find((r) => r[0] === 'Hitpoints')![1]).toBe(
          petStatsFor({ kind, level }).hp.toLocaleString('en-US'),
        );
        expect(attributes.length).toBeGreaterThan(7);
        expect(attributes.every(([, v]) => v && !/\b(?:undefined|NaN|Infinity)\b/.test(v))).toBe(
          true,
        );
      }
      const view = petHouseView(m, kind);
      expect(view.quote).toEqual(q);
      expect(view.canResearch).toBe(true);
      expect(view.deployment).toBe('unassigned');
      expect(m.assignPet('king', kind)).toBe(true);
      expect(petHouseView(m, kind).deployment).toBe('ready');
      expect(petAssignmentView(m, kind, 'king').selected).toBe(true);
      m.state.king!.upgradeEnd = m.clock + 60000;
      expect(petHouseView(m, kind).deployment).toBe('hero-upgrading');
      delete m.state.king!.upgradeEnd;
      expect(m.assignPet('champion', kind)).toBe(true);
      expect(petHouseView(m, kind).deployment).toBe('benched');
      expect(petAssignmentView(m, kind, 'king').previous).toBe('champion');
      const other = PET_KINDS.find((k) => k !== kind)!;
      m.assignPet('king', other);
      expect(petAssignmentView(m, kind, 'king').replaced).toBe(PET_DISPLAY[other]);
      m.assignPet('king', kind);
      expect(m.petProgress.assigned).toEqual({ king: kind });
      m.state[q.resource] = q.cost - 1;
      expect(petHouseView(m, kind)).toMatchObject({
        state: 'short',
        canResearch: false,
        canReview: true,
        missing: 1,
      });
      const wallet = m.state.gems;
      expect(m.researchPet(kind)).toBe(false);
      m.state.pets!.levels[kind] = 2;
      expect(m.buyShortfall()).toBe(false);
      expect(m.state.gems).toBe(wallet);
      m.state.pets!.levels[kind] = 1;
      expect(m.researchPet(kind)).toBe(false);
      m.state.pets!.research = { kind: other, start: m.clock, end: m.clock + 60000 };
      expect(m.buyShortfall()).toBe(false);
      expect(m.state.gems).toBe(wallet);
      delete m.state.pets!.research;
      expect(m.researchPet(kind)).toBe(false);
      expect(m.buyShortfall()).toBe(true);
      expect(m.petProgress.research?.kind).toBe(kind);
      expect(petHouseView(m, kind).deployment).toBe('researching');
      expect(petHouseView(m, other)).toMatchObject({
        state: 'busy',
        canResearch: false,
        canHammer: true,
      });
      m.state.gems = 0;
      expect(petHouseView(m, kind).canFinish).toBe(false);
      m.state.gems = 1e6;
      expect(petHouseView(m, kind).canFinish).toBe(true);
      expect(m.finishPetResearch()).toBe(true);
      expect(m.petProgress.levels[kind]).toBe(2);
    });
});

describe('Pet House 19.32', () => {
  it.each([
    ['diggy', 220000, 168, 5750, 175],
    ['jelly', 260000, 180, 2500, 238],
  ] as const)('unlocks %s levels 11–15 at House 12', (kind, cost, hours, hp, damage) => {
    expect(petLevelCap(kind, 11)).toBe(10);
    expect(petLevelCap(kind, 12)).toBe(15);
    expect(petUpgradeQuote(kind, 10)).toMatchObject({ cost, seconds: hours * 3600 });
    expect(petUpgradeQuote(kind, 15)).toBeNull();
    const row = petRow(kind, 15);
    expect(num(row, 'Hitpoints')).toBe(hp);
    expect(num(row, 'DPS')).toBe(damage);
    expect(num(row, 'SpecialAbilitiesLevel')).toBe(4);
  });

  it('charges the updated research time and keeps existing work finishable', () => {
    const m = village(11);
    expect(m.researchPet('sneezy')).toBe(true);
    expect(m.petProgress.research!.end - m.clock).toBe(180 * 3600000);
    m.petHouse!.upgradeEnd = m.clock + 60000;
    expect(m.finishPetResearch()).toBe(true);
    expect(m.petProgress.levels.sneezy).toBe(2);
  });

  it('rechecks the house before spending gems, resources or a hammer', () => {
    const m = village(9);
    m.state.dark = 0;
    const gems = m.state.gems;
    expect(m.researchPet('lassi')).toBe(false);
    m.petHouse!.upgradeEnd = m.clock + 60000;
    expect(m.buyShortfall()).toBe(false);
    expect(m.state.gems).toBe(gems);
    expect(m.state.dark).toBe(0);
    expect(petHouseView(m, 'lassi')).toMatchObject({
      state: 'house-upgrading',
      canResearch: false,
      canReview: false,
      canHammer: false,
    });
    m.state.dark = 200000;
    expect(m.researchPet('lassi')).toBe(false);
    expect(m.state.dark).toBe(200000);
    expect(m.useHammer('hammer-of-heroes', { pet: 'lassi' })).toBe(false);
    expect(m.magicItemCount('hammer-of-heroes')).toBe(1);
    delete m.petHouse!.upgradeEnd;
    expect(m.researchPet('lassi')).toBe(true);
  });
});

it('matches every inherited pet unlock gate and upgrade at every Pet House tier', () => {
  let upgrades = 0;
  for (const kind of PET_KINDS) {
    const gates = Array.from({ length: petMaxLevel(kind) }, (_, i) =>
      num(petRow(kind, i + 1), 'LaboratoryLevel'),
    );
    for (let house = 12; house >= 0; house--)
      expect(petLevelCap(kind, house)).toBe(gates.filter((g) => g <= house).length);
    const m = village(12, 19);
    for (let level = 1; level < gates.length; level++) {
      m.state.pets!.levels[kind] = level;
      const quote = petUpgradeQuote(kind, level)!;
      m.state.dark = quote.cost;
      const busy = m.busy;
      expect(m.researchPet(kind)).toBe(true);
      expect(m.petProgress.research?.end).toBe(m.clock + quote.seconds * 1000);
      expect(m.state.dark).toBe(0);
      expect(m.busy).toBe(busy);
      expect(m.researchPet(kind)).toBe(false);
      delete m.state.pets!.research;
      upgrades++;
    }
  }
  expect(upgrades).toBe(148);
});
