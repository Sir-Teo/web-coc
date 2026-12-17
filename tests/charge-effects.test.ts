import { expect, it } from 'vitest';
import { availableTargets } from '../src/game/charge-effects';
import { GameModel } from '../src/game/model';
import { parseSaveFile, saveFileText, validateSave } from '../src/game/save';
import { SPARKY } from '../src/game/sparky-stones';

function village() {
  const m = new GameModel();
  m.state.sparkyStones = 200;
  m.state.obstacles = [{ id: 101, kind: 'pine-tree', x: 4, y: 0 }];
  m.state.decorations = [
    { id: 101, kind: 'torch', x: 0, y: 0 },
    { id: 102, kind: 'torch', x: 2, y: 0 },
  ];
  m.state.obstacleGrowth!.nextId = 102;
  m.state.nextId = 103;
  return m;
}

it('does not spend during target selection, cancellation, or a stale confirmation', () => {
  const m = village();
  expect(m.beginChargeEffect()).toBe(true);
  expect(m.reviewChargeEffect(-101)).toBe(false);
  expect(m.reviewChargeEffect(101)).toBe(true);
  m.cancel();
  expect(m.confirmChargeEffect(101)).toBe(false);
  m.selectDecoration(101);
  expect(m.reviewChargeEffect(101)).toBe(true);
  expect(m.confirmChargeEffect(102)).toBe(false);
  m.state.decorations![0] = { ...m.decorations[0] };
  expect(m.confirmChargeEffect(101)).toBe(false);
  expect(m.state.sparkyStones).toBe(200);
  expect(m.reviewChargeEffect(101)).toBe(true);
  m.state.sparkyStones = 99;
  expect(m.confirmChargeEffect(101)).toBe(false);
  expect(m.shortfall).toBeNull();
  expect(m.state.sparkyStones).toBe(99);
  m.state.sparkyStones = 100;
  m.selectDecoration(102);
  expect(m.confirmChargeEffect(101)).toBe(false);
  expect(m.toggleChargeEffect(102)).toBe(false);
});

it('separates shovel targets from decorations with the same id and excludes clearing obstacles', () => {
  const m = village();
  expect(availableTargets(m).map((t) => t.key)).toEqual([101, 102]);
  m.addMagicItem('shovel-of-obstacles');
  expect(m.shovelObstacle(101)).toBe(true);
  expect(m.beginChargeEffect()).toBe(true);
  expect(m.reviewChargeEffect(-101)).toBe(true);
  expect(m.confirmChargeEffect(-101)).toBe(true);
  expect(m.confirmChargeEffect(-101)).toBe(false);
  expect(m.state.sparkyStones).toBe(100);
  expect(m.obstacles[0].chargeEffect).toBe(true);
  expect(m.decorations[0].chargeEffect).toBeUndefined();
  m.moveObstacle(101);
  expect(m.placeObstacle(6, 0)).toBe(true);
  m.selected = -101;
  expect(m.toggleChargeEffect(-101)).toBe(true);
  expect(m.obstacles[0].chargeEffect).toBe(false);
  expect(m.reviewChargeEffect(-101)).toBe(false);
  expect(m.state.sparkyStones).toBe(100);
  const fresh = village();
  const tree = fresh.obstacles[0];
  tree.movable = true;
  fresh.selected = -101;
  expect(fresh.reviewChargeEffect(-101)).toBe(true);
  tree.removeEnd = fresh.clock + 1000;
  expect(fresh.confirmChargeEffect(-101)).toBe(false);
});

it('restores each charged copy once and keeps a hidden effect through a save and free placement', () => {
  const m = village();
  for (const id of [101, 102]) {
    m.selectDecoration(id);
    expect(m.reviewChargeEffect(id)).toBe(true);
    expect(m.confirmChargeEffect(id)).toBe(true);
    if (id === 101) expect(m.toggleChargeEffect(id)).toBe(true);
    expect(m.stashDecoration(id)).toBe(true);
  }
  expect(m.state.stashedEffects).toEqual({ torch: [false, true] });
  const save = parseSaveFile(saveFileText(m.state).text);
  expect(save).toBeTruthy();
  const loaded = new GameModel(save!, m.clock);
  for (const x of [0, 2]) {
    loaded.beginDecoration('torch');
    expect(loaded.placeDecoration(x, 0)).toBe(true);
  }
  expect(loaded.decorations.map((d) => d.chargeEffect)).toEqual([false, true]);
  expect(loaded.state.stashedEffects).toEqual({});
  expect(availableTargets(loaded)).toHaveLength(0);
  expect(loaded.state.sparkyStones).toBe(0);
  expect(validateSave(loaded.state)).toBe(true);
});

it('distinguishes stashed objects, empty villages, and invalid ownership in saves', () => {
  const m = village();
  const messages: string[] = [];
  m.onToast = (msg) => messages.push(msg);
  m.state.decorations = [];
  expect(m.beginChargeEffect()).toBe(false);
  m.state.stashedDecorations = { torch: 1 };
  expect(m.beginChargeEffect()).toBe(false);
  expect(messages).toEqual([SPARKY.texts.empty, SPARKY.texts.stashed]);
  expect(validateSave(m.state)).toBe(true);
  m.state.stashedEffects = { torch: [true, false] };
  expect(validateSave(m.state)).toBe(false);
  m.state.stashedEffects = { torch: [false] };
  expect(m.beginChargeEffect()).toBe(false);
  expect(messages.at(-1)).toBe(SPARKY.texts.empty);
  m.obstacles[0].chargeEffect = true;
  expect(validateSave(m.state)).toBe(false);
});
