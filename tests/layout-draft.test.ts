import { expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { validateSave, parseSaveFile } from '../src/game/save';
import { layoutSlotView } from '../src/ui/layout-slot-view';

function setup() {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.decorations = [];
  m.state.buildings.push({
    ...makeBuilding(m.state.nextId++, 'inferno', 31, 32),
    infernoMode: 'single',
  });
  m.saveLayout(0);
  m.copyLayout(0, 1);
  return m;
}
function reload(m: GameModel) {
  const parsed = parseSaveFile(JSON.stringify(m.state));
  expect(parsed).toBeTruthy();
  return new GameModel(parsed!, m.clock);
}
function shift(m: GameModel) {
  expect(m.beginMoveAll()).toBe(true);
  expect(m.shiftVillage('se')).toBe(true);
  expect(m.finishMoveAll(true)).toBe(true);
}
it('saves an inactive slot independently of the home village and can activate it after reload', () => {
  const m = setup();
  const old = structuredClone(m.state.buildings);
  m.beginEdit();
  expect(m.editLayout(1)).toBe(true);
  expect(m.editLayout(0)).toBe(false);
  shift(m);
  m.selected = m.state.buildings.at(-1)!.id;
  m.toggleInfernoMode();
  const moved = structuredClone(m.state.buildings);
  const resumed = reload(m);
  expect(resumed.state.editorSlot).toBe(1);
  expect(resumed.currentLayoutSlot()).toBe(0);
  expect(resumed.endEdit()).toBe(true);
  expect(resumed.state.buildings).toEqual(old);
  expect(resumed.layouts[1].slots.at(-1)?.infernoMode).toBe('multi');
  expect(resumed.layouts[0].slots.at(-1)?.infernoMode).toBe('single');
  const next = reload(resumed);
  next.loadLayout(1);
  expect(next.state.buildings).toEqual(moved);
  expect(next.currentLayoutSlot()).toBe(1);
  expect(next.state.editorSlot).toBeUndefined();
});
it('tracks which duplicate was activated and forbids incomplete active layouts', () => {
  const m = setup();
  m.loadLayout(1);
  const resumed = reload(m);
  expect(resumed.currentLayoutSlot()).toBe(1);
  resumed.editLayout(1);
  const before = structuredClone(resumed.layouts[1]);
  resumed.storeBuildings();
  expect(resumed.canFinishLater).toBe(false);
  expect(resumed.endEdit(true)).toBe(false);
  expect(resumed.editing).toBe(true);
  expect(resumed.layouts[1]).toEqual(before);
  resumed.undo();
  shift(resumed);
  expect(resumed.endEdit()).toBe(true);
  expect(resumed.layouts[1]).not.toEqual(before);
  expect(resumed.currentLayoutSlot()).toBe(1);
  expect(resumed.layouts[1].slots[0].x).toBe(resumed.state.buildings[0].x);
});
it('can save a fully cleared inactive slot, resume its inventory and undo the overwrite', () => {
  const m = setup();
  const old = structuredClone(m.state.buildings);
  const copy = structuredClone(m.layouts[1]);
  expect(m.editLayout(1)).toBe(true);
  expect(m.storeBuildings()).toBe(true);
  expect(m.canFinishLater).toBe(true);
  expect(m.endEdit()).toBe(false);
  expect(m.endEdit(true)).toBe(true);
  expect(m.editing).toBe(false);
  expect(m.state.buildings).toEqual(old);
  expect(m.layouts[1].unplaced).toHaveLength(old.length);
  expect(m.layoutShareCode(1)).toBeNull();
  expect(m.copyLayout(1, 2)).toBe(false);
  expect(m.layoutRestoreIssue(1)).toMatch(/finished first/);
  expect(layoutSlotView(m, 1).status).toBe('Unfinished');
  m.loadLayout(1);
  expect(m.currentLayoutSlot()).toBe(0);
  const resumed = reload(m);
  expect(m.undoSlot('layout', 1)).toBe(true);
  expect(m.layouts[1]).toEqual(copy);
  expect(resumed.editLayout(1)).toBe(true);
  expect(resumed.buildings).toHaveLength(0);
  expect(resumed.editorInventory).toHaveLength(old.length);
  const first = old[0];
  expect(resumed.pickStored(first.id)).toBe(true);
  expect(resumed.place(first.x, first.y)).toBe(true);
  expect(resumed.endEdit(true)).toBe(true);
  expect(resumed.layouts[1].unplaced).toHaveLength(old.length - 1);
  const final = reload(resumed);
  final.editLayout(1);
  expect(final.buildings.map((b) => b.id)).toEqual([first.id]);
  expect(final.discardEdit()).toBe(true);
  expect(final.state.buildings).toEqual(old);
});
it('does not overwrite either layout when returning home is obstructed', () => {
  const m = setup();
  const layouts = structuredClone(m.layouts);
  m.editLayout(1);
  shift(m);
  const draft = structuredClone(m.state.buildings);
  m.state.decorations = [{ id: m.state.nextId++, kind: 'torch', x: 11, y: 10 }];
  expect(m.endEdit()).toBe(false);
  expect(m.editing).toBe(true);
  expect(m.layouts).toEqual(layouts);
  expect(m.state.buildings).toEqual(draft);
  m.state.decorations = [];
  m.discardEdit();
  expect(m.layouts).toEqual(layouts);
});
it('rejects invalid draft and recovery references', () => {
  const m = setup();
  m.editLayout(1);
  const state = m.state;
  expect(validateSave(state)).toBe(true);
  for (const editorSlot of [null, -1, 0.5, 2, 3, '0'])
    expect(validateSave({ ...state, editorSlot })).toBe(false);
  expect(validateSave({ ...state, editorOrigin: undefined })).toBe(false);
  expect(validateSave({ ...state, editorOrigin: state.editorOrigin!.slice(1) })).toBe(false);
  m.storeBuildings();
  m.endEdit(true);
  expect(validateSave({ ...state, activeLayout: 1 })).toBe(false);
  const id = state.buildings[0].id;
  for (const unplaced of [[], [id, id], [987654], null, {}]) {
    expect(
      validateSave({ ...state, layouts: [state.layouts![0], { ...state.layouts![1], unplaced }] }),
    ).toBe(false);
  }
});

it('resumes one held building, keeps its saved mode, and only activates on request', () => {
  const m = setup();
  m.editLayout(1);
  const tower = m.state.buildings.at(-1)!;
  m.selected = tower.id;
  m.toggleInfernoMode();
  m.storeBuildings(tower.id);
  expect(m.endEdit(true)).toBe(true);
  const next = reload(m);
  expect(next.editLayout(1)).toBe(true);
  expect(next.editorInventory[0].infernoMode).toBe('multi');
  expect(next.pickStored(tower.id)).toBe(true);
  expect(next.place(34, 34)).toBe(true);
  expect(next.canFinishLater).toBe(false);
  expect(next.endEdit()).toBe(true);
  expect(next.layouts[1].unplaced).toBeUndefined();
  expect(next.state.buildings.at(-1)).toMatchObject({ x: 31, y: 32, infernoMode: 'single' });
  next.loadLayout(1);
  expect(next.state.buildings.at(-1)).toMatchObject({ x: 34, y: 34, infernoMode: 'multi' });
  expect(validateSave(next.state)).toBe(true);
});
