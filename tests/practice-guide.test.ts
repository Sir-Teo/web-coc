import { describe, expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { PRACTICE_LEVELS, practiceLevelAt } from '../src/game/practice-mode';
import { freshNativeCampaign } from '../src/game/native-campaign';
import { replayBattle, validateReplay } from '../src/game/replay';

/** Giant Smash, the first Practice level: campaign stage 91. */
const GIANT_SMASH = 90;

function village() {
  const m = new GameModel();
  m.townhall!.level = 13;
  m.state.nativeCampaign = freshNativeCampaign();
  return m;
}
/** Deploys the guide's unit on its spot, as a player following the guide would. */
function follow(m: GameModel) {
  const step = m.guideStep!,
    spot = m.practiceGuide!.spot ?? { x: 2, y: 2 };
  const unit = step.unit!;
  if ('troop' in unit) {
    m.activeTroop = unit.troop;
    m.activeSpell = null;
    m.activeHeroKind = null;
    return m.deploy(spot.x, spot.y);
  }
  if ('spell' in unit) {
    m.activeSpell = unit.spell;
    return m.castSpell(spot.x, spot.y);
  }
  m.activeSpell = null;
  m.activeHeroKind = unit.hero;
  return m.deploy(spot.x, spot.y);
}

describe('Practice Mode guide', () => {
  it('imports the client’s steps for every level, in its words', () => {
    expect(PRACTICE_LEVELS.every((level) => level.steps.length > 0)).toBe(true);
    const smash = practiceLevelAt(GIANT_SMASH)!.steps;
    expect(smash.map((s) => s.name)).toEqual([
      'TH4_Giant_Giants1',
      'Wait_500ms',
      'TH4_Giant_WallBreakers',
      'Wait_5000ms',
      'TH4_Giant_Giants2',
      'Wait_5000ms',
      'TH4_Giant_Goblins',
    ]);
    expect(smash[0]).toMatchObject({
      text: 'Deploy a <c54a0fe>Giant</c> to shield the <c54a0fe>Wall Breakers</c>.',
      unit: { troop: 'giant' },
      count: 1,
      at: { x: 25, y: 37 },
      radius: 1,
      pause: true,
      forceType: true,
      forceLocation: true,
      exact: true,
    });
    expect(smash[2]).toMatchObject({ unit: { troop: 'wallbreaker' }, count: 2, slowdown: 10 });
    expect(smash[6]).toMatchObject({ duration: 25 });
    // Hog Rush waits for a Cannon to fall before its Heal Spells.
    const hog = PRACTICE_LEVELS.find((l) => l.id === 'CHALLENGE_TH7_HOG')!.steps;
    expect(hog.find((s) => s.name === 'TH7_Hog_Wait_For_Heal')!.waitFor).toEqual({ x: 37, y: 22 });
  });

  it('ends a rapid deployment at the current objective without trying the next step', () => {
    const m = village();
    m.startCampaign(GIANT_SMASH);
    const messages: string[] = [];
    m.onToast = (message) => messages.push(message);
    const { x, y } = m.practiceGuide!.spot!;
    expect(m.deployMany(x, y, 4)).toBe(1);
    expect(m.guideStep!.name).toBe('Wait_500ms');
    expect(messages).toEqual([]);
    for (let i = 0; i < 12; i++) m.step(0.05);
    const spot = m.practiceGuide!.spot!;
    expect(m.deployMany(spot.x, spot.y, 4)).toBe(2);
    expect(m.battle!.units.map(u => u.kind)).toEqual(['giant', 'wallbreaker', 'wallbreaker']);
    expect(messages).toEqual([]);
  });

  it('guides a first attempt, holds the battle for its steps and enforces what they ask', () => {
    const m = village();
    const toasts: string[] = [];
    m.onToast = (message) => toasts.push(message);
    m.startCampaign(GIANT_SMASH);
    const b = m.battle!;
    expect(m.guideStep!.name).toBe('TH4_Giant_Giants1');
    expect(m.guideText).toContain('Deploy a <c54a0fe>Giant</c>');
    // The step's unit is put in hand; another one is refused.
    expect(m.activeTroop).toBe('giant');
    m.activeTroop = 'goblin';
    expect(m.deploy(25, 40)).toBe(false);
    expect(toasts.at(-1)).toBe('Follow the guide: deploy Giant now.');
    // Outside the circle is refused; inside, the Giant lands on the spot itself.
    m.activeTroop = 'giant';
    const spot = m.practiceGuide!.spot!;
    expect(m.deploy(spot.x + 6, spot.y)).toBe(false);
    expect(toasts.at(-1)).toBe('Deploy inside the marked circle.');
    expect(m.deploy(spot.x + 0.6, spot.y)).toBe(true);
    expect(b.units[0]).toMatchObject({ kind: 'giant', x: spot.x, y: spot.y });
    // Half a second's wait runs at full speed, refusing deploys.
    expect(m.guideStep!.name).toBe('Wait_500ms');
    m.activeTroop = 'goblin';
    expect(m.deploy(2, 2)).toBe(false);
    expect(toasts.at(-1)).toBe('Wait for the guide’s next step.');
    for (let i = 0; i < 12; i++) m.step(0.05);
    // The Wall Breakers' step runs the battle at a tenth of its speed until they are down.
    expect(m.guideStep!.name).toBe('TH4_Giant_WallBreakers');
    expect(m.activeTroop).toBe('wallbreaker');
    let before = b.elapsed;
    m.step(1);
    expect(b.elapsed - before).toBeCloseTo(0.1, 5);
    expect(follow(m)).toBe(true);
    expect(follow(m)).toBe(true);
    expect(m.guideStep!.name).toBe('Wait_5000ms');
    for (let i = 0; i < 101; i++) m.step(0.05);
    // The second Giants step freezes the battle until all twelve are down.
    expect(m.guideStep!.name).toBe('TH4_Giant_Giants2');
    before = b.elapsed;
    m.step(1);
    expect(b.elapsed).toBe(before);
    for (let i = 0; i < 12; i++) expect(follow(m)).toBe(true);
    expect(m.guideStep!.name).toBe('Wait_5000ms');
    expect(m.restartPractice(b, false)).toBe(true);
    expect(m.practiceGuide).toBeNull();
    m.activeTroop = 'goblin';
    expect(m.deploy(2, 2)).toBe(true);
  });

  it('enforces Whirl Power’s marked radius, four casts and wait before the Hog Rider', () => {
    const m = village();
    const toasts: string[] = [];
    m.onToast = (message) => toasts.push(message);
    m.startCampaign(152);
    const b = m.battle!;
    const spot = { x: 24, y: 29 };
    expect(m.practiceGuide?.spot).toEqual(spot);
    expect(m.guideStep).toMatchObject({ count: 4, radius: 1.5, forceLocation: true, exact: true });
    expect(m.activeSpell).toBe('earthquake');
    const count = b.spells.earthquake;

    for (const offset of [3, 2.4, 1.8])
      expect(m.castSpell(spot.x + offset, spot.y)).toBe(false);
    expect(b.spells.earthquake).toBe(count);
    expect(b.started).toBe(false);
    for (let placed = 1; placed <= 3; placed++) {
      expect(m.castSpell(spot.x + 0.4, spot.y)).toBe(true);
      expect(m.guideStep?.name).toBe('TH8_Gowiva_Earthquake');
      expect(m.practiceGuide?.placed).toBe(placed);
    }
    expect(m.castSpell(spot.x + 1.5, spot.y)).toBe(true);
    expect(b.spells.earthquake).toBe(count - 4);
    expect(m.guideStep?.name).toBe('Wait_2500ms');
    m.activeTroop = 'hogrider';
    expect(b.remaining.hogrider).toBeGreaterThan(0);
    expect(m.deploy(2, 2)).toBe(false);
    expect(toasts.at(-1)).toBe('Wait for the guide’s next step.');
    for (let i = 0; i < 49; i++) m.step(0.05);
    expect(m.guideStep?.name).toBe('Wait_2500ms');
    m.step(0.05);
    m.step(0.05);
    expect(m.guideStep?.name).toBe('TH8_Gowiva_HogRider');
    expect(m.activeTroop).toBe('hogrider');
  });

  it('carries Electro Surgery’s higher-level reinforcements inside its Battle Blimp', () => {
    const m = village();
    const index = 100;
    m.startCampaign(index, false);
    const b = m.battle!;
    expect(b.remaining).toMatchObject({ electrodragon: 8, balloon: 4, battleblimp: 1 });
    expect(b.troopLevels).toMatchObject({ electrodragon: 2, balloon: 7 });
    expect(b.siegeCargo?.troops).toEqual([
      { kind: 'balloon', level: 8, count: 1 },
      { kind: 'electrodragon', level: 3, count: 1 },
    ]);
    m.activeTroop = 'battleblimp';
    expect(m.deploy(21, 50)).toBe(true);
    expect(b.units.map((unit) => unit.kind)).toEqual(['battleblimp']);

    const lesson = practiceLevelAt(index)!;
    const release = lesson.steps.findIndex((step) => step.name === 'TH11_Edrag_Deploy_Blimp');
    m.practiceGuide = { steps: lesson.steps, index: release, elapsed: 0, placed: 0 };
    m.step(0.05);
    expect(m.guideStep?.name).toBe('TH11_Edrag_Deploy_Blimp');
    expect(m.endSiege()).toBe(true);
    m.step(0.05);
    expect(m.guideStep?.name).toBe('Wait_7500ms');
    for (let i = 0; i < 10; i++) m.step(0.05);
    expect(b.units.slice(1).map(({ kind, level }) => [kind, level])).toEqual([
      ['balloon', 8], ['electrodragon', 3],
    ]);
    m.finishBattle();
    const recording = m.state.raidLog![0].replay!;
    expect(validateReplay(recording)).toBe(true);
    expect(replayBattle(recording.initial, recording.version).siegeCargo?.troops).toEqual(b.siegeCargo?.troops);
    const olderSetup = {
      ...recording.initial,
      army: { ...recording.initial.army, electrodragon: 9, balloon: 5 },
    };
    const older = replayBattle(olderSetup, 285);
    expect(older.siegeCargo).toBeUndefined();
    expect(older.remaining).toMatchObject({ electrodragon: 9, balloon: 5 });
  });

  it('only accepts the named ability on the forced Lava & More Loons step', () => {
    const m = village();
    m.startCampaign(101);
    for (let i = 0; i < 1000 && !m.guideStep?.ability; i++) {
      if (m.guideStep?.unit) expect(follow(m)).toBe(true);
      m.step(0.05);
    }
    expect(m.guideStep).toMatchObject({ unit: { hero: 'king' }, forceType: true, ability: true });
    const queen = m.battle!.nativeHeroes!.find((hero) => hero.kind === 'queen')!;
    expect(m.battle!.units.find((u) => u.id === queen.unitId)?.hp).toBeGreaterThan(0);
    const prompt = m.guideStep;
    expect(m.activateNativeHeroAbility('queen')).toBe(false);
    expect(queen.abilityUsed).toBeFalsy();
    expect(m.guideStep).toBe(prompt);
    expect(m.activateNativeHeroAbility('king')).toBe(true);
    m.step(0.05);
    expect(m.guideStep?.name).toBe('Wait_1000ms');
    expect(m.activateNativeHeroAbility('queen')).toBe(true);
    m.finishBattle();
    const record = m.state.raidLog![0];
    expect(
      record
        .replay!.actions.filter((action) => action.type === 'ability')
        .map((action) => action.hero),
    ).toEqual(['king', 'queen']);
    m.returnHome();
    expect(m.startReplay(record.id)).toBe(true);
    for (let i = 0; i < 1000 && !m.replay!.complete; i++) m.step(0.05);
    expect(m.replay!.complete).toBe(true);
    expect(m.battle!.nativeHeroes!.find((hero) => hero.kind === 'queen')?.abilityUsed).toBe(true);
  });

  it.each([
    [154, 500000234, 'TH10_Miner_Wizards1'],
    [155, 500000108, 'TH13_Hybrid_WallBreakers2'],
  ] as const)('advances past the absent wait at index %i without consuming a deploy', (index, id, next) => {
    const m = village();
    m.startCampaign(index);
    const guide = m.practiceGuide!;
    guide.index = guide.steps.findIndex((s) => s.absentWaitId === id);
    expect(m.guideStep?.absentWaitId).toBe(id);
    expect(m.guideStep?.waitFor).toBeUndefined();
    const before = { ...m.battle!.remaining };
    m.step(0.05);
    expect(m.guideStep?.name).toBe(next);
    expect(m.battle!.remaining).toEqual(before);
  });

  it('plays every level’s guide through to its end', { timeout: 120_000 }, () => {
    for (const level of PRACTICE_LEVELS) {
      const m = village();
      m.startCampaign(level.stage - 1);
      m.discardRecording();
      expect(m.practiceGuide, level.name).not.toBeNull();
      let ticks = 0;
      while (m.practiceGuide && ticks < 30_000 && !m.battle!.finished) {
        const step = m.guideStep!;
        if (step.unit && !step.ability) expect(follow(m), `${level.name}: ${step.name}`).toBe(true);
        else {
          if (step.ability && step.unit && 'troop' in step.unit) m.endSiege();
          if (step.ability && step.unit && 'hero' in step.unit)
            m.activateNativeHeroAbility(step.unit.hero);
          m.step(0.05);
          ticks++;
        }
      }
      expect(m.practiceGuide, `${level.name} stuck at ${m.guideStep?.name}`).toBeNull();
    }
  });

  it('guides first attempts only, unless a guided attack is asked for', () => {
    const m = village();
    m.state.nativeCampaign!.stars[GIANT_SMASH] = 1;
    m.startCampaign(GIANT_SMASH);
    expect(m.practiceGuide).toBeNull();
    m.returnHome();
    m.startCampaign(GIANT_SMASH, true);
    expect(m.practiceGuide).not.toBeNull();
    m.returnHome();
    expect(m.practiceGuide).toBeNull();
    // The Goblin map's villages have no guide.
    m.startCampaign(0, true);
    expect(m.practiceGuide).toBeNull();
  });

  it('restarts the supplied army and drops unfinished orders, loot and tutorial progress', () => {
    const m = village();
    m.startCampaign(GIANT_SMASH);
    const first = m.battle!;
    const before = structuredClone(m.state);
    expect(follow(m)).toBe(true);
    for (const building of first.buildings) m.damage(building, building.hp);
    expect(first.remaining.giant).toBe(12);
    expect(m.restartPractice(first, false)).toBe(true);
    const free = m.battle!;
    expect(free).not.toBe(first);
    expect(free.remaining.giant).toBe(13);
    expect(free.elapsed).toBe(0);
    expect(m.practiceGuide).toBeNull();
    // The discarded Giant still consumed one unique entity ID.
    expect(m.state).toEqual({ ...before, nextId: before.nextId + 1 });
    expect(m.restartPractice(first, true)).toBe(false);
    m.activeTroop = 'giant';
    expect(m.deploy(3, 3)).toBe(true);
    expect(m.canPlayPracticeGuide).toBe(true);
    expect(m.restartPractice(free, true)).toBe(true);
    expect(m.guideStep?.name).toBe('TH4_Giant_Giants1');
    expect(m.battle!.remaining.giant).toBe(13);
    expect(follow(m)).toBe(true);
    m.finishBattle();
    const record = m.state.raidLog![0];
    expect(validateReplay(record.replay!)).toBe(true);
    expect(record.replay!.actions.filter((a) => a.type === 'troop')).toHaveLength(1);
    const settled = structuredClone(m.state);
    expect(m.restartPractice(m.battle!, false)).toBe(true);
    expect(m.state).toEqual(settled);
    m.returnHome();
    expect(m.startReplay(record.id)).toBe(true);
    expect(m.restartPractice(m.battle!, true)).toBe(false);
    expect(m.canPlayPracticeGuide).toBe(false);
  });

  it('rejects Practice restarts on regular attacks', () => {
    const m = village();
    m.startCampaign(0);
    const b = m.battle!;
    expect(m.restartPractice(b, true)).toBe(false);
    expect(m.battle).toBe(b);
    expect(m.canPlayPracticeGuide).toBe(false);
  });

  it('records only the time fought: frozen moments are not in the replay', () => {
    const m = village();
    m.startCampaign(GIANT_SMASH);
    follow(m);
    for (let i = 0; i < 12; i++) m.step(0.05);
    // Frozen: the Wall Breakers' slowed step, then the Giants' frozen one.
    follow(m);
    follow(m);
    for (let i = 0; i < 101; i++) m.step(0.05);
    for (let i = 0; i < 20; i++) m.step(0.05);
    const b = m.battle!;
    m.finishBattle();
    const replay = m.state.raidLog![0].replay!;
    expect(validateReplay(replay)).toBe(true);
    expect(replay.steps.reduce((a, s) => a + s, 0)).toBeCloseTo(b.elapsed, 6);
  });
});
