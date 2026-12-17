import { describe, expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import {
  PRACTICE_LEVELS,
  PRACTICE_TEXTS,
  PRACTICE_TOWN_HALL,
  practiceLevelAt,
} from '../src/game/practice-mode';
import {
  NATIVE_CAMPAIGN,
  freshNativeCampaign,
  nativeDefendingHeroes,
} from '../src/game/native-campaign';
import { validateSave } from '../src/game/save';
import { replayBattle, validateReplay } from '../src/game/replay';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';
import catalog from '../reference/practice/catalog.json';
import { HERO_SOURCE } from '../src/game/native-hero-data';
import { STARTER_CHALLENGES } from '../src/game/starter-challenges';

/** Giant Smash, the first Practice level: campaign stage 91. */
const GIANT_SMASH = 90;
const held = (record: Record<string, number>) =>
  Object.fromEntries(Object.entries(record).filter(([, n]) => n));

function village(townhall: number) {
  const m = new GameModel();
  m.townhall!.level = townhall;
  m.state.gold = m.state.elixir = 0;
  m.clearArmy();
  return m;
}

describe('Practice Mode', () => {
  it('reads the client’s 19 levels, preserving the original stage numbers', () => {
    expect(PRACTICE_LEVELS).toHaveLength(19);
    expect(PRACTICE_TOWN_HALL).toBe(4);
    expect(PRACTICE_TEXTS).toMatchObject({
      title: 'Practice',
      unlocks: 'Practice mode unlocks at Town Hall 4',
      repeatQuestion: 'You did perfectly! Would you like to practice without deployment steps?',
    });
    expect(PRACTICE_LEVELS.map((level) => level.stage).sort((a, b) => a - b)).toEqual([
      ...Array.from({ length: 13 }, (_, i) => 91 + i),
      151,
      152,
      153,
      154,
      155,
      156,
    ]);
    for (const level of PRACTICE_LEVELS) {
      const stage = NATIVE_CAMPAIGN[level.stage - 1];
      expect(stage.family).toBe('challenge');
      expect(stage.name).toBe(level.name);
      expect(practiceLevelAt(level.stage - 1)).toBe(level);
    }
    // Every unit of every army is one this game knows.
    for (const level of PRACTICE_LEVELS) {
      expect(Object.values(level.army).some(Boolean), level.id).toBe(true);
      expect(Object.keys(held(level.army)).every((k) => level.troopLevels[k as 'giant'] >= 1)).toBe(
        true,
      );
      for (const hero of level.heroes) expect(hero.kind, level.id).toBeTruthy();
    }
    expect(practiceLevelAt(0)).toBeUndefined();
  });

  it('gives each level the army the client lists, at its levels', () => {
    const smash = practiceLevelAt(GIANT_SMASH)!;
    expect(smash.name).toBe('Giant Smash');
    expect(held(smash.army)).toEqual({ giant: 13, wallbreaker: 2, goblin: 11 });
    expect(smash.troopLevels).toMatchObject({ giant: 2, wallbreaker: 2, goblin: 2 });
    expect(smash.heroes).toEqual([]);
    // Hot Stuff: Dragons, Lightning and a level 5 King with his two default items.
    const hot = PRACTICE_LEVELS.find((level) => level.id === 'CHALLENGE_TH7_DRAGON')!;
    expect(held(hot.army)).toEqual({ dragon: 10 });
    expect(held(hot.spells)).toEqual({ lightning: 6 });
    expect(hot.spellLevels.lightning).toBe(4);
    expect(hot.heroes).toEqual([
      {
        kind: 'king',
        level: 5,
        items: [
          { slug: 'barbarian-puppet', level: 1 },
          { slug: 'rage-vial', level: 1 },
        ],
      },
    ]);
    const bats = practiceLevelAt(99)!;
    expect(bats.siegeCargo).toEqual([
      { kind: 'giant', count: 2, level: 9 },
      { kind: 'pekka', count: 1, level: 8 },
    ]);
    expect(bats.army.pekka).toBe(4);
    expect(bats.army.giant).toBe(0);
    expect(bats.troopLevels.pekka).toBe(6);
  });

  it.each([
    [99, 'wallwrecker', 'giant', 0, 2, 9],
    [101, 'stoneslammer', 'balloon', 29, 7, 7],
    [102, 'wallwrecker', 'giant', 5, 8, 9],
    [151, 'stoneslammer', 'balloon', 10, 8, 8],
    [153, 'stoneslammer', 'balloon', 0, 8, 8],
  ] as const)('releases the supplied passengers once in Practice %i', (index, carrier, passenger, direct, count, level) => {
    const m = village(13);
    const home = structuredClone(m.state.army);
    m.startCampaign(index, false);
    const b = m.battle!;
    expect(b.remaining[passenger]).toBe(direct);
    expect(b.siegeCargo?.troops).toContainEqual({kind: passenger, count, level});
    m.activeTroop = carrier;
    expect(m.deploy(1, 1)).toBe(true);
    expect(m.endSiege()).toBe(true);
    for (let i = 0; i < 10; i++) m.step(0.05);
    expect(b.units.filter((u) => u.kind === passenger && u.level === level)).toHaveLength(count);
    if (index === 99) expect(b.units.filter((u) => u.kind === 'pekka' && u.level === 8)).toHaveLength(1);
    expect(b.remaining[passenger]).toBe(direct);
    expect(m.endSiege()).toBe(false);
    m.finishBattle();
    const record = m.state.raidLog![0].replay!;
    expect(validateReplay(record)).toBe(true);
    expect(replayBattle(record.initial, record.version).siegeCargo?.troops).toEqual(b.siegeCargo?.troops);
    const old = structuredClone(record.initial);
    for (const entry of b.siegeCargo!.troops) old.army[entry.kind] += entry.count;
    const legacy = replayBattle(old, 305);
    expect(legacy.siegeCargo).toBeUndefined();
    expect(legacy.remaining[passenger]).toBe(direct + count);
    const id = m.state.raidLog![0].id;
    const units = b.units.map(({ kind, level }) => [kind, level]);
    m.returnHome();
    expect(m.startReplay(id)).toBe(true);
    for (let i = 0; i < 100 && !m.replay!.complete; i++) m.step(0.05);
    expect(m.replay!.complete).toBe(true);
    expect(m.battle!.units.map(({ kind, level }) => [kind, level])).toEqual(units);
    expect(m.state.army).toEqual(home);
  });

  it('opens a level at its Town Hall', () => {
    const toasts: string[] = [];
    const m = village(3);
    m.onToast = (message) => toasts.push(message);
    expect(m.campaignOpen(GIANT_SMASH)).toBe(false);
    m.startCampaign(GIANT_SMASH);
    expect(m.battle).toBeNull();
    expect(toasts.at(-1)).toBe('Giant Smash opens at Town Hall 4.');
    m.townhall!.level = 4;
    expect(m.campaignOpen(GIANT_SMASH)).toBe(true);
    // The Goblin map's own villages are not Town Hall gated.
    expect(m.campaignOpen(0)).toBe(true);
  });

  it('attacks with the level’s army, leaving the player’s own at home', () => {
    const m = village(4);
    m.train('archer');
    const home = structuredClone(m.state.army);
    const last = structuredClone(m.state.lastArmy);
    m.startCampaign(GIANT_SMASH, false); // Without the guide (practice-guide.test.ts).
    const b = m.battle!;
    expect(b.fixedArmy).toBe(true);
    expect(held(b.remaining)).toEqual({ giant: 13, wallbreaker: 2, goblin: 11 });
    expect(b.troopLevels!.giant).toBe(2);
    expect(m.activeTroop).toBe('giant');
    expect(m.troopStats('giant').hp).toBe(m.troopStats('giant', 2).hp);
    // Deploying spends the level's army, not the camps'.
    expect(m.deploy(1, 1)).toBe(true);
    expect(b.remaining.giant).toBe(12);
    expect(m.state.army).toEqual(home);
    // Loot and stars count as on any campaign village.
    m.discardRecording();
    for (const v of b.buildings) m.damage(v, v.hp);
    m.finishBattle();
    expect(b.result!.stars).toBe(3);
    expect(m.state.nativeCampaign!.stars[GIANT_SMASH]).toBe(3);
    expect(m.state.gold).toBeGreaterThan(0);
    expect(m.state.army).toEqual(home);
    expect(m.state.lastArmy).toEqual(last);
    expect(m.practiceStars).toBe(3);
    expect(validateSave(JSON.parse(JSON.stringify(m.state)))).toBe(true);
  });

  it('records a replay that validates, with the level’s army in its setup', () => {
    const m = village(4);
    m.startCampaign(GIANT_SMASH, false); // Without the guide (practice-guide.test.ts).
    m.deploy(1, 1);
    m.step(0.05);
    m.finishBattle();
    const replay = m.state.raidLog![0].replay!;
    expect(replay.initial.fixedArmy).toBe(true);
    expect(held(replay.initial.army)).toEqual({ giant: 13, wallbreaker: 2, goblin: 11 });
    expect(validateReplay(replay)).toBe(true);
    // A fixed army belongs to a campaign village only.
    expect(validateReplay({ ...replay, initial: { ...replay.initial, practice: true } })).toBe(
      false,
    );
  });

  it('counts its stars toward the Starter Challenges’ Practice tasks', () => {
    const m = village(4);
    const task = STARTER_CHALLENGES.find((c) => c.type === 'GetTotalPracticeStars')!;
    expect(m.starterProgress(task)).toBe(0);
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.nativeCampaign.stars[GIANT_SMASH] = 2;
    m.state.nativeCampaign.stars[GIANT_SMASH + 1] = 1;
    // Stars on the Goblin map's villages are not Practice stars.
    m.state.nativeCampaign.stars[0] = 3;
    expect(m.starterProgress(task)).toBe(3);
  });

  it('restores all 34 lesson banners from their recorded centers and respects older deployments', () => {
    let count = 0;
    let changed = 0;
    for (const raw of catalog.levels) {
      const m = village(13);
      m.startCampaign(raw.stage - 1, false);
      const b = m.battle!;
      const posts = b.heroBanners ?? [];
      expect(posts, raw.name).toHaveLength(raw.heroFlags.length);
      const expected = raw.heroFlags as { hero: string; x: number; y: number }[];
      for (const { kind, x, y } of posts) {
        expect(expected).toContainEqual({ hero: HERO_SOURCE[kind], x: x - 2, y: y - 2 });
        expect(b.defenders).toContainEqual(expect.objectContaining({
          hero: kind, home: { x: x + 1, y: y + 1 },
        }));
        expect(m.deployBlocked(x + 1, y + 1)).toBe(true);
        count++;
      }
      expect(m.deploy(51, 1)).toBe(true);
      m.step(0.05);
      m.finishBattle();
      const data = m.state.raidLog![0].replay!;
      expect(validateReplay(data), raw.name).toBe(true);
      expect(data.initial.heroBanners).toBeUndefined();
      const roundTrip = parseReplayFile(JSON.stringify(makeReplayFile(data)));
      const played = replayBattle(roundTrip.initial, roundTrip.version);
      expect(played.heroBanners ?? []).toEqual(posts);
      expect(played.fixedArmy).toBe(true);
      expect(played.boardSize).toBe(52);
      expect(played.siegeCargo).toEqual(b.siegeCargo);
      const viewer = new GameModel();
      expect(viewer.openReplay(roundTrip)).toBe(true);
      viewer.step(0.05);
      expect(viewer.battle!.remaining).toEqual(b.remaining);
      const old = replayBattle(roundTrip.initial, 329);
      expect(old.heroBanners).toBeUndefined();
      const legacy = new GameModel();
      legacy.battle = old;
      for (const { x, y } of posts) {
        // Find an actual newly protected tile outside the existing building boundary.
        for (let i = x - 1; i <= x + 3; i++) for (let j = y - 1; j <= y + 3; j++) {
          if (!legacy.deployBlocked(i, j)) {
            expect(m.deployBlocked(i, j), raw.name).toBe(true);
            changed++;
          }
        }
      }
    }
    expect(count).toBe(34);
    expect(changed).toBeGreaterThan(0);
  });

  it('posts each defending hero on the hero flag its level file gives', () => {
    // Every Practice level that names defending heroes places each one on a flag.
    for (const level of PRACTICE_LEVELS) {
      const named = nativeDefendingHeroes(level.stage - 1).map((h) => h.kind);
      expect(level.heroFlags.map((f) => f.kind).sort(), level.name).toEqual([...named].sort());
    }
    // Hog Rush: the King's flag is at the client's 17, 24; he stands at its centre.
    const hog = PRACTICE_LEVELS.find((l) => l.id === 'CHALLENGE_TH7_HOG')!;
    const m = village(7);
    m.startCampaign(hog.stage! - 1, false);
    expect(m.battle!.defenders).toEqual([
      expect.objectContaining({ hero: 'king', home: { x: 20, y: 27 }, x: 20, y: 27 }),
    ]);
  });
});
