import { describe, expect, it } from 'vitest';
import controls from '../reference/hud/battle-controls-19.json';
import { emptyArmy, emptySpells } from '../src/game/army';
import { battleMapSize, spellTargetInBounds } from '../src/game/grid';
import { GameModel, makeBuilding, SPELL_BOUNDARY_WARNING } from '../src/game/model';
import { PRACTICE_LEVELS } from '../src/game/practice-mode';
import { replayBattle, validateReplay } from '../src/game/replay';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';

function practice() {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.king = undefined;
  m.state.buildings = [makeBuilding(1, 'townhall', 36, 22, 10)];
  m.state.nextId = 1000;
  m.state.army = { ...emptyArmy(), giant: 2 };
  m.state.spells = { ...emptySpells(), rage: 1, skeleton: 1, bat: 1 };
  m.startBattle(0, true);
  m.activeSpell = 'rage';
  return m;
}

describe('APK spell cast margin', () => {
  it('keeps all four limits inclusive and measures from the nearest corner', () => {
    expect(controls.spellCastMargin).toBe(8);
    for (const size of [48, 52]) {
      const inside = (x: number, y: number) =>
        spellTargetInBounds(x, y, size, controls.spellCastMargin);
      for (const [x, y] of [
        [-8, 2],
        [size + 8, 3],
        [4, -8],
        [size, size + 8],
        [-4.8, -6.4],
      ])
        expect(inside(x, y)).toBe(true);
      for (const [x, y] of [
        [-8.001, 0],
        [size + 8.001, 2],
        [4, -8.001],
        [size, size + 8.001],
        [-6, -6],
        [NaN, 1],
        [0, Infinity],
      ])
        expect(inside(x, y)).toBe(false);
    }
  });

  it('rejects an invalid target before recording, starting combat or spending stock', () => {
    const m = practice(),
      b = m.battle!;
    const warnings: string[] = [];
    m.onToast = (t) => warnings.push(t);
    for (const x of [-8.01, 56.01, NaN, -Infinity]) expect(m.castSpell(x, 14)).toBe(false);
    expect(warnings).toEqual(Array(4).fill(SPELL_BOUNDARY_WARNING));
    expect(b.started).toBe(false);
    expect(b.spells.rage).toBe(1);
    expect(m.activeSpell).toBe('rage');
    expect(m.deployBlocked(-1, 14)).toBe(true);
    expect(m.castSpell(-8, 14)).toBe(true);
    expect(b.started).toBe(true);
    expect(b.spells.rage).toBe(0);
    expect(b.nativeSpells?.[0]).toMatchObject({ x: -8, y: 14 });
    m.step(0.05);
    m.finishBattle();
    const replay = m.state.raidLog![0].replay!;
    expect(replay.actions.map((a) => a.type)).toEqual(['spell', 'end']);
    expect(validateReplay(replay)).toBe(true);
    const file = makeReplayFile(replay);
    for (const x of [56.01, '12', null, {}, [1], -9]) {
      const corrupted = structuredClone(file);
      Object.assign(corrupted.replay.actions[0], { x });
      expect(() => parseReplayFile(JSON.stringify(corrupted))).toThrow();
    }
    for (const type of ['troop', 'hero', 'squad', 'recalled-troop']) {
      const action = { ...replay.actions[0], type, kind: 'giant' };
      expect(validateReplay({ ...replay, actions: [action, replay.actions[1]] })).toBe(false);
    }
    expect(validateReplay({ ...replay, version: 330 })).toBe(false);
    const old = replayBattle(replay.initial, 330);
    m.battle = old;
    m.activeSpell = 'rage';
    expect(m.castSpell(-0.001, 14)).toBe(false);
    expect(m.castSpell(0, 14)).toBe(true);
  });

  it('preserves a real off-board Rage center, hit and miss through a portable backward seek', () => {
    const m = practice(),
      b = m.battle!;
    m.activeSpell = null;
    m.activeTroop = 'giant';
    expect(m.deploy(1.25, 24)).toBe(true);
    expect(m.deploy(6, 24)).toBe(true);
    m.step(0.05);
    m.activeSpell = 'rage';
    expect(m.castSpell(-1, 24)).toBe(true);
    const cast = b.nativeSpells!.find((c) => c.name === 'Rage')!;
    while (b.elapsed < cast.firstHit + 0.05 - 1e-9 && !b.finished) m.step(0.05);
    const hit = b.elapsed;
    expect(b.units[0].native?.effects?.boost?.damage).toBeGreaterThan(0);
    expect(b.units[1].native?.effects?.boost).toBeUndefined();
    const hp = b.units.map((u) => u.hp);
    m.step(0.05);
    m.finishBattle();
    const replay = parseReplayFile(JSON.stringify(makeReplayFile(m.state.raidLog![0].replay!)));
    const viewer = new GameModel();
    expect(viewer.openReplay(replay)).toBe(true);
    for (const at of [hit, 0, hit]) {
      viewer.seekReplay(at);
      while (viewer.replay!.seeking) viewer.step(0.05);
      const arena = viewer.battle!;
      if (!at) {
        expect(arena.spells.rage).toBe(1);
        continue;
      }
      expect(arena.nativeSpells!.find((c) => c.name === 'Rage')).toMatchObject({ x: -1, y: 24 });
      expect(arena.units.map((u) => u.hp)).toEqual(hp);
      expect(arena.units[0].native?.effects?.boost?.damage).toBeGreaterThan(0);
      expect(arena.units[1].native?.effects?.boost).toBeUndefined();
    }
  });

  it('keeps ground and flying summons on the playable map', () => {
    for (const spell of ['bat', 'skeleton'] as const) {
      const m = practice(),
        b = m.battle!;
      m.activeSpell = spell;
      expect(m.castSpell(56, 26)).toBe(true);
      for (let i = 0; i < 80 && !b.units.length; i++) m.step(0.05);
      expect(b.units.length).toBeGreaterThan(0);
      for (const u of b.units) expect(spellTargetInBounds(u.x, u.y, battleMapSize(b))).toBe(true);
    }
  });

  it('uses the actual size of the full Practice board for casts and exported actions', () => {
    const m = new GameModel();
    const lesson = PRACTICE_LEVELS.find((level) => level.spells.rage > 0)!;
    m.townhall!.level = lesson.townHall;
    m.startCampaign(lesson.stage - 1, false);
    const b = m.battle!;
    expect(battleMapSize(b)).toBe(52);
    expect(b.spells.rage).toBeGreaterThan(0);
    m.activeSpell = 'rage';
    expect(m.castSpell(60.01, 22)).toBe(false);
    expect(m.castSpell(60, 22)).toBe(true);
    m.step(0.05);
    m.finishBattle();
    const replay = m.state.raidLog![0].replay!;
    expect(validateReplay(replay)).toBe(true);
    expect(validateReplay({ ...replay, version: 330 })).toBe(false);
    expect(
      validateReplay({ ...replay, initial: { ...replay.initial, fixedArmy: undefined } }),
    ).toBe(false);
  });
});
