import { expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { GUARDIAN_KINDS, guardianLevels } from '../src/game/native-guardians';
import { guardianPreview, guardianScenario } from '../src/game/guardian-preview';
import { TROOP_SOURCE } from '../src/game/native-units';
import { validateReplay } from '../src/game/replay';

it('uses the level-specific scene and refuses out-of-range previews', () => {
  expect(guardianScenario('longshot', 1).entries).toHaveLength(3);
  expect(guardianScenario('longshot', 2).entries).toHaveLength(4);
  expect(guardianScenario('logger', 5).entries).toHaveLength(7);
  expect(guardianPreview('smasher', 11)).toBeNull();
});
for (const kind of GUARDIAN_KINDS)
  it(`plays ${kind} at each supported level with the authored troops, timing and positions`, () => {
    const viewer = new GameModel();
    const before = structuredClone(viewer.state);
    for (let level = 1; level <= guardianLevels(kind); level++) {
      const replay = guardianPreview(kind, level)!;
      expect(replay).toBeTruthy();
      expect(validateReplay(replay)).toBe(true);
      const shrine = level > 5;
      const guard = { guardian: kind, guardianLevel: level };
      expect(replay.initial.buildings).toMatchObject([
        { kind: 'townhall', level: shrine ? 19 : 18, x: 24, y: 24, ...(!shrine && guard) },
        { kind: 'goldstorage', x: 29, y: 25 },
        ...(shrine ? [{ kind: 'guardianshrine', x: 24, y: 29, ...guard }] : []),
      ]);
      const actions = replay.actions.flatMap((a) =>
        a.type === 'troop'
          ? [
              {
                name: TROOP_SOURCE[a.kind],
                x: a.x,
                y: a.y,
                ms: Math.round(replay.steps.slice(0, a.step).reduce((t, dt) => t + dt, 0) * 1000),
              },
            ]
          : [],
      );
      expect(actions).toEqual(guardianScenario(kind, level).entries);
      expect(viewer.openReplay(replay)).toBe(true);
      let engaged = false;
      for (let i = 0; i < 550 && !viewer.replay?.complete; i++) {
        viewer.step(0.1);
        if (
          viewer.battle?.defenders?.some(
            (d) => d.kind === 'guardian' && d.guardian === kind && d.phase === 'fighting',
          )
        )
          engaged = true;
      }
      expect(engaged).toBe(true);
      expect(viewer.replay?.complete).toBe(true);
      viewer.returnHome();
      expect(viewer.state).toEqual(before);
    }
  });
