import { expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { developedSave } from './fixtures/developed-village';

it.each(['troops', 'siege', 'spells', 'all'] as const)(
  'clearing %s respects independent reserves and legacy paid queues',
  (group) => {
    const m = new GameModel();
    m.state = developedSave();
    m.saveArmyPreset(0, 'Keep');
    m.state.army.wallwrecker = 2;
    m.state.queue = [
      { kind: 'archer', end: 1 },
      { kind: 'battleblimp', end: 1 },
    ];
    m.state.spellQueue = [{ kind: 'rage', end: 1 }];
    const before = structuredClone(m.state);
    if (group === 'all') m.clearArmy();
    else m.clearArmy(group);
    const kept = (name: string) => group !== 'all' && group !== name;
    expect(m.armySize).toBe(kept('troops') ? 54 : 0);
    expect(m.siegeCount).toBe(kept('siege') ? 2 : 0);
    expect(m.spellHousing).toBe(kept('spells') ? 4 : 0);
    expect(m.state.queue).toEqual(
      before.queue.filter((q) => kept(q.kind === 'archer' ? 'troops' : 'siege')),
    );
    expect(m.state.spellQueue).toEqual(kept('spells') ? before.spellQueue : []);
    expect(m.state.armyPresets).toEqual(before.armyPresets);
  },
);

it('prevents group changes during a live attack', () => {
  const m = new GameModel();
  m.state = developedSave();
  m.startBattle(0);
  expect(m.battle).toBeTruthy();
  const before = structuredClone(m.state);
  for (const group of ['troops', 'siege', 'spells'] as const) m.clearArmy(group);
  expect(m.state).toEqual(before);
});
