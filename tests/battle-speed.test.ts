import { describe, expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { validateSave } from '../src/game/save';

describe('battle speed', () => {
  it('cycles 1×, 2×, 4× and keeps the choice in a valid save', () => {
    const m = new GameModel();
    expect(m.battleSpeed).toBe(1);
    m.cycleBattleSpeed();
    expect(m.battleSpeed).toBe(2);
    m.cycleBattleSpeed();
    expect(m.battleSpeed).toBe(4);
    expect(validateSave(JSON.parse(JSON.stringify(m.state)))).toBe(true);
    m.cycleBattleSpeed();
    expect(m.battleSpeed).toBe(1);
    const bad = JSON.parse(JSON.stringify(m.state));
    bad.settings.battleSpeed = 3;
    expect(validateSave(bad)).toBe(false);
  });

  it('offers normal and 4× speed only after two minutes of regular combat and resets on the next scout', () => {
    const m = new GameModel();
    m.state.settings.battleSpeed = 2;
    expect(m.findRegularMatch()).toBe(true);
    const b = m.battle!;
    expect(m.canFastForwardRegularBattle).toBe(false);
    m.cycleBattleSpeed();
    expect(m.battleSpeed).toBe(1);
    m.step(30);
    expect(b.started).toBe(true);
    b.elapsed = 119.95;
    m.cycleBattleSpeed();
    expect(m.battleSpeed).toBe(1);
    m.step(.05);
    expect(m.canFastForwardRegularBattle).toBe(true);
    m.cycleBattleSpeed();
    expect(m.battleSpeed).toBe(4);
    m.cycleBattleSpeed();
    expect(m.battleSpeed).toBe(1);
    m.cycleBattleSpeed();
    m.finishBattle();
    expect(m.canFastForwardRegularBattle).toBe(false);
    m.returnHome();
    expect(m.state.settings.battleSpeed).toBe(2);
    expect(m.findRegularMatch()).toBe(true);
    expect(m.battleSpeed).toBe(1);
  });
});
