import { describe, expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { parseSaveFile, validateSave } from '../src/game/save';

function editor() {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.decorations = [];
  m.state.buildings.push(makeBuilding(m.state.nextId++, 'inferno', 31, 32));
  m.beginEdit();
  return m;
}
function move(m: GameModel) {
  expect(m.beginMoveAll()).toBe(true);
  expect(m.shiftVillage('se')).toBe(true);
  expect(m.finishMoveAll(true)).toBe(true);
}
describe('village editor sessions', () => {
  it('restores positions and modes across reloads without undoing construction or earnings', () => {
    const m = editor();
    const before = m.state.buildings.map(({ id, x, y }) => [id, x, y]);
    const mode = m.state.buildings.at(-1)!;
    m.selected = mode.id;
    m.toggleInfernoMode();
    expect(mode.infernoMode).toBe('multi');
    move(m);
    m.state.gems += 27;
    const gems = m.state.gems;
    const saved = parseSaveFile(JSON.stringify(m.state));
    expect(saved).toBeTruthy();
    const restored = new GameModel(saved!, m.clock);
    expect(restored.editing).toBe(true);
    expect(restored.state.buildings.at(-1)!.infernoMode).toBe('multi');
    expect(restored.canUndo).toBe(false);
    restored.state.buildings[0].level++;
    const level = restored.state.buildings[0].level;
    expect(restored.discardEdit()).toBe(true);
    expect(restored.state.buildings.map(({ id, x, y }) => [id, x, y])).toEqual(before);
    expect(restored.state.buildings.at(-1)!.infernoMode).toBe('single');
    expect(restored.state.buildings[0].level).toBe(level);
    expect(restored.state.gems).toBe(gems);
    expect(restored.editing).toBe(false);
    expect(restored.state.editorOrigin).toBeUndefined();
    expect(restored.discardEdit()).toBe(false);
  });
  it('keeps the first layout when edits exceed the undo limit or Edit is pressed twice', () => {
    const m = editor();
    const start = m.townhall!.x;
    for (let i = 0; i < 61; i++) {
      m.beginMoveAll();
      m.shiftVillage(i % 2 ? 'nw' : 'se');
      m.finishMoveAll(true);
    }
    expect(m.editHistory.undo).toBe(60);
    m.beginEdit();
    expect(m.townhall!.x).toBe(start + 1);
    expect(m.discardEdit()).toBe(true);
    expect(m.townhall!.x).toBe(start);
    expect(m.canUndo).toBe(false);
  });
  it('refuses a blocked rollback atomically and lets the player finish the draft', () => {
    const m = editor();
    move(m);
    const after = structuredClone(m.state.buildings);
    m.state.decorations = [{ id: m.state.nextId++, kind: 'torch', x: 11, y: 10 }];
    expect(m.discardEdit()).toBe(false);
    expect(m.state.buildings).toEqual(after);
    expect(m.editing).toBe(true);
    m.state.decorations = [];
    m.state.obstacles = [{ id: 990, kind: 'rocks', x: 11, y: 10 }];
    expect(m.discardEdit()).toBe(false);
    expect(m.state.buildings).toEqual(after);
    m.endEdit();
    expect(m.state.editorOrigin).toBeUndefined();
    expect(m.state.buildings).toEqual(after);
  });
  it('validates recovery slots and rejects malformed data before recovery', () => {
    const m = editor();
    expect(validateSave(m.state)).toBe(true);
    const slot = m.state.editorOrigin![0];
    for (const invalid of [
      null,
      {},
      [slot, slot],
      [{ ...slot, x: -1 }],
      [{ ...slot, gearMode: 'unknown' }],
    ]) {
      expect(validateSave({ ...m.state, editorOrigin: invalid })).toBe(false);
    }
  });
});
