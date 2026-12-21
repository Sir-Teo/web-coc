import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
import { test, expect } from '@playwright/test';

test('troops deploy and fall with their own sounds, fetched only for the army that fights', async ({
  page,
}) => {
  const errors: string[] = [];
  const requested: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => requested.push(new URL(r.url()).pathname));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  // The first gesture unlocks audio.
  await page.locator('[data-action="skip-tutorial"]').click();
  const troops = () => requested.filter((p) => p.includes('/audio/troops-native/'));
  // The interface borrows three of these recordings; no battle sound loads at home.
  expect(
    troops()
      .map((path) => path.split('/').pop())
      .sort(),
  ).toEqual(['Spell_Revive_Activate.ogg', 'barb_deploy_11.ogg', 'bow_place.ogg']);
  await page.evaluate(async () => {
    const { emptyArmy } = await import('/src/game/army.ts');
    const m = window.__game.model;
    m.state.army = { ...emptyArmy(), swordsman: 10 };
    m.state.spells = { ...m.state.spells, rage: 1 };
    m.changed();
    m.startBattle(0);
  });
  await page.waitForFunction(() => window.__game.scene.artSettled);
  // The Barbarian's takes and the ruin sound arrive and decode while scouting.
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const { troopSoundFiles, spellSoundFiles, troopSample } =
            await import('/src/game/troop-sounds.ts');
          const samples = window.__game.scene.audio.samples;
          return [...troopSoundFiles('swordsman'), ...spellSoundFiles('Rage')].every((p) =>
            samples.has(troopSample(p)),
          );
        }),
      { timeout: 20_000 },
    )
    .toBe(true);
  // Nothing for troops this army does not have.
  expect(troops().some((p) => /archer|giant|wizard/.test(p))).toBe(false);
  const ids = await page.evaluate(() => {
    const m = window.__game.model;
    m.activeTroop = 'swordsman';
    for (const [x, y] of [
      [2, 24],
      [24, 2],
      [46, 24],
      [24, 46],
    ])
      if (!m.deployBlocked(x, y) && m.deploy(x, y)) break;
    return m.battle!.units.map((u) => u.id);
  });
  expect(ids).toHaveLength(1);
  const playing = (key: string) =>
    page.evaluate((key) => {
      const samples = window.__game.scene.audio.samples as unknown as {
        active: Map<string, unknown>;
      };
      return samples.active.has(key);
    }, key);
  await expect.poll(() => playing(`troop:${ids[0]}:deploy`), { timeout: 5000 }).toBe(true);
  await page.evaluate(() => {
    const u = window.__game.model.battle!.units[0];
    u.hp = 0;
  });
  await expect.poll(() => playing(`troop:${ids[0]}:die`), { timeout: 5000 }).toBe(true);
  // A Barbarian set beside the Town Hall swings and lands its blows with its own impact.
  const fighter = await page.evaluate(() => {
    const { model: m, scene } = window.__game;
    const active = (
      scene.audio.samples as unknown as {
        active: Map<string, { source: AudioBufferSourceNode }>;
      }
    ).active;
    const starts = new Set<string>();
    (window as typeof window & { troopHitStarts: Set<string> }).troopHitStarts = starts;
    // A short hit can finish between browser polls. Observe the actual buffer start.
    const set = active.set.bind(active);
    active.set = (key, voice) => {
      if (key.includes(':hit:')) {
        const start = voice.source.start.bind(voice.source);
        voice.source.start = (...args) => {
          start(...args);
          starts.add(key);
        };
      }
      return set(key, voice);
    };
    m.activeTroop = 'swordsman';
    for (const [x, y] of [
      [2, 24],
      [24, 2],
      [46, 24],
      [24, 46],
    ])
      if (!m.deployBlocked(x, y) && m.deploy(x, y)) break;
    const u = m.battle!.units.at(-1)!,
      hall = m.battle!.buildings.find((b) => b.kind === 'townhall')!;
    u.x = hall.x - 0.3;
    u.y = hall.y + 1;
    u.path = [];
    return u.id;
  });
  await expect
    .poll(
      () =>
        page.evaluate((id) => {
          const { troopHitStarts } = window as typeof window & { troopHitStarts: Set<string> };
          return [...troopHitStarts].some((k) => k.startsWith(`troop:${id}:hit:`));
        }, fighter),
      { timeout: 10_000 },
    )
    .toBe(true);
  // A Rage Spell's bottle falls with its own sound.
  const cast = await page.evaluate(() => {
    const m = window.__game.model;
    m.activeSpell = 'rage';
    m.castSpell(24, 24);
    return m.battle!.nativeSpells!.at(-1)!.id;
  });
  await expect.poll(() => playing(`spell:${cast}:preDeploy`), { timeout: 5000 }).toBe(true);
  expect(errors).toEqual([]);
});

test.describe('Campaign scouting audio', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('keeps the click cue and reserves deployment audio for the battlefield', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await page.locator('[data-action="skip-tutorial"]').tap();
    await page.waitForFunction(() =>
      window.__game.scene.audio.samples.has('village-button_click.ogg'),
    );
    await openCampaignList(page, 'tap');
    await page.evaluate(() => {
      const audio = window.__game.scene.audio;
      const original = audio.play.bind(audio);
      const cues: string[] = [];
      (window as typeof window & { scoutAudio: string[] }).scoutAudio = cues;
      audio.play = (kind) => {
        cues.push(kind);
        original(kind);
      };
    });
    await page.locator('[data-action="attack:0"]').tap();
    const state = await page.evaluate(() => ({
      cues: (window as typeof window & { scoutAudio: string[] }).scoutAudio,
      units: window.__game.model.battle?.units.length,
    }));
    expect(state).toEqual({ cues: ['click'], units: 0 });
  });
});
