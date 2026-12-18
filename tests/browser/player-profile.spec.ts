import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ hasTouch: true, reducedMotion: 'reduce' });

test('chief profile uses real league labels and fits portrait and landscape', async ({
  page,
}, info) => {
  await openVillage(page, 'tap');
  await page.evaluate(() => {
    const { model: m, scene, game } = window.__game;
    scene.paused = true;
    game.loop.sleep();
    m.state.trophies = 2000;
    m.state.achievements ??= { claimed: {}, counts: {} };
    m.state.achievements.counts.victory_points = 5000;
  });
  await page.locator('.village-profile').tap();
  const profile = page.locator('.profile-overview');
  await expect(profile.locator('.chief-score')).toContainText('Crystal League III');
  await expect(profile.locator('.chief-record')).toContainText('5,000');
  await expect(profile.locator('.chief-badge b')).toHaveText('III');
  await expect(profile.locator('.profile-group')).toHaveCount(6);
  await expect(profile.locator('[data-roster=heroes] button')).toHaveCount(6);
  await expect(profile.locator('[data-action="troop-info:swordsman"] b')).toHaveText('1');
  const failed = await profile.locator('img').evaluateAll(async (images) => {
    const broken: string[] = [];
    for (const image of images as HTMLImageElement[]) {
      image.loading = 'eager';
      await image.decode().catch(() => broken.push(image.src));
    }
    return broken;
  });
  expect(failed).toEqual([]);
  for (const [width, height] of [
    [1440, 960],
    [844, 390],
    [568, 320],
    [390, 844],
    [320, 480],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await expect(profile.locator('.achievement-jumps')).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath(`profile-${width}.png`) });
    const overflow = await profile.evaluate((el) =>
      [
        el,
        ...el.querySelectorAll(
          '.profile-unit,.profile-group,.chief-summary,.profile-stat,.game-btn,.chief-score',
        ),
      ]
        .filter((x) => x.scrollWidth > x.clientWidth + 1)
        .map((x) => x.className),
    );
    expect(overflow, String(width)).toEqual([]);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await profile.locator('[data-action="achievement-jump:army"]').tap();
  await expect(profile.locator('.profile-army')).toBeFocused();
  await page.screenshot({ path: info.outputPath('army.png') });
  for (const panel of ['troop-info', 'spell-info', 'roster-info']) {
    const tile = profile.locator(`button[data-action^="${panel}:"]`).first();
    await tile.tap();
    await page.locator(`[data-panel="${panel}"] [data-action="panel-back"]`).tap();
    await expect(tile).toBeFocused();
  }
});

test('maxed research, hero levels and the active guardian follow village progress', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await openVillage(page, 'tap');
  const levels = await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { heroMaxLevel } = await import('/src/game/native-hero-data.ts');
    const { maxTroopLevelFor } = await import('/src/game/troop-progression.ts');
    const { model: m, scene, game, hud } = window.__game;
    scene.paused = true;
    game.loop.sleep();
    m.townhall!.level = 18;
    m.townhall!.guardian = 'logger';
    m.townhall!.guardianLevel = 2;
    m.state.trophies = 5000;
    for (const kind of [
      'herohall',
      'workshop',
      'barracks',
      'darkbarracks',
      'spellfactory',
      'darkspellfactory',
    ] as const) {
      m.state.buildings.push(makeBuilding(m.state.nextId++, kind, 30, 6, m.maxLevel(kind)));
    }
    const king = heroMaxLevel('king'),
      swordsman = maxTroopLevelFor('swordsman');
    m.state.troopLevels = { swordsman };
    m.state.king = { level: king };
    m.state.heroes = { queen: { level: 23 } };
    hud.show('achievements');
    return { king, swordsman };
  });
  const profile = page.locator('.profile-overview');
  await expect(profile.locator('.chief-score')).toContainText('Legend League');
  await expect(profile.locator('.chief-badge b')).toHaveCount(0);
  await expect(
    profile.locator('[data-action="roster-info:king"] [data-badge=hero-max]'),
  ).toHaveText(String(levels.king));
  await expect(profile.locator('[data-action="roster-info:queen"] [data-badge=hero]')).toHaveText(
    '23',
  );
  await expect(profile.locator('[data-action="troop-info:swordsman"] [data-badge=max]')).toHaveText(
    String(levels.swordsman),
  );
  await expect(profile.locator('[data-roster=guardians] h3')).toContainText('Defending · Logger');
  await expect(profile.locator('[data-roster=guardians] b')).toHaveText(['2', '2', '2']);
  await profile.locator('[data-action="achievement-jump:army"]').tap();
  await page.screenshot({ path: info.outputPath('advanced-army.png') });
  await profile.locator('[data-action="roster-info:queen"]').tap();
  await expect(page.locator('#modal-title')).toHaveText('Archer Queen');
  await expect(page.locator('.troop-info-hero .eyebrow')).toContainText('LEVEL 23');
  await page.locator('[data-action="heroes:queen"]').tap();
  await expect(page.locator('#hero-hall-heading-queen')).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.townhall?.guardian)).toBe('logger');
});

test('locked heroes and pets retain identity, unlocks and profile focus before construction', async ({
  page,
}, info) => {
  const seen = new Set<string>();
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/assets/hud-native/v19/roster/')) seen.add(path);
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await openVillage(page, 'tap');
  await page.locator('.village-profile').tap();
  const profile = page.locator('.profile-overview');
  await profile.locator('[data-action="achievement-jump:army"]').tap();
  await expect(profile.locator('[data-action^="roster-info:"]')).toHaveCount(21);
  expect(seen.size).toBe(0);
  for (const [kind, name, file, gate, button, panel] of [
    ['duke', 'Dragon Duke', 'dragon-duke', 'Hero Hall', 'Hero Hall', 'heroes'],
    ['unicorn', 'Unicorn', 'unicorn', 'Pet House 4', 'Pet House', 'pets'],
  ]) {
    const tile = profile.locator(`[data-action="roster-info:${kind}"]`);
    await tile.tap();
    const dialog = page.locator('[data-panel="roster-info"]');
    await expect(dialog.locator('#modal-title')).toHaveText(name);
    const ability = dialog.getByRole('region', { name: 'Special Ability' });
    await expect(ability.locator('strong')).toHaveText(
      kind === 'duke' ? 'Royal Rampage' : 'Personal Healer',
    );
    await ability.locator('img').evaluate((image: HTMLImageElement) => image.decode());
    const art = dialog.locator('.troop-info-hero img');
    await art.evaluate((image: HTMLImageElement) => image.decode());
    const path = `/assets/hud-native/v19/roster/${file}.webp`;
    await expect(art).toHaveAttribute('src', path);
    expect(seen.size).toBe(kind === 'duke' ? 1 : 2);
    await expect(dialog.locator('.eyebrow')).toContainText('LOCKED');
    await expect(dialog.locator('.troop-stats')).toContainText(gate);
    await expect(dialog.locator('.unit-meter')).toHaveCount(2);
    if (kind === 'unicorn')
      await expect(dialog.locator('.troop-stats')).toContainText('Healing per second');
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [320, 480],
    ]) {
      await page.setViewportSize({ width, height });
      await expect(dialog.getByRole('button', { name: button, exact: true })).toBeInViewport({
        ratio: 1,
      });
      const overflow = await dialog
        .locator('.troop-info-scroll,.troop-stats,.unit-stat')
        .evaluateAll((nodes) =>
          nodes.filter((n) => n.scrollWidth > n.clientWidth + 1).map((n) => n.className),
        );
      expect(overflow).toEqual([]);
      await page.screenshot({ path: info.outputPath(`${kind}-${width}.png`) });
    }
    await dialog.getByRole('button', { name: button, exact: true }).tap();
    const management = page.locator(`[data-panel="${panel}"]`);
    await management.locator('[data-action="panel-back"]').tap();
    await expect(dialog.locator('#modal-title')).toHaveText(name);
    await dialog.locator('[data-action="panel-back"]').tap();
    await expect(tile).toBeFocused();
  }
});

test('Guardian selection is explicit and respects the active upgrade on touch screens', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openVillage(page, 'tap');
  await page.locator('.village-profile').tap();
  const profile = page.locator('.profile-overview');
  const logger = profile.locator('[data-action="roster-info:logger"]');
  await logger.tap();
  const dialog = page.locator('[data-panel="roster-info"]');
  const action = dialog.locator('.unit-upgrade');
  const back = dialog.locator('[data-action="panel-back"]');
  await expect(action).toBeDisabled();
  await expect(action).toHaveText('Town Hall 18');
  await expect(dialog.locator('.troop-stats')).toContainText('Pushback');
  await expect(dialog.locator('.troop-info-hero img')).toHaveAttribute(
    'src',
    '/assets/hud-native/v19/roster/logger.webp',
  );
  await back.tap();
  await expect(logger).toBeFocused();
  await page.evaluate(() => {
    const { model: m, scene, game, hud } = window.__game;
    scene.paused = true;
    game.loop.sleep();
    Object.assign(m.townhall!, {
      level: 18,
      guardian: 'longshot',
      guardianLevel: 3,
      guardianRoster: { longshot: 3, smasher: 1, logger: 2 },
      improving: 'guardian',
      guardianTraining: 'longshot',
      upgradeEnd: m.clock + 3600,
    });
    hud.show('achievements');
  });
  const group = profile.locator('[data-roster=guardians]');
  await expect(group.locator('h3')).toContainText('Choose a defender');
  await expect(group.locator('b')).toHaveText(['3', '1', '2']);
  await group.locator('[data-action="roster-info:longshot"]').tap();
  await expect(action).toBeDisabled();
  await expect(action).toHaveText('Upgrading');
  await back.tap();
  await logger.tap();
  await expect(dialog.locator('.eyebrow')).toContainText('LEVEL 2');
  await expect(action).toHaveText('Select');
  expect(await page.evaluate(() => window.__game.model.townhall?.guardian)).toBe('longshot');
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [320, 480],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(action).toBeInViewport({ ratio: 1 });
    expect(
      await dialog.locator('.troop-info-scroll').evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath(`logger-${width}.png`) });
  }
  await action.tap();
  await expect(action).toHaveText('On Guard!');
  await expect(action).toBeDisabled();
  await back.tap();
  await expect(logger).toBeFocused();
  await expect(group.locator('h3')).toContainText('Defending · Logger');
  expect(await page.evaluate(() => window.__game.model.townhall)).toMatchObject({
    guardian: 'logger',
    guardianLevel: 2,
    guardianTraining: 'longshot',
  });
});
