import { describe, expect, it } from 'vitest';
import { GameModel, makeBuilding, type Building } from '../src/game/model';
import { tacticalOverview } from '../src/game/tactical-overview';

function scout() {
  const model = new GameModel();
  model.skipTutorial();
  model.townhall!.level = 10;
  model.state.gold = 4000;
  model.state.regularMatchSeed = 1;
  expect(model.findRegularMatch()).toBe(true);
  return model;
}

function inspect(model: GameModel, b: Building) {
  return model.inspectTacticalTile(b, b.x + .5, b.y + .5);
}

describe('regular attack Tactical Overview', () => {
  it('inspects only the living visible peers of the tapped type without spending army, gold or preparation time', () => {
    const m = scout(), battle = m.battle!;
    const [first, other, ruined] = battle.buildings.filter(b => b.kind === 'archertower');
    ruined.hp = 0;
    expect(inspect(m, first)).toBe(true);
    expect(m.tacticalTargets.map(t => t.building.id)).toContain(other.id);
    expect(m.tacticalTargets.map(t => t.building.id)).not.toContain(ruined.id);
    expect(m.tacticalTargets.every(t => t.building.kind === 'archertower')).toBe(true);
    expect(inspect(m, battle.buildings.find(b => b.kind === 'tesla')!)).toBe(false);
    expect(battle.prep).toBe(30);
    expect(battle.started).toBe(false);
    expect(battle.remaining).toEqual(battle.carriedArmy);
    expect(m.state.gold).toBe(3100);
    expect(inspect(m, first)).toBe(true);
    expect(m.findRegularMatch(true)).toBe(true);
    expect(m.selected).toBeNull();
    expect(m.tacticalTargets).toHaveLength(0);
    expect(inspect(m, first)).toBe(false);
  });

  it('reports exactly the loot that destroying the selected storage pays and falls back to level on empty collectors', () => {
    const m = scout(), battle = m.battle!;
    const storage = battle.buildings.find(b => b.kind === 'goldstorage')!;
    const collector = battle.buildings.find(b => b.kind === 'goldmine')!;
    inspect(m, storage);
    expect(m.tacticalTargets).toHaveLength(4);
    expect(m.tacticalTargets[0].detail).toBe('60,000 Gold');
    inspect(m, collector);
    expect(m.tacticalTargets[0].detail).toBe('Level ' + collector.level);
    storage.hp = 0;
    m.refreshBattleScore();
    expect(battle.lootTaken!.gold).toBe(60000);
  });

  it('preserves inspection through countdown expiry and closes it on the first accepted deployment', () => {
    const m = scout(), battle = m.battle!, target = battle.buildings.find(b => b.kind === 'airdefense')!;
    inspect(m, target);
    m.step(30);
    expect(battle.started).toBe(true);
    expect(m.tacticalScouting).toBe(true);
    expect(m.tacticalTargets).toHaveLength(4);
    expect(m.deploy(target.x + 1, target.y + 1)).toBe(false);
    expect(m.tacticalTargets).toHaveLength(4);
    expect(m.deploy(1, 1)).toBe(true);
    expect(m.selected).toBeNull();
    expect(m.tacticalTargets).toHaveLength(0);
    expect(m.tacticalScouting).toBe(false);
    expect(inspect(m, target)).toBe(false);
  });

  it('gives an armed spell the target tile and clears the field on cast, surrender and return', () => {
    const m = scout(), b = m.battle!, target = b.buildings.find(v => v.kind === 'cannon')!;
    inspect(m, target);
    b.spells.lightning = 1;
    m.activeSpell = 'lightning';
    expect(inspect(m, target)).toBe(false);
    expect(m.castSpell(target.x, target.y)).toBe(true);
    expect(m.tacticalTargets).toHaveLength(0);
    m.finishBattle();
    m.returnHome();
    expect(m.tacticalScouting).toBe(false);
    expect(m.findRegularMatch()).toBe(true);
    inspect(m, m.buildings[0]);
    m.finishBattle();
    expect(m.tacticalTargets).toHaveLength(0);
  });

  it('dismisses inspection on a first hero deployment and keeps it out of the recording', () => {
    const m = scout();
    m.returnHome();
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'herohall', 4, 30, 2));
    m.state.king = {level: 5};
    expect(m.findRegularMatch()).toBe(true);
    const target = m.buildings.find(b => b.kind === 'cannon')!;
    expect(inspect(m, target)).toBe(true);
    m.activeHeroKind = 'king';
    expect(m.deploy(1, 1)).toBe(true);
    expect(m.tacticalTargets).toHaveLength(0);
    expect(m.tacticalScouting).toBe(false);
    m.finishBattle();
    const actions = m.state.raidLog!.at(-1)!.replay!.actions;
    expect(actions.map(action => action.type)).toEqual(['hero', 'end']);
  });

  it('resolves each tower configuration, healing radius, blind spot, Town Hall weapon and defending reserve separately', () => {
    const m = scout(), battle = m.battle!, original = battle.buildings[0];
    const make = (kind: Building['kind'], id: number, values: Partial<Building> = {}): Building =>
      ({ ...original, kind, id, npc: undefined, level: 3, ...values });
    const single = make('inferno', 1), multi = make('inferno', 2, {infernoMode:'multi'});
    const mortar = make('mortar', 3), builder = make('builder', 4, {level:2});
    const castle = make('clancastle', 5), hall = make('townhall', 6, {level:17, weaponLevel:3});
    const poison = make('spelltower', 7, {spellMode:'poison'}), invis = make('spelltower', 8, {spellMode:'invisibility'});
    battle.buildings = [single, multi, mortar, builder, castle, hall, poison, invis];
    battle.garrisons = [{castleId:5, mode:'guard', troops:[{kind:'archer',level:9,count:4}], released:0, nextSearch:0}];
    const group = (b: Building) => tacticalOverview(battle, b, () => true);
    expect(group(single)).toMatchObject([{range:9, configuration:'Single Target'}, {range:10, configuration:'Multi Target'}]);
    expect(group(mortar)[0]).toMatchObject({minRange:4,range:11});
    expect(group(builder)[0].range).toBe(4);
    expect(group(castle)[0].configuration).toBe('4 housing space');
    expect(group(hall)[0].configuration).toBe('Weapon Level 3');
    expect(group(invis)).toMatchObject([{range:9,configuration:'Poison'}, {range:4.5,configuration:'Invisibility'}]);
  });
});
