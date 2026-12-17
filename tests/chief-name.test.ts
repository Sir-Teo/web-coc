import { expect, test } from 'vitest';
import { GameModel } from '../src/game/model';
import {
  changeChiefName,
  nameCooldown,
  nameIssue,
  nameOffer,
  reviewName,
} from '../src/game/chief-name';
import { parseSaveFile, saveFileText, validateSave } from '../src/game/save';

function ready() {
  const m = new GameModel();
  m.townhall!.level = 4;
  m.state.gems = 0;
  return m;
}

test('an older village keeps its default until a confirmed name change at TH4', () => {
  const m = ready();
  expect(m.chiefName).toBe('Oakheart');
  expect(validateSave(m.state)).toBe(true);
  m.townhall!.level = 3;
  expect(reviewName(m)).toBeUndefined();
  m.townhall!.level = 4;
  const review = reviewName(m)!;
  expect(review.price).toBe(0);
  for (const name of ['', '   ', 'Oakheart', '   x', 'x\nz', '\u200b', '\u202ex', 'a'.repeat(33)])
    expect(changeChiefName(m, review, name, 'CONFIRM')).toBe(false);
  expect(changeChiefName(m, review, 'Juniper', '')).toBe(false);
  expect(m.state.chief).toBeUndefined();
  expect(changeChiefName(m, review, 'Juniper', 'CONFIRM')).toBe(true);
  expect(validateSave(m.state)).toBe(true);
  const backup = parseSaveFile(saveFileText(m.state).text);
  expect(backup?.chief).toEqual(m.state.chief);
  expect(parseSaveFile(saveFileText(m.state, false).text)?.chief).toEqual(m.state.chief);
  const copy = new GameModel(backup!, m.clock + nameCooldown - 1);
  expect(copy.chiefName).toBe('Juniper');
  expect(nameOffer(copy).wait).toBe(1);
  copy.state.gems = 500;
  expect(reviewName(copy)).toBeUndefined();
  copy.tick(copy.clock + 1);
  expect(reviewName(copy)?.price).toBe(500);
});

test('all supplied prices charge once and a stale price cannot spend from a replacement village', () => {
  const m = ready();
  for (let i = 0; i <= 20; i++) {
    m.state.gems = i * 500;
    const quote = reviewName(m)!;
    expect(quote.price).toBe(i * 500);
    const name = 'Fern ' + i;
    if (i) {
      m.state.gems--;
      expect(changeChiefName(m, quote, name, 'CONFIRM')).toBe(false);
      expect(m.state.gems).toBe(i * 500 - 1);
      m.state.gems++;
    }
    const replaced = new GameModel(structuredClone(m.state), m.clock);
    expect(changeChiefName(replaced, quote, name, 'CONFIRM')).toBe(false);
    expect(changeChiefName(m, quote, name, 'CONFIRM')).toBe(true);
    expect(m.state.gems).toBe(0);
    expect(m.chiefName).toBe(name);
    expect(validateSave(m.state)).toBe(true);
    m.tick(m.clock + 168 * 3600000);
    expect(changeChiefName(m, quote, 'Stale', 'CONFIRM')).toBe(false);
  }
  m.state.gems = 1e6;
  expect(reviewName(m)).toBeUndefined();
});

test('invalid names, cooldown timestamps and price indices cannot enter a backup', () => {
  const m = ready();
  expect(nameIssue('Étoile 星')).toBeUndefined();
  expect(nameIssue('👩‍🚀')).toBeUndefined();
  const chief = { name: 'Player', changes: 1, changedAt: m.clock };
  for (const patch of [
    { name: 3 },
    { name: '' },
    { changes: 0 },
    { changes: 1.5 },
    { changes: 22 },
    { changedAt: m.clock + 1 },
    { changedAt: -1 },
  ])
    expect(validateSave({ ...m.state, chief: { ...chief, ...patch } })).toBe(false);
});
