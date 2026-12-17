import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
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
