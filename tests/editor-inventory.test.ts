import { describe, expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { validateSave, parseSaveFile } from '../src/game/save';
function editor() {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.decorations = [];
  m.beginEdit();
  return m;
}
const coords = (m: GameModel) => m.buildings.map(({ id, x, y }) => [id, x, y]);
describe('Village building inventory', () => {
  it('moves existing buildings onto reused ground without losing ownership or charging', () => {
    const m = editor();
    const hall = m.townhall!,
      mine = m.buildings.find((b) => b.kind === 'goldmine')!;
    const before = coords(m),
      gold = m.state.gold;
    mine.stored = 17;
    expect(m.storeBuildings(hall.id)).toBe(true);
    expect(m.storeBuildings(hall.id)).toBe(false);
    expect(m.townhall).toBe(hall);
    expect(m.buildings).not.toContain(hall);
    expect(m.buildings).toBe(m.buildings);
    expect(m.storeBuildings(mine.id)).toBe(true);
    expect(m.pickStored(mine.id)).toBe(true);
    expect(m.place(0, 0)).toBe(false);
    m.cancel();
    expect(m.editorInventory).toHaveLength(2);
    expect(m.pickStored(mine.id)).toBe(true);
    expect(m.place(hall.x, hall.y)).toBe(true);
    expect(m.buildings).toContain(mine);
    expect(mine.stored).toBe(17);
    expect(m.state.gold).toBe(gold);
    expect(validateSave(m.state)).toBe(true);
    const restored = new GameModel(parseSaveFile(JSON.stringify(m.state))!, m.clock);
    expect(restored.editorInventory.map((b) => b.id)).toEqual([hall.id]);
    expect(restored.pickStored(hall.id)).toBe(true);
    expect(restored.place(hall.x, hall.y)).toBe(false);
    restored.cancel();
    expect(restored.discardEdit()).toBe(true);
    expect(coords(restored)).toEqual(before);
    expect(validateSave(restored.state)).toBe(true);
  });
  it('prevents incomplete layouts leaving the editor, restores all in one step and finishes after placement', () => {
    const m = editor();
    const before = coords(m);
    expect(m.storeBuildings()).toBe(true);
    expect(m.storeBuildings()).toBe(false);
    expect(m.buildings).toHaveLength(0);
    expect(m.editorInventory).toHaveLength(before.length);
    expect(m.beginMoveAll()).toBe(false);
    expect(m.layoutShareCode()).toBeNull();
    m.saveLayout(0);
    expect(m.layouts[0]?.slots.length ?? 0).toBe(0);
    m.endEdit();
    m.startBattle(0, true);
    expect(m.editing).toBe(true);
    expect(m.battle).toBeFalsy();
    m.undo();
    expect(coords(m)).toEqual(before);
    expect(m.editorInventory).toHaveLength(0);
    m.redo();
    expect(m.buildings).toHaveLength(0);
    for (const [id, x, y] of before) {
      expect(m.pickStored(id)).toBe(true);
      expect(m.place(x, y)).toBe(true);
    }
    expect(m.state.editorStored).toBeUndefined();
    m.undo();
    expect(m.editorInventory).toHaveLength(1);
    m.redo();
    m.endEdit();
    expect(m.editing).toBe(false);
    expect(coords(m)).toEqual(before);
    expect(validateSave(m.state)).toBe(true);
  });
  it('excludes held walls from rows and only shifts placed buildings', () => {
    const m = editor();
    const a = makeBuilding(m.state.nextId++, 'wall', 26, 26);
    const b = makeBuilding(m.state.nextId++, 'wall', 27, 26);
    m.state.buildings.push(a, b);
    expect(m.storeBuildings(b.id)).toBe(true);
    m.selected = a.id;
    expect(m.selectedWallRow('x')).toHaveLength(1);
    m.beginMoveAll();
    m.shiftVillage('se');
    m.finishMoveAll(true);
    expect([a.x, b.x]).toEqual([27, 27]);
    expect(validateSave(m.state)).toBe(true);
    m.undo();
    expect(m.editorInventory).toEqual([b]);
    m.undo();
    expect(m.editorInventory).toHaveLength(0);
    m.redo();
    m.redo();
    expect(m.editorInventory).toEqual([b]);
    expect(m.discardEdit()).toBe(true);
    expect([a.x, b.x]).toEqual([26, 27]);
  });
  it('validates held IDs and the original arrangement even when the draft has no buildings placed', () => {
    const m = editor();
    m.storeBuildings();
    expect(validateSave(m.state)).toBe(true);
    for (const bad of [null, [], [1, 1], [-1], [m.state.nextId], ['1']])
      expect(validateSave({ ...m.state, editorStored: bad })).toBe(false);
    expect(validateSave({ ...m.state, editorOrigin: undefined })).toBe(false);
    const origin = m.state.editorOrigin!;
    origin[1].x = origin[0].x;
    origin[1].y = origin[0].y;
    expect(validateSave(m.state)).toBe(false);
  });
});
