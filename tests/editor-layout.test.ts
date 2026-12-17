import { describe, it, expect } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { DECORATION_KINDS } from '../src/game/decorations';
import { BUILD_MIN } from '../src/game/grid';

function village() {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.decorations = [];
  m.state.buildings = [
    makeBuilding(1, 'townhall', 22, 22, 3),
    makeBuilding(2, 'wall', 20, 20),
    makeBuilding(3, 'tesla', 19, 24),
  ];
  m.beginEdit();
  return m;
}
const positions = (m: GameModel) => m.buildings.map((b) => [b.x, b.y]);
describe('Move All', () => {
  it('follows the four screen arrows and leaves saves untouched until confirmed', () => {
    const m = village();
    const before = structuredClone(m.state.buildings);
    expect(m.beginMoveAll()).toBe(true);
    expect(m.finishMoveAll(true)).toBe(false);
    for (const [arrow, h, v] of [
      ['nw', -1, -1],
      ['ne', 1, -1],
      ['sw', -1, 1],
      ['se', 1, 1],
    ] as const) {
      const old = positions(m);
      expect(m.shiftVillage(arrow)).toBe(true);
      positions(m).forEach(([x, y], i) => {
        const [a, b] = old[i];
        expect([x - y - (a - b), x + y - (a + b)]).toEqual([h, v]);
      });
      expect(m.state.buildings).toEqual(before);
    }
    expect(m.finishMoveAll(true)).toBe(false);
    m.shiftVillage('nw');
    m.finishMoveAll(false);
    expect(m.buildings).toEqual(before);
    expect(m.canUndo).toBe(false);
  });
  it('moves all buildings in one reversible step, including walls and hidden defenses', () => {
    const m = village(),
      before = positions(m);
    m.beginMoveAll();
    m.shiftVillage('se');
    m.shiftVillage('ne');
    m.undo();
    const after = positions(m);
    expect(after).toEqual(before.map(([x, y]) => [x + 1, y - 1]));
    expect(m.finishMoveAll(true)).toBe(true);
    expect(positions(m)).toEqual(after);
    m.undo();
    expect(positions(m)).toEqual(before);
    expect(m.canUndo).toBe(false);
    m.redo();
    expect(positions(m)).toEqual(after);
    m.beginMoveAll();
    m.shiftVillage('sw');
    m.endEdit();
    expect(m.moveAll).toBeNull();
    expect(positions(m)).toEqual(after);
  });
  it('rejects the edge and rechecks newly occupied cells on confirmation', () => {
    const m = village();
    m.state.buildings[1].x = BUILD_MIN;
    m.beginMoveAll();
    expect(m.shiftVillage('nw')).toBe(false);
    m.shiftVillage('se');
    m.state.obstacles = [{ id: 4, kind: 'trees', x: 26, y: 22 }];
    expect(m.finishMoveAll(true)).toBe(false);
    expect(m.moveAll?.issue).toMatch(/obstacle/);
    m.state.obstacles = [];
    m.state.decorations = [{ id: 5, kind: DECORATION_KINDS[0], x: 26, y: 22 }];
    m.shiftVillage('se');
    expect(m.moveAll?.issue).toMatch(/decoration/);
    expect(m.finishMoveAll(true)).toBe(false);
    expect(m.state.buildings[0].x).toBe(22);
    expect(m.canUndo).toBe(false);
    m.finishMoveAll(false);
    expect(m.decorations).toHaveLength(1);
  });
});

function ring() {
  const m = village();
  const buildings = [
    makeBuilding(1, 'townhall', 7, 7),
    makeBuilding(2, 'wall', 21, 21),
    makeBuilding(3, 'tesla', 22, 22),
  ];
  for (const x of [16, 21, 26])
    for (const y of [16, 21, 26])
      if (x !== 21 || y !== 21) buildings.push(makeBuilding(buildings.length + 1, 'cannon', x, y));
  m.state.buildings = buildings;
  return m;
}

describe('village views', () => {
  it('keeps pending placements intact when a view shortcut is triggered', () => {
    const m = village();
    m.beginDrag();
    expect(m.beginMoveAll()).toBe(false);
    m.toggleEditorView('gaps');
    m.toggleEditPhotoMode();
    expect(m.editCheckGaps).toBe(false);
    expect(m.editPhotoMode).toBe(false);
    expect(m.holdingBuildingForEdit).toBe(true);
    m.endDrag(true);
    expect(m.beginMoveAll()).toBe(true);
  });
  it('switches between visible walls, scout, gap highlights and normal editing', () => {
    const m = village();
    const shown = () => m.buildings.filter((b) => m.visibleBuilding(b)).map((b) => b.kind);
    m.toggleEditorView('walls');
    expect(shown()).toEqual(['wall']);
    m.toggleEditScoutView();
    expect(shown()).toEqual(['townhall', 'wall']);
    m.toggleEditorView('gaps');
    expect(m.editCheckGaps).toBe(true);
    m.toggleEditorView('gaps');
    expect(shown()).toEqual(['townhall', 'wall', 'tesla']);
  });
  it('recomputes cached gaps when a single building moves and opens a path to the edge', () => {
    const m = ring();
    const b = m.buildings.find((b) => b.x === 21 && b.y === 16)!;
    b.hp = 0;
    const boundary = m.scoutBoundary;
    expect(boundary.gaps).toHaveLength(1);
    expect(boundary.gaps[0]).toHaveLength(64);
    expect(m.scoutBoundary).toBe(boundary);
    // At six tiles the two exclusion zones still meet.
    b.y = 10;
    expect(m.scoutBoundary.gaps[0]).toHaveLength(160);
    b.y = 9;
    expect(m.scoutBoundary.gaps).toEqual([]);
    b.y = 16;
    expect(m.scoutBoundary.gaps).toEqual(boundary.gaps);
  });
  it('allows a real first deployment inside a highlighted pocket in Practice', () => {
    const m = ring();
    m.state.army.swordsman = 10;
    m.toggleEditorView('gaps');
    const [gap] = m.scoutBoundary.gaps;
    m.startBattle(0, true);
    expect(m.editCheckGaps).toBe(false);
    expect(m.deployBlocked(17, 17)).toBe(true);
    for (const cell of gap) expect(m.deployBlocked(cell.x + 0.25, cell.y + 0.25)).toBe(false);
    m.activeTroop = 'swordsman';
    m.deploy(22, 22);
    expect(m.battle!.units.some((u) => u.kind === 'swordsman')).toBe(true);
  });
});
