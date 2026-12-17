import { describe, expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { maxTroopLevel } from '../src/game/data';
import { superOriginal, superLevelOffset } from '../src/game/special-troops';
import { recallDeployment } from '../src/ui/battle-live-view';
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
  it('routes spent Recall only to unambiguous spell stock at the head of its queue', () => {
    const model = new GameModel();
    model.state.spells!.recall = 2;
    model.startBattle(0, true);
    const b = model.battle!;
    b.remaining.giant = 5;
    const portal = { hp: 57, portalTier: 1 };
    const queue = [12, 18, portal, 22];
    b.recalledHp = { giant: queue };
    b.spells.recall = 1;
    expect(recallDeployment(model)).toBeUndefined();
    b.spells.recall = 0;
    expect(recallDeployment(model)).toMatchObject({ kind: 'giant', count: 2 });
    expect(deploymentCard(model, 'recall', 'test')).toContain('data-return-kind="giant"');
    b.recalledSplits = { superhog: [{ hp: 40, level: 5 }] };
    expect(recallDeployment(model)).toBeUndefined();
    queue.splice(0, 2);
    expect(recallDeployment(model)).toMatchObject({ kind: 'superhog', count: 1 });
    b.recalledSplits.superhog![0].portalTier = 2;
    expect(recallDeployment(model)).toBeUndefined();
    queue.shift();
    expect(recallDeployment(model)).toMatchObject({ kind: 'giant', count: 1 });
    b.finished = true;
    expect(recallDeployment(model)).toBeUndefined();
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
