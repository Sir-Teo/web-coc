import { describe, expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { maxTroopLevel } from '../src/game/data';
import { superOriginal, superLevelOffset } from '../src/game/special-troops';
import { deploymentCard, villageCard, sampleCard } from '../src/ui/deployment-card';

describe('attack roster artwork and state', () => {
  it('keeps the Super Hog Rider visual offset in both rosters and compares max against its own tier', () => {
    const m = new GameModel();
    const kind = 'superhogrider';
    const original = superOriginal(kind)!;
    const offset = superLevelOffset(kind);
    expect(offset).toBe(3);
    m.state.troopLevels = { ...m.state.troopLevels, [original]: offset + 1 };
    expect(villageCard(m, kind, 1, 'test')).toContain('★ 4');
    const live = () => deploymentCard(m, kind, 'test');
    expect(live()).toContain('class="slot-rank">4<');
    expect(live()).not.toContain('troop-level boosted');
    expect(live()).not.toContain('troop-level maxed');
    m.state.troopLevels[original] = offset + maxTroopLevel(kind);
    expect(villageCard(m, kind, 1, 'test')).toContain('troop-level maxed');
    expect(live()).toContain('troop-level maxed');
  });
  it('uses the same slots for sample cards without adding battle actions', () => {
    for (const [kind, slot] of [
      ['giant', 'unit'],
      ['heal', 'spell'],
      ['battleblimp', 'siege'],
    ] as const) {
      const sample = sampleCard(kind);
      expect(sample).toContain(`data-slot="${slot}"`);
      expect(sample).not.toContain('data-action');
      expect(sample).not.toContain('undefined');
    }
  });
  it('distinguishes a boosted army from assigned scenario levels', () => {
    const m = new GameModel();
    m.state.army.swordsman = 2;
    m.startBattle(0, true);
    m.battle!.troopLevels!.swordsman = 3;
    const live = () => deploymentCard(m, 'swordsman', 'test');
    expect(live()).toContain('troop-level boosted');
    m.battle!.fixedArmy = true;
    expect(live()).not.toContain('troop-level boosted');
  });
});
