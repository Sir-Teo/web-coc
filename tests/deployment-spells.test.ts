import { expect, it } from 'vitest';
import settings from '../reference/hud/battle-controls-19.json';
import { emptyArmy, emptySpells } from '../src/game/army';
import type { SpellKind, TroopKind } from '../src/game/data';
import { GameModel, makeBuilding } from '../src/game/model';
import { castNativeSpell, spellEndTime } from '../src/game/native-spells';
import { replayBattle, type ReplayData } from '../src/game/replay';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';

function arena(...spells: SpellKind[]) {
  const model = new GameModel();
  model.state.obstacles = [];
  model.state.king = undefined;
  model.state.buildings = [makeBuilding(1, 'townhall', 36, 20, 18)];
  model.state.nextId = 1000;
  model.state.army = {
    ...emptyArmy(),
    giant: 10,
    archer: 2,
    balloon: 1,
    wallwrecker: 1,
    barchersquad: 1,
  };
  model.state.spells = emptySpells();
  for (const k of spells) model.state.spells[k]++;
  model.startBattle(0, true);
  const data = (model as unknown as { recording: ReplayData }).recording;
  const stepTo = (at: number) => {
    while (model.battle!.elapsed < at - 1e-9) {
      if (model.battle!.finished) throw Error('Unexpected end of attack');
      model.step(0.05);
    }
  };
  const cast = (k: SpellKind) => {
    model.activeSpell = k;
    expect(model.castSpell(10, 20)).toBe(true);
    model.activeSpell = null;
    return model.battle!.nativeSpells!.at(-1)!;
  };
  const deploy = (x = 10, kind: TroopKind = 'giant') => {
    model.activeTroop = kind;
    expect(model.deploy(x, 20)).toBe(true);
    return model.battle!.units.at(-1)!;
  };
  return { model, data, cast, deploy, stepTo };
}

it('applies active fields only to arrivals without refreshing other troops or consuming pulses', () => {
  expect(settings.applyActiveSpellsForDeployedTroops).toBe(true);
  const { cast, deploy, stepTo, model } = arena('rage', 'invisibility', 'jump');
  const rage = cast('rage'),
    cloak = cast('invisibility'),
    jump = cast('jump');
  stepTo(rage.firstHit - 0.05);
  const early = deploy();
  expect(early.native?.effects?.boost).toBeUndefined();
  stepTo(rage.firstHit + 0.1);
  const existing = structuredClone(early.native?.effects);
  const unit = deploy();
  const at = model.battle!.elapsed;
  expect(unit.native?.effects?.boost?.damage).toBeCloseTo(1.3);
  expect(unit.native?.effects?.boost?.until).toBeCloseTo(at + 1);
  expect(unit.native?.effects?.invisibleUntil).toBeCloseTo(at + 0.6);
  expect(unit.native?.effects?.jumpUntil).toBeCloseTo(at + 0.4);
  expect(early.native?.effects).toEqual(existing);
  expect(deploy(15).native?.effects?.boost?.damage).toBeCloseTo(1.3);
  expect(deploy(15.001).native?.effects?.boost).toBeUndefined();
  expect(deploy(10, 'balloon').native?.effects?.jumpUntil).toBeUndefined();
  expect(deploy(10, 'wallwrecker').native?.effects?.boost).toBeUndefined();
  expect([rage.hits, cloak.hits, jump.hits]).toEqual([1, 1, 1]);
  stepTo(spellEndTime(rage) + 0.1);
  expect(deploy().native?.effects?.boost).toBeUndefined();
});

it('receives each active field on a recalled body without a bonus heal, clone or summon', () => {
  const { cast, deploy, stepTo, model } = arena('rage', 'heal', 'clone', 'skeleton');
  const rage = cast('rage'),
    heal = cast('heal'),
    clone = cast('clone'),
    skeleton = cast('skeleton');
  stepTo(Math.max(rage.firstHit, heal.firstHit, clone.firstHit, skeleton.firstHit) + 0.05);
  const b = model.battle!;
  b.recalledHp = { giant: [27] };
  const before = { size: b.units.length, casts: structuredClone(b.nativeSpells) };
  const returned = deploy();
  expect(returned.hp).toBe(27);
  expect(returned.native?.effects?.boost?.damage).toBeGreaterThan(0);
  expect(b.units.length).toBe(before.size + 1);
  expect(b.nativeSpells).toEqual(before.casts);
});

it('checks each staggered squad member when it arrives', () => {
  const { model, cast, stepTo } = arena('rage');
  const rage = cast('rage');
  stepTo(rage.firstHit + 0.05);
  expect(model.selectSquad('barchersquad')).toBe(true);
  expect(model.deploy(10, 20)).toBe(true);
  const b = model.battle!;
  expect(b.units.length).toBeGreaterThan(0);
  expect(b.squadArrivals?.length).toBeGreaterThan(0);
  const wave = b.squadArrivals![0].at;
  expect(wave - b.elapsed).toBeCloseTo(0.4);
  stepTo(wave - 0.05);
  expect(b.units.some((u) => u.kind === 'archer')).toBe(false);
  expect(rage.hits).toBe(2);
  stepTo(wave);
  const archers = b.units.filter((u) => u.kind === 'archer');
  expect(archers).toHaveLength(15);
  for (const u of archers) expect(u.native?.effects?.boost?.until).toBeCloseTo(wave + 1);
  expect(rage.hits).toBe(2);
});

it('uses the current aura owner position, keeps the Hero multiplier and checks the pet separately', () => {
  const { model, cast, deploy, stepTo, data } = arena('rage');
  data.initial.heroes = [{ kind: 'king', level: 1, items: [], pet: { kind: 'unicorn', level: 1 } }];
  const b = replayBattle(data.initial);
  model.battle = b;
  const rage = cast('rage');
  const owner = deploy(22);
  const aura = castNativeSpell(b, 'Rage', 1, 'attack', 22, 20, { follow: owner.id });
  stepTo(rage.firstHit + 0.05);
  expect(model.deployNativeHero('king', 5, 20)).toBe(true);
  expect(b.units.find((u) => u.hero)?.native?.effects?.boost?.damage).toBeCloseTo(0.65);
  expect(b.units.at(-1)?.native?.effects?.boost?.damage).toBeCloseTo(1.3);
  owner.x = 30;
  expect(deploy(30).native?.effects?.boost?.damage).toBeGreaterThan(0);
  expect(deploy(22).native?.effects?.boost).toBeUndefined();
  owner.hp = 0;
  expect(deploy(30).native?.effects?.boost).toBeUndefined();
  expect(aura.ended).toBeFalsy();
});

it('replays the exact deployment between pulses, retaining the earlier delay in version 331', () => {
  const { model, cast, deploy, stepTo } = arena('rage');
  const rage = cast('rage');
  stepTo(rage.firstHit + 0.05);
  const at = model.battle!.elapsed;
  const id = deploy().id;
  stepTo(at + 0.5);
  model.finishBattle();
  const recording = model.state.raidLog![0].replay!;
  for (const version of [331, recording.version]) {
    const viewer = new GameModel();
    const data = parseReplayFile(JSON.stringify(makeReplayFile({ ...recording, version })));
    expect(viewer.openReplay(data)).toBe(true);
    for (const t of [at + 0.05, at + 0.35, at - 0.05, at + 0.05]) {
      viewer.seekReplay(t);
      while (viewer.replay!.seeking) viewer.step(0.05);
      const unit = viewer.battle!.units.find((u) => u.id === id);
      expect(!!unit).toBe(t >= at);
      expect(!!unit?.native?.effects?.boost).toBe(
        t >= at && (version > 331 || t >= rage.firstHit + rage.interval),
      );
    }
  }
});
