import { laboratoryReview } from '../src/ui/laboratory';
import { squadInfo } from '../src/ui/squad-cards';
import { expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { decodeArmy, encodeArmy } from '../src/game/army-share';
import { RecipeEditor } from '../src/ui/recipe-editor';
import { quickArmySlot } from '../src/ui/quick-armies';
import { battleResultView } from '../src/ui/battle-result-view';
import { battleLogRow } from '../src/ui/battle-log-view';
import { emptyArmy } from '../src/game/army';
import { stepMortarShells } from '../src/game/mortar-attack';
import { hurtUnit, unitHidden } from '../src/game/native-status';
import { researchQuote } from '../src/ui/research-queue';
import { researchBenefits } from '../src/ui/research-benefits';
import { type SquadKind, SQUAD_KEYS, SQUADS, squadGroups, formationAt } from '../src/game/squads';
import { validateSave } from '../src/game/save';
import { validateReplay } from '../src/game/replay';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';

function village(level = 12) {
  const m = new GameModel();
  m.state.army = emptyArmy();
  m.state.obstacles = [];
  m.state.buildings = [
    makeBuilding(1, 'townhall', 20, 20, 19),
    makeBuilding(2, 'squadbarracks', 26, 20, level),
    makeBuilding(3, 'camp', 20, 26, 12),
    makeBuilding(4, 'camp', 26, 26, 12),
    makeBuilding(5, 'builder', 32, 30),
  ];
  m.state.nextId = 6;
  return m;
}

it.each(SQUAD_KEYS)('shows earned and upcoming ability ranks separately for %s', kind => {
  const m = village();
  m.state.buildings.push(makeBuilding(6, 'laboratory', 14, 20, 17));
  const { abilities, housing } = SQUADS[kind];
  for (const level of [1, 2, 3]) {
    m.state.squadLevels = { [kind]: level };
    const details = squadInfo(m, kind);
    expect(details.includes('class="unit-ability"')).toBe(level > 1);
    const target = abilities[Math.min(level, 2) - 1];
    const review = laboratoryReview(m, kind, () => '');
    expect(review).toContain(target.name + ' · Lv ' + target.rank);
    expect(review.includes('lab-squad-space')).toBe(housing[level - 1] > housing[level]);
    expect(review).not.toMatch(/undefined|NaN|&lt;num&gt;/);
  }
});

it('recalculates space freed when the army changes between identical reviews', () => {
  const m = village();
  m.state.squadLevels = { babydragonsquad: 2 };
  const review = () => laboratoryReview(m, 'babydragonsquad', () => '');
  expect(review()).toContain('Frees 2 spaces per squad</strong>');
  m.state.army.babydragonsquad = 3;
  expect(review()).toContain('6 in your army');
  expect(review()).toContain('+50% attack speed');
});

it.each(SQUAD_KEYS)('gates and deploys the complete %s group', kind => {
  const level = SQUADS[kind].unlock;
  const m = village(level);
  const facility = m.state.buildings[1];
  facility.constructing = true;
  expect(m.trainSquad(kind)).toBe(false);
  delete facility.constructing;
  if (level > 1) {
    facility.level--;
    expect(m.trainSquad(kind)).toBe(false);
    facility.level++;
  }
  expect(m.trainSquad(kind)).toBe(true);
  expect(m.armySize).toBe(SQUADS[kind].housing[0]);
  expect(m.trainSquad(kind, 100)).toBe(false);
  expect(validateSave(m.state)).toBe(true);
  m.startBattle(0, true);
  expect(m.activeSquad).toBe(kind);
  expect(m.deploy(21, 21)).toBe(false);
  expect(m.battle!.remaining[kind]).toBe(1);
  expect(m.deploy(1, 1)).toBe(true);
  expect(m.deploy(1, 1)).toBe(false);
  const b = m.battle!;
  const arrivals = [...b.units, ...(b.squadArrivals ?? [])];
  for (const g of squadGroups(kind)) {
    const group = arrivals.filter(u => u.kind === g.troop);
    expect(group).toHaveLength(g.count);
    expect(group.every(u => !m.deployBlocked(u.x, u.y))).toBe(true);
  }
  for (let i = 0; i < 56; i++) m.step(0.05);
  expect(b.squadArrivals).toBeUndefined();
  const members = squadGroups(kind).map(g => g.troop);
  expect(b.units.filter(u => members.some(k => k === u.kind))).toHaveLength(arrivals.length);
  if (kind === 'golemwitchsquad') expect(b.units.filter(u => u.kind === 'skeleton')).toHaveLength(16);
  expect(m.state.army[kind]).toBe(1);
});

it('keeps a delayed wave alive after losing the first Wall Breaker', () => {
  const m = village();
  m.trainSquad('wallbreakersquad');
  m.startBattle(0, true);
  m.deploy(3, 3);
  const b = m.battle!;
  expect(b.units).toHaveLength(1);
  b.units[0].hp = 0;
  for (let i = 0; i < 47; i++) m.step(0.05);
  expect(b.finished).toBe(false);
  expect(b.units.filter(u => u.hp > 0)).toHaveLength(0);
  for (let i = 0; i < 6; i++) m.step(0.05);
  expect(b.units.filter(u => u.hp > 0).map(u => u.spawnedAt)).toEqual([2.4, 2.464, 2.528, 2.592]);
});

it('uses the center-facing line and preserves the supplied offsets', () => {
  const line = formationAt('barchersquad', 12, 24, 24, 0, () => false);
  expect(line[0]).toMatchObject({ kind: 'swordsman', x: 12, y: 23, at: 0 });
  expect(line[14]).toMatchObject({ kind: 'swordsman', x: 12, y: 25, at: 0 });
  expect(line[15]).toMatchObject({ kind: 'archer', x: 12, y: 23, at: 0.4 });
});

it('replays overlapping waves from exported commands without inflating regular stock', () => {
  const m = village();
  m.trainSquad('healersquad');
  m.trainSquad('barchersquad');
  const restored = new GameModel(structuredClone(m.state));
  restored.startBattle(0, true);
  const b = restored.battle!;
  expect(b.carriedArmy.archer).toBe(0);
  expect(restored.selectSquad('healersquad')).toBe(true);
  expect(restored.deploy(2, 2)).toBe(true);
  expect(b.units.map(u => u.kind)).toEqual(['balloon']);
  restored.step(0.05);
  restored.selectSquad('barchersquad');
  restored.deploy(4, 4);
  for (let i = 0; i < 29; i++) restored.step(0.05);
  expect(b.units.filter(u => u.kind === 'healer').map(u => u.spawnedAt))
    .toEqual([1, 1.064, 1.128, 1.192, 1.256]);
  restored.finishBattle();
  const replay = restored.state.raidLog![0].replay!;
  expect(validateReplay(replay)).toBe(true);
  expect(validateReplay({ ...replay, version: 316 })).toBe(false);
  expect(validateReplay({ ...replay, actions: [replay.actions[0], ...replay.actions] })).toBe(false);
  const copy = parseReplayFile(JSON.stringify(makeReplayFile(replay)));
  const viewer = new GameModel();
  expect(viewer.openReplay(copy)).toBe(true);
  for (let i = 0; i < 35; i++) viewer.step(0.05);
  expect(viewer.battle!.units).toEqual(b.units);
});

it('spends one command in a raid and refills the same squads', () => {
  const m = village();
  m.trainSquad('barchersquad', 2);
  m.startBattle(0, false);
  m.selectSquad('barchersquad');
  expect(m.deploy(1, 1)).toBe(true);
  m.step(0.05);
  m.finishBattle();
  expect(m.state.army.barchersquad).toBe(1);
  expect(m.state.raidLog![0].deployed.barchersquad).toBe(1);
  expect(battleResultView(m)!.usage.troops).toBe(1);
  expect(battleLogRow(m, m.state.raidLog![0], 0).troops).toBe(1);
  m.returnHome();
  expect(m.retrain()).toBe(true);
  expect(m.state.army.barchersquad).toBe(2);
  m.clearArmy('troops');
  expect(m.armySize).toBe(0);
  m.state.army.barchersquad = -2;
  expect(validateSave(m.state)).toBe(false);
});

it('retains squad-only recipes through edits, links, reloads and preparation gates', () => {
  const m = village();
  m.trainSquad('healersquad');
  m.saveArmyPreset(0, 'Air support');
  const original = m.state.armyPresets![0]!;
  expect(quickArmySlot(m, 0).state).toBe('matching');
  const editor = new RecipeEditor(0, original, false, original.name);
  editor.adjust(m, 'healersquad', '1');
  expect(editor.commit(m)).toBe(true);
  expect(quickArmySlot(m, 0).state).toBe('ready');
  const code = encodeArmy(m.state.armyPresets![0]!)!;
  expect(decodeArmy(code)?.army.healersquad).toBe(2);
  const other = village(8);
  expect(other.saveSharedArmy(code, 0)).toBe(true);
  expect(quickArmySlot(other, 0).state).toBe('blocked');
  other.loadArmyPreset(0);
  expect(other.armySize).toBe(0);
  expect(validateSave(m.state)).toBe(true);
  const restored = new GameModel(structuredClone(m.state));
  restored.loadArmyPreset(0);
  expect(restored.armySize).toBe(140);
});

function laboratory(level = 17) {
  const m = village();
  m.state.buildings.push(makeBuilding(m.state.nextId++, 'laboratory', 14, 20, level));
  m.state.elixir = 33_000_000;
  m.state.dark = 530_000;
  return m;
}

it.each(SQUAD_KEYS)('researches both %s levels, charging the outgoing row and gating on the destination', kind => {
  let m = laboratory(16);
  const { research, housing } = SQUADS[kind];
  expect(researchQuote(m, kind).reason).toContain('Laboratory level 17');
  m.research(kind);
  expect(m.state.research).toBeUndefined();
  m.laboratory!.level = 17;
  m.state.buildings[1].constructing = true;
  m.research(kind);
  expect(m.state.research).toBeUndefined();
  delete m.state.buildings[1].constructing;
  expect(m.trainSquad(kind)).toBe(true);
  for (const level of [1, 2]) {
    const quote = research[level - 1];
    const currency = m.researchResource(kind);
    expect(currency).toBe(quote.resource);
    m.state[currency] = quote.cost;
    expect(researchQuote(m, kind).state).toBe('ready');
    m.research(kind);
    expect(m.state[currency]).toBe(0);
    const end = m.clock + quote.seconds * 1000;
    expect(m.state.research).toEqual({ kind, end });
    expect(validateSave(m.state)).toBe(true);
    m = new GameModel(structuredClone(m.state));
    m.tick(end - 1);
    expect(m.squadLevel(kind)).toBe(level);
    m.tick(end);
    expect(m.squadLevel(kind)).toBe(level + 1);
    expect(m.armySize).toBe(housing[level]);
    expect(m.state.research).toBeUndefined();
  }
  expect(researchQuote(m, kind).state).toBe('max');
  m.research(kind);
  expect(m.state.research).toBeUndefined();
  expect(validateSave(m.state)).toBe(true);
});

it('quotes exact times, resources and housing savings and rejects invalid ranks', () => {
  const m = laboratory();
  expect(m.researchSeconds('barchersquad')).toBe(11 * 86400);
  expect(m.researchCost('barchersquad')).toBe(23_500_000);
  expect(m.researchResource('minionsquad')).toBe('dark');
  expect(m.researchCost('minionsquad')).toBe(370_000);
  m.state.squadLevels = { babydragonsquad: 3, pekkaetitansquad: 3 };
  expect(m.trainSquad('babydragonsquad', 3)).toBe(true);
  expect(m.trainSquad('pekkaetitansquad', 2)).toBe(true);
  expect(m.armySize).toBe(160);
  expect(researchBenefits('babydragonsquad', 2, 3).summary).toContain('26 → 24');
  for (const squadLevels of [{ barchersquad: 0 }, { barchersquad: 4 }, { barchersquad: 2.5 }, { archer: 2 }, null, []])
    expect(validateSave({ ...m.state, squadLevels })).toBe(false);
});

function deployResearched(kind: SquadKind, level = 3, count = 1) {
  const m = village();
  m.state.squadLevels = { [kind]: level };
  expect(m.trainSquad(kind, count)).toBe(true);
  m.startBattle(0, true);
  for (let i = 0; i < count; i++) expect(m.deploy(6, 6)).toBe(true);
  return m;
}

it('counts each blast separately for overlapping Barch squads, without protecting ordinary troops', () => {
  const m = deployResearched('barchersquad', 3, 2);
  const b = m.battle!;
  for (let i = 0; i < 9; i++) m.step(0.05);
  expect(b.units).toHaveLength(60);
  b.units.push({ ...b.units[0], id: 1000, squad: undefined });
  const shell = { sourceId: 1, x: 6, y: 6, fromX: 20, fromY: 20, launched: 0, radius: 5, impact: b.elapsed, damage: 1 };
  b.shells.push(shell, { ...shell });
  stepMortarShells(b, () => {});
  for (const id of [1, 2]) {
    const members = b.units.filter(u => u.squad?.id === id);
    expect(members).toHaveLength(30);
    expect(members.reduce((sum, u) => sum + u.maxHp - u.hp, 0)).toBe(10);
  }
  expect(b.units.at(-1)!.hp).toBe(b.units.at(-1)!.maxHp - 2);
});

it('measures Stealthy Start from the command for the fifth Wall Breaker', () => {
  const m = deployResearched('wallbreakersquad', 2);
  for (let i = 0; i < 53; i++) m.step(0.05);
  expect(m.battle!.units).toHaveLength(5);
  for (const unit of m.battle!.units) {
    expect(unitHidden(unit, 2.999)).toBe(true);
    expect(unitHidden(unit, 3)).toBe(false);
  }
});

it('uses separate shield and trap protection rules at impact', () => {
  const b = deployResearched('healersquad').battle!;
  expect(hurtUnit(b, b.units[0], 100, 2.999)).toBe(0);
  expect(hurtUnit(b, b.units[0], 100, 3)).toBe(100);
  const hogs = deployResearched('hogridersquad').battle!;
  expect(hurtUnit(hogs, hogs.units[0], 100, 0, undefined, true)).toBe(60);
  expect(hurtUnit(hogs, hogs.units[0], 100)).toBe(100);
});

it('ignores squadmates for Tantrum while nearby independent air units end it', () => {
  const m = deployResearched('babydragonsquad');
  m.step(0.05);
  const b = m.battle!;
  expect(b.units.map(u => u.native?.alone)).toEqual([true, true, true]);
  b.units.push({ ...structuredClone(b.units[0]), id: 500, squad: undefined });
  m.step(0.05);
  // The far end is five tiles away, beyond the package radius of 4.5.
  expect(b.units.map(u => u.native?.alone)).toEqual([false, false, true, false]);
  b.units[3].native!.untargetable = true;
  b.units[3].x = b.units[1].x;
  b.units[3].y = b.units[1].y;
  m.step(0.05);
  expect(b.units.map(u => u.native?.alone)).toEqual([false, false, false, false]);
});

it('makes the Titan follow the first target even from another side of the village', () => {
  const m = deployResearched('pekkaetitansquad');
  const b = m.battle!;
  m.step(0.05);
  expect(b.units).toHaveLength(1);
  m.step(0.05);
  expect(b.units).toHaveLength(2);
  b.units[1].target = null;
  b.units[1].x = b.units[1].y = 38;
  m.step(0.05);
  expect(b.units[0].target).toBeTruthy();
  expect(b.units[1].target).toBe(b.units[0].target);
  b.units[0].target = null;
  b.units[1].target = 5;
  m.step(0.05);
  expect(b.units[0].target).toBe(5);
});

it('keeps mid-raid research out of the recording and uses recorded ranks on a different village', () => {
  const m = laboratory();
  m.state.squadLevels = { wallbreakersquad: 2 };
  m.trainSquad('wallbreakersquad');
  m.research('wallbreakersquad');
  const end = m.state.research!.end;
  m.startBattle(0, true);
  m.tick(end);
  expect(m.state.squadLevels.wallbreakersquad).toBe(3);
  expect(m.squadLevel('wallbreakersquad')).toBe(2);
  m.deploy(3, 3);
  for (let i = 0; i < 53; i++) m.step(0.05);
  m.finishBattle();
  const record = m.state.raidLog![0];
  expect(record.levels?.wallbreakersquad).toBe(2);
  const data = parseReplayFile(JSON.stringify(makeReplayFile(record.replay!)));
  expect(validateReplay({ ...data, version: 317 })).toBe(false);
  expect(validateReplay({ ...data, initial: { ...data.initial, squadLevels: { wallbreakersquad: 4 } } })).toBe(false);
  const viewer = new GameModel();
  expect(viewer.openReplay(data)).toBe(true);
  for (let i = 0; i < 55; i++) viewer.step(0.05);
  expect(viewer.battle!.units).toEqual(m.battle!.units);
  m.returnHome();
  expect(m.squadLevel('wallbreakersquad')).toBe(3);
});

it('uses the existing troop Book and Hammer without spending spell items', () => {
  const m = laboratory();
  m.addMagicItem('book-of-fighting');
  m.addMagicItem('hammer-of-fighting');
  m.addMagicItem('hammer-of-spells');
  m.research('minionsquad');
  expect(m.state.dark).toBe(160_000);
  expect(m.useHammer('hammer-of-fighting', { research: 'minionsquad' })).toBe(false);
  expect(m.useBook('book-of-fighting', { research: true })).toBe(true);
  expect(m.squadLevel('minionsquad')).toBe(2);
  expect(m.useHammer('hammer-of-spells', { research: 'minionsquad' })).toBe(false);
  expect(m.useHammer('hammer-of-fighting', { research: 'minionsquad' })).toBe(true);
  expect(m.squadLevel('minionsquad')).toBe(3);
  expect(m.state.dark).toBe(160_000);
  expect(m.magicItemCount('hammer-of-spells')).toBe(1);
});

it('keeps version 317 formations at level one on a fully researched viewer', () => {
  const source = village();
  source.trainSquad('barchersquad');
  source.startBattle(0, true);
  source.deploy(3, 3);
  for (let i = 0; i < 10; i++) source.step(0.05);
  source.finishBattle();
  const old = { ...source.state.raidLog![0].replay!, version: 317 };
  const viewer = village();
  viewer.state.squadLevels = { barchersquad: 3 };
  expect(viewer.openReplay(old)).toBe(true);
  for (let i = 0; i < 12; i++) viewer.step(0.05);
  expect(viewer.squadLevel('barchersquad')).toBe(1);
  expect(viewer.battle!.units).toEqual(source.battle!.units);
  expect(viewer.battle!.squadSerial).toBeUndefined();
});

it.each(SQUAD_KEYS)('uses the receiving village to unlock, price and deploy imported %s', kind => {
  const code = 'u1x' + (SQUADS[kind].id - 4_000_000);
  const m = village(SQUADS[kind].unlock);
  const barracks = m.state.buildings[1];
  barracks.constructing = true;
  const before = structuredClone(m.state);
  expect(m.useSharedArmy(code)).toBe(false);
  expect(m.state).toEqual(before);
  expect(m.saveSharedArmy(code)).toBe(true);
  expect(quickArmySlot(m, 0).state).toBe('blocked');
  expect(validateSave(m.state)).toBe(true);
  delete barracks.constructing;
  m.state.squadLevels = { [kind]: 3 };
  expect(m.useSharedArmy(code)).toBe(true);
  expect(m.armySize).toBe(SQUADS[kind].housing[2]);
  expect(m.state.army[kind]).toBe(1);
  expect(decodeArmy(m.armyShareCode()!)?.army[kind]).toBe(1);
  expect(m.state.squadLevels).toEqual({ [kind]: 3 });
  m.startBattle(0, true);
  expect(m.activeSquad).toBe(kind);
  expect(m.deploy(1, 1)).toBe(true);
  m.finishBattle();
  const replay = m.state.raidLog![0].replay!;
  expect(validateReplay(replay)).toBe(true);
  expect(replay.initial.squadLevels?.[kind]).toBe(3);
  expect(replay.initial.army[kind]).toBe(1);
});
