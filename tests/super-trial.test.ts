import { expect, it } from 'vitest';
import { GameModel, timedBattle } from '../src/game/model';
import { TROOP_KEYS, maxTroopLevel } from '../src/game/data';
import { superOriginal } from '../src/game/special-troops';
import { TROOP_SOURCE } from '../src/game/native-units';
import { SPELL_NAMES } from '../src/game/troop-progression';
import { superTrial } from '../src/game/practice-mode';
import { battleScoutView } from '../src/ui/battle-scout-view';
import { battleLiveView } from '../src/ui/battle-live-view';
import { battleResultView } from '../src/ui/battle-result-view';
import { surrenderView } from '../src/ui/surrender-view';
import source from '../reference/hud/super-trials-19.json';

const kinds = TROOP_KEYS.filter((k) => superOriginal(k));
it('loads every Playground army in NPC order with its displayed levels', () => {
  expect(kinds).toHaveLength(17);
  const m = new GameModel();
  expect(m.startSuperTrial('swordsman')).toBe(false);
  for (const kind of kinds) {
    const name = TROOP_SOURCE[kind];
    const rows = source.trials[name as keyof typeof source.trials].army;
    const trial = superTrial(kind)!;
    expect(m.startSuperTrial(kind), kind).toBe(true);
    const b = m.battle!;
    expect(m.activeTroop).toBe(kind);
    expect(b.trial?.kind).toBe(kind);
    expect(b.boardSize).toBeGreaterThan(44);
    expect(m.canPlayPracticeGuide).toBe(false);
    expect(m.restartPractice(b, true)).toBe(false);
    expect(timedBattle(b)).toBe(false);
    expect(battleScoutView(m)).toMatchObject({
      mode: 'trial',
      modeLabel: source.title.toUpperCase(),
      loot: [],
    });
    expect(
      trial.lineup.map((card) => {
        if ('troop' in card) {
          const k = card.troop;
          expect(m.troopLevel(k), k).toBeGreaterThan(0);
          expect(m.troopLevel(k), k).toBeLessThanOrEqual(maxTroopLevel(k));
          return { unit: TROOP_SOURCE[k], count: b.remaining[k], level: m.troopDisplayLevel(k) };
        }
        if ('spell' in card)
          return {
            unit: SPELL_NAMES[card.spell],
            count: b.spells[card.spell],
            level: m.spellLevel(card.spell),
          };
      }),
      name,
    ).toEqual(rows);
    m.returnHome();
  }
});

it('supports deployment, spells and settlement for all trials without changing the village', () => {
  const m = new GameModel();
  m.state.army.swordsman = 3;
  m.state.spells.lightning = 1;
  m.state.superBoosts = { superbarbarian: m.clock + 3600000 };
  const before = structuredClone(m.state);
  for (const kind of kinds) {
    expect(m.startSuperTrial(kind)).toBe(true);
    const b = m.battle!;
    expect(m.startSuperTrial('superbarbarian')).toBe(false);
    const hall = b.buildings.find((v) => v.kind === 'townhall')!;
    expect(m.deploy(hall.x + 1, hall.y + 1)).toBe(false);
    for (const card of b.trial!.lineup) {
      if ('troop' in card) {
        m.activeTroop = card.troop;
        expect(m.deploy(2, 2), kind).toBe(true);
      }
      if ('spell' in card) {
        m.activeSpell = card.spell;
        expect(m.castSpell(3, 3), kind).toBe(true);
      }
    }
    for (let i = 0; i < 25; i++) m.step(0.05);
    expect(battleLiveView(m)?.loot).toEqual([]);
    expect(surrenderView(m)).toMatchObject({ best: null, homeUnchanged: true });
    for (const building of b.buildings) building.hp = 0;
    m.finishBattle();
    expect(battleResultView(m)).toMatchObject({
      mode: 'trial',
      loot: [],
      replay: { id: null },
      result: { stars: 3, gold: 0, elixir: 0, trophies: 0 },
    });
    expect(m.battleReceipt).toBeUndefined();
    m.returnHome();
    expect(m.state, kind).toEqual(before);
  }
});
