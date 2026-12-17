import { it, expect } from 'vitest';
import { GameModel } from '../src/game/model';
import { REPLAY_LIMIT } from '../src/game/replay';
import { raidLevels } from '../src/game/raid-history';
import { parseSaveFile, saveFileText, validateSave, villageSnapshot } from '../src/game/save';
import { wizardTowerVillage } from './fixtures/wizard-tower-battle';
import { battleLogWindow } from '../src/ui/battle-log-window';

function raid(withRecording = true) {
  const m = new GameModel(wizardTowerVillage());
  m.state.spells.lightning = 1;
  m.startBattle(0, true);
  m.activeTroop = 'giant';
  expect(m.deploy(14, 19.5)).toBe(true);
  m.activeSpell = 'lightning';
  expect(m.castSpell(19, 19)).toBe(true);
  if (!withRecording) m.discardRecording();
  m.finishBattle();
  m.returnHome();
  return m;
}

it.each([true, false])(
  'keeps actual deployment levels through replay pruning and backups (recording %s)',
  (recording) => {
    const m = raid(recording);
    const first = m.state.raidLog![0];
    expect(!!first.replay).toBe(recording);
    expect(first.levels).toEqual({ giant: 5, lightning: 1 });
    expect(validateSave(m.state)).toBe(true);
    if (recording) delete first.levels;
    expect(raidLevels(first)).toEqual({ giant: 5, lightning: 1 });
    const stripped = villageSnapshot(m.state);
    expect(stripped.raidLog![0].levels).toEqual({ giant: 5, lightning: 1 });
    expect(stripped.raidLog![0].replay).toBeUndefined();
    expect(!!first.replay).toBe(recording);
    m.state.troopLevels!.giant = 4;
    for (let i = 0; i < REPLAY_LIMIT; i++) {
      m.startBattle(0, true);
      m.finishBattle();
      m.returnHome();
    }
    const backup = parseSaveFile(saveFileText(m.state, false).text)!;
    const past = backup.raidLog!.at(-1)!;
    expect(past.levels).toEqual({ giant: 5, lightning: 1 });
    expect(past.replay).toBeUndefined();
    expect(battleLogWindow(m, String)).toContain('Giant, level 5');
    delete past.levels;
    expect(raidLevels(past)).toEqual({});
    expect(validateSave(backup)).toBe(true);
  },
);

it('rejects corrupted, undeployed and inconsistent log levels', () => {
  const m = raid();
  const original = m.state.raidLog![0];
  for (const levels of [
    null,
    [],
    { giant: 0 },
    { giant: 1.2 },
    { giant: 4 },
    { lightning: 2 },
    { dragon: 3 },
    { unknown: 1 },
    { giant: 999 },
  ])
    expect(
      validateSave({ ...m.state, raidLog: [{ ...original, levels }] }),
      JSON.stringify(levels),
    ).toBe(false);
});
