import { expect, it } from 'vitest';
import { GameModel, initialSave } from '../src/game/model';
import { openingHome } from '../src/game/opening-home';
import { parseSaveFile, saveFileText, validateSave } from '../src/game/save';
import { MAGIC_SHIELD, SHIELD_HOUR as HOUR, shieldTime } from '../src/game/magic-shield';

const now = 1_800_000_000_000;

it('grants 72 hours on a fresh installation and keeps returning villages at their saved state', () => {
  const fresh = openingHome(now);
  expect(fresh.magicShield?.until).toBe(now + 72 * HOUR);
  expect(new GameModel(initialSave(now), now).state.magicShield).toBeUndefined();
});

it('spends gems once, stacks three offers and saves all three independent cooldowns', () => {
  const m = new GameModel(initialSave(now), now);
  m.state.gems = 500;
  for (const offer of MAGIC_SHIELD.offers) {
    expect(m.buyMagicShield(offer.hours)).toBe(true);
    expect(m.buyMagicShield(offer.hours)).toBe(false);
  }
  expect(m.state.gems).toBe(0);
  const state = m.state.magicShield!;
  expect(state.until).toBe(now + 240 * HOUR);
  expect(state.cooldowns).toEqual({ 24: now + 96 * HOUR, 48: now + 168 * HOUR, 168: now + 840 * HOUR });
  expect(parseSaveFile(saveFileText(m.state).text)?.magicShield).toEqual(state);
});

it('keeps cooldowns after removing a shield and allows purchase at the exact expiry', () => {
  const m = new GameModel(initialSave(now), now);
  m.state.gems = 200;
  expect(m.buyMagicShield(24)).toBe(true);
  expect(m.removeMagicShield()).toBe(true);
  expect(m.removeMagicShield()).toBe(false);
  m.tick(now + 96 * HOUR - 1);
  expect(m.buyMagicShield(24)).toBe(false);
  m.tick(now + 96 * HOUR);
  expect(m.buyMagicShield(24)).toBe(true);
  expect(m.state.magicShield?.until).toBe(now + 120 * HOUR);
});

it('leaves the save alone when an offer is unaffordable or unknown', () => {
  const m = new GameModel(initialSave(now), now);
  m.state.gems = 99;
  expect(m.buyMagicShield(24)).toBe(false);
  expect(m.buyMagicShield(12)).toBe(false);
  expect(m.state.magicShield).toBeUndefined();
  expect(m.state.gems).toBe(99);
});

it('writes integer timestamps after a sub-millisecond simulation tick', () => {
  const m = new GameModel(initialSave(now), now);
  m.state.gems = 100;
  m.tick(now + 0.5);
  expect(m.buyMagicShield(24)).toBe(true);
  expect(m.state.magicShield).toEqual({until: now + 1 + 24 * HOUR, cooldowns: {24: now + 1 + 96 * HOUR}});
});

it('rejects corrupt shield timers on import', () => {
  for (const magicShield of [null, [], {until: -1}, {until: Infinity}, {until: 0, cooldowns: []},
    {until: now, cooldowns: {24: 3.5}}, {until: 0, cooldowns: {2: now}}])
    expect(validateSave({...initialSave(now), magicShield})).toBe(false);
});

it('keeps the final second visible until expiry', () => {
  expect([24 * HOUR, 25 * HOUR, HOUR + 60000, 61000, 1, 0].map(shieldTime)).toEqual(['1d','1d 1h','1h 1m','1m 1s','1s','0s']);
});
