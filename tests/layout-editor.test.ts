import { expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { parseSaveFile, validateSave } from '../src/game/save';

function village() {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.decorations = [];
  m.saveLayout(0);
  return m;
}

it('opens a blocked layout as a recoverable draft without changing the saved slot', () => {
  const m = village();
  const hall = m.townhall!;
  const pos = m.layouts[0].slots.find((s) => s.id === hall.id)!;
  Object.assign(pos, { x: 38, y: 38 });
  m.state.obstacles = [{ id: 1, kind: 'pine-tree', x: 38, y: 38 }];
  const original = structuredClone(m.state);
  m.loadLayout(0);
  expect(m.state).toEqual(original);
  expect(m.layoutEditPlan(0).obstacle).toBe(true);
  expect(m.editLayout(0)).toBe(true);
  expect(m.editing).toBe(true);
  expect(m.editorInventory).toEqual([hall]);
  expect(m.state.layouts).toEqual(original.layouts);
  expect(m.currentLayoutSlot()).toBe(-1);
  expect(validateSave(m.state)).toBe(true);
  m.undo();
  expect(m.state.buildings).toEqual(original.buildings);
  expect(m.editorInventory).toHaveLength(0);
  m.redo();
  expect(m.editorInventory).toEqual([hall]);
  const resumed = new GameModel(parseSaveFile(JSON.stringify(m.state))!, m.clock);
  expect(resumed.editorInventory.map((b) => b.id)).toEqual([hall.id]);
  expect(resumed.discardEdit()).toBe(true);
  expect(resumed.state.buildings).toEqual(original.buildings);
  expect(resumed.obstacles).toEqual(original.obstacles);
});

it('sets aside buildings absent from the slot or colliding with each other and refuses nested drafts', () => {
  const m = village();
  m.saveLayout(1);
  const slots = m.layouts[0].slots;
  const removed = slots.pop()!;
  Object.assign(slots[1], { x: slots[0].x, y: slots[0].y });
  expect(m.editLayout(0)).toBe(true);
  expect(m.state.editorStored).toEqual([slots[1].id, removed.id]);
  expect(m.editLayout(1)).toBe(false);
  expect(validateSave(m.state)).toBe(true);
  expect(m.discardEdit()).toBe(true);
  expect(m.currentLayoutSlot()).toBe(1);
});

it('copies saved positions independently of the live village and can undo replacing a slot', () => {
  const m = village();
  m.saveLayout(1);
  m.layouts[1].name = 'North';
  const old = structuredClone(m.layouts[1]);
  const buildings = structuredClone(m.state.buildings);
  m.layouts[0].slots[0].x = 36;
  expect(m.currentLayoutSlot()).toBe(1);
  expect(m.copyLayout(0, 0)).toBe(false);
  expect(m.copyLayout(2, 0)).toBe(false);
  expect(m.copyLayout(0, 1)).toBe(false);
  expect(m.layouts[1]).toEqual(old);
  m.layouts[1].slots[0].x = 35;
  old.slots[0].x = 35;
  expect(m.copyLayout(0, 1)).toBe(true);
  expect(m.layouts[1].name).toBe('North');
  expect(m.layouts[1].slots).toEqual(m.layouts[0].slots);
  m.layouts[0].slots[0].x = 37;
  expect(m.layouts[1].slots[0].x).toBe(36);
  expect(m.undoSlot('layout', 1)).toBe(true);
  expect(m.layouts[1]).toEqual(old);
  expect(m.state.buildings).toEqual(buildings);
});
