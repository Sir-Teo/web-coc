import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import guardians from '../reference/hud/guardian-sources-19.json';
import { GUARDIAN_KINDS, GUARDIAN_NAMES } from '../src/game/native-guardians';
import sources from '../reference/hud/roster-sources-19.json';
import { GameModel, makeBuilding } from '../src/game/model';
import {
  HERO_KINDS,
  HERO_SOURCE,
  PET_KINDS,
  PET_SOURCE,
  validHero,
} from '../src/game/native-hero-data';
import { heroStatsFor } from '../src/game/native-heroes';
import { rosterInfo } from '../src/ui/roster-info';

it('verifies the 18 APK pictures and previews the selected unit before its facility exists', () => {
  const m = new GameModel();
  const before = JSON.stringify(m.state);
  expect(Object.keys(sources.pictures)).toHaveLength(18);
  for (const kind of [...HERO_KINDS, ...PET_KINDS]) {
    const hero = validHero(kind);
    const row = sources.pictures[hero ? HERO_SOURCE[kind] : PET_SOURCE[kind]];
    const image = readFileSync('public/' + row.path);
    expect(createHash('sha256').update(image).digest('hex')).toBe(row.sha256);
    const body = rosterInfo(m, kind);
    expect(body).toContain(`src="/${row.path}"`);
    expect(body).toContain('LOCKED · PREVIEW · LEVEL 1');
    expect(body).toContain(`data-action="${hero ? 'heroes' : 'pets'}:${kind}"`);
    expect(body).not.toMatch(/NaN|undefined|Infinity/);
    expect(body.match(/class="unit-meter"/g), kind).toHaveLength(2);
  }
  expect(JSON.stringify(m.state)).toBe(before);
});

it('uses current gear and hero level and reports the pet assigned to a ready hero', () => {
  const m = new GameModel();
  m.townhall!.level = 18;
  m.state.buildings.push(
    makeBuilding(987, 'herohall', 20, 6, m.maxLevel('herohall')),
    makeBuilding(988, 'pethouse', 24, 6, 4),
  );
  m.state.heroes = { queen: { level: 23 } };
  m.state.heroLineup = ['queen'];
  m.state.pets = { levels: { unicorn: 3 }, assigned: { queen: 'unicorn' } };
  m.state.gear = m.gear;
  m.gear.levels['frozen-arrow'] = 5;
  m.gear.loadouts.queen = ['frozen-arrow'];
  const setup = m.heroSetups().find((h) => h.kind === 'queen')!;
  expect(setup.items).toContainEqual({ slug: 'frozen-arrow', level: 5 });
  const stats = heroStatsFor(setup, 18);
  const queen = rosterInfo(m, 'queen');
  expect(queen).toContain('HERO · LEVEL 23');
  expect(queen).toContain(`<dt>Hitpoints</dt><dd>${stats.hp.toLocaleString('en-US')}<`);
  const pet = rosterInfo(m, 'unicorn');
  expect(pet).toContain('Assigned to Archer Queen');
  expect(pet).toContain('Deploys at level 3');
  expect(pet).toContain('Healing per second');
});

it('previews the three verified Guardian portraits without changing the defense', () => {
  const m = new GameModel();
  const before = JSON.stringify(m.state);
  for (const kind of GUARDIAN_KINDS) {
    const row = guardians.pictures[GUARDIAN_NAMES[kind] as keyof typeof guardians.pictures];
    const image = readFileSync('public/' + row.path);
    expect(createHash('sha256').update(image).digest('hex')).toBe(row.sha256);
    const body = rosterInfo(m, kind);
    expect(body).toContain(`src="/${row.path}"`);
    expect(body).toContain('LOCKED · PREVIEW · LEVEL 1');
    expect(body).toContain(`data-action="guardian-select:${kind}" disabled`);
    expect(body).not.toMatch(/NaN|undefined|Infinity|>1 tiles</);
  }
  expect(JSON.stringify(m.state)).toBe(before);
});

it('keeps the training Guardian unavailable after a switch and uses individual levels', () => {
  const m = new GameModel();
  Object.assign(m.townhall!, {
    level: 18,
    guardian: 'logger',
    guardianLevel: 2,
    guardianRoster: { longshot: 5, logger: 2, smasher: 1 },
    improving: 'guardian',
    guardianTraining: 'logger',
  });
  expect(rosterInfo(m, 'smasher')).toContain('13,000,000 Elixir');
  expect(rosterInfo(m, 'smasher')).toContain('>5d<');
  expect(m.selectGuardian('longshot')).toBe(true);
  const active = rosterInfo(m, 'longshot');
  expect(active).toContain('GUARDIAN · LEVEL 5');
  expect(active).toContain('On Guard!');
  expect(active).not.toContain('Upgrade time');
  const training = rosterInfo(m, 'logger');
  expect(training).toContain('GUARDIAN · LEVEL 2');
  expect(training).toContain('Cannot defend while upgrading.');
  expect(training).toContain('data-action="guardian-select:logger" disabled');
  expect(training).toContain('>1 tile<');
});
