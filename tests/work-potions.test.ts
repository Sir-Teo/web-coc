import { expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { startHelperJob } from '../src/game/helpers';
import { potionCurrent, potionPreview, reviewPotion } from '../src/ui/work-potions';
import { developedSave } from './fixtures/developed-village';

const HOUR = 3600000;
function lab(hours: number) {
  const m = new GameModel(developedSave());
  m.state.research = { kind: 'archer', end: m.clock + hours * HOUR };
  m.addMagicItem('research-potion', 2);
  return m;
}

it('the projected finish matches a single offline tick, including the Lab Assistant', () => {
  const m = lab(14);
  m.state.helpers = { lab: { level: 4 } };
  startHelperJob('lab', m.state.helpers.lab!, { research: 'archer', level: 1 }, m.clock);
  const old = structuredClone(m.state);
  const [job] = potionPreview(m, 'laboratory');
  expect(m.state).toEqual(old);
  expect(job.before).toBe(m.clock + 10 * HOUR);
  expect(job.after).toBe(m.clock + HOUR / 2);
  expect(m.usePotion('research-potion')).toBe(true);
  m.tick(job.after - 1);
  expect(m.state.research).toBeDefined();
  m.tick(job.after);
  expect(m.researchLevel('archer')).toBe(2);
  expect(m.state.helpers.lab!.saved).toBeCloseTo(7200);
});

it('extending a potion adds an hour without multiplying its speed again', () => {
  const m = lab(50);
  m.usePotion('research-potion');
  const [job] = potionPreview(m, 'laboratory');
  expect(job.before).toBe(m.clock + 27 * HOUR);
  expect(job.after).toBe(m.clock + 4 * HOUR);
  m.usePotion('research-potion');
  const restored = new GameModel(structuredClone(m.state));
  restored.tick(job.after - 1);
  expect(restored.state.research?.end).toBe(job.after);
  restored.tick(job.after);
  expect(restored.researchLevel('archer')).toBe(2);
  expect(restored.magicItemCount('research-potion')).toBe(0);
});

it('a change in inventory, target or level invalidates a pending potion', () => {
  const m = lab(3);
  const review = reviewPotion(m, 'laboratory')!;
  expect(potionCurrent(m, review)).toBe(true);
  m.state.research!.kind = 'swordsman';
  expect(potionCurrent(m, review)).toBe(false);
  m.state.research!.kind = 'archer';
  m.addMagicItem('research-potion');
  expect(potionCurrent(m, review)).toBe(false);
  delete m.state.research;
  expect(reviewPotion(m, 'laboratory')).toBeUndefined();
});

it('builders include active hero upgrades and exclude Pet House and Laboratory jobs', () => {
  const m = lab(2);
  const b = m.state.buildings.find((b) => b.kind === 'goldmine')!;
  b.upgradeStart = m.clock;
  b.upgradeEnd = m.clock + 12 * HOUR;
  m.state.king = { level: 1, upgradeStart: m.clock, upgradeEnd: m.clock + HOUR };
  m.state.pets = {
    levels: { lassi: 1 },
    assigned: {},
    research: { kind: 'lassi', start: m.clock, end: m.clock + HOUR },
  };
  const jobs = potionPreview(m, 'builders');
  expect(jobs.map((j) => j.after - m.clock)).toEqual([HOUR / 10, 3 * HOUR]);
  expect(potionPreview(m, 'pets').map((j) => j.after - m.clock)).toEqual([HOUR / 24]);
  m.addMagicItem('builder-potion');
  const review = reviewPotion(m, 'builders')!;
  m.tick(m.clock + HOUR);
  expect(potionCurrent(m, review)).toBe(false);
});

it('quotes Study Soup alongside the potion and assistant without changing the live timers', () => {
  const m = lab(15.5);
  m.state.helpers = { lab: { level: 4 } };
  startHelperJob('lab', m.state.helpers.lab!, { research: 'archer', level: 1 }, m.clock);
  m.addMagicItem('study-soup');
  expect(m.useSnack('study-soup')).toBe(true);
  const original = structuredClone(m.state);
  const [job] = potionPreview(m, 'laboratory');
  expect(m.state).toEqual(original);
  expect(job.before).toBe(m.clock + 8.5 * HOUR);
  expect(job.after).toBe(m.clock + HOUR / 2);
  expect(m.usePotion('research-potion')).toBe(true);
  const snapshot = structuredClone(m.state);
  expect(new GameModel(structuredClone(snapshot), job.after - 1).state.research).toBeDefined();
  const done = new GameModel(snapshot, job.after);
  expect(done.researchLevel('archer')).toBe(2);
  expect(done.state.helpers!.lab!.saved).toBe(7200);
});

it('shares automatic Study Soup between lab and pets and respects the start and expiry', () => {
  const m = lab(30);
  const start = m.clock;
  m.state.pets = {
    levels: { lassi: 1 },
    assigned: {},
    research: { kind: 'lassi', start, end: start + 30 * HOUR },
  };
  m.addMagicItem('study-soup');
  m.state.snacks!['study-soup']!.autoAt = [start + HOUR / 2];
  for (const kind of ['pets', 'laboratory'] as const) {
    const [job] = potionPreview(m, kind);
    expect(job.before).toBe(start + 27 * HOUR);
    expect(job.after).toBe(start + 4 * HOUR);
  }
  m.state.boosts = {
    laboratory: { start, applied: start, end: start + HOUR },
    pets: { start, applied: start, end: start + HOUR },
  };
  const offline = new GameModel(structuredClone(m.state), start + 2 * HOUR);
  for (let i = 1; i <= 8; i++) m.tick(start + (i * HOUR) / 4);
  for (const village of [offline, m]) {
    expect(village.state.research!.end).toBe(start + 4 * HOUR);
    expect(village.state.pets!.research!.end).toBe(start + 4 * HOUR);
    expect(village.magicItemCount('study-soup')).toBe(0);
    expect(village.state.snacks).toBeUndefined();
  }
});
