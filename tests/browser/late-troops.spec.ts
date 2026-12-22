import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
import { test, expect } from '@playwright/test';
import { useDevelopedVillage } from './developed-village';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('#loading').waitFor({ state: 'detached' });
  await useDevelopedVillage(page);
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall.level = 8;
    m.state.buildings.find((b) => b.kind === 'barracks').level = 10;
    m.state.buildings.find((b) => b.kind === 'laboratory').level = 6;
    m.state.elixir = 2500000;
    m.clearArmy();
    m.changed();
  });
});

for (const [width, height] of [
  [1440, 960],
  [390, 844],
  [844, 390],
  [568, 320],
]) {
  test(`late troops can be trained, inspected, researched and selected at ${width}×${height}`, async ({
    page,
    browserName,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height });
    await page.locator('.train-add').click();
    for (const kind of ['healer', 'dragon', 'pekka']) {
      const train = page.locator(`[data-action="train:${kind}"]`);
      await expect(train).toBeEnabled();
      await train.click();
      expect(await page.evaluate((kind) => window.__game.model.state.army[kind], kind)).toBe(1);
    }
    await page.locator('[data-action="troop-info:healer"]').click();
    await expect(page.locator('.troop-stats')).toContainText('Healing per second36');
    await expect(page.locator('.troop-stats')).toContainText('Hero healing per second19.8');
    await expect(page.locator('.troop-stats')).toContainText('Healing range4.5 tiles');
    await page.locator('.modal').evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((a) => a.finished));
    });
    await page.screenshot({ path: `output/playtest/healer-info-${width}-${browserName}.png` });
    await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
    await page.locator('[data-action="research"]').click();
    for (const [kind, stats, cost] of [
      ['healer', /Health 500 → 700.*Healing per second 36 → 48/, '450,000'],
      ['dragon', /Health 1900 → 2100.*Damage 175 → 200/, '1,000,000'],
      ['pekka', /Health 3000 → 3500.*Damage 468 → 522/, '600,000'],
    ] as const) {
      const card = page.locator(`[data-research-kind="${kind}"]`);
      await card.scrollIntoViewIfNeeded();
      // Its level out of every level the client lists, and the next one.
      await expect(card.locator('.role-tag')).toContainText(/LEVEL 1 OF \d+ → 2/);
      await expect(card.locator('.research-stats')).toHaveText(stats);
      const purchase = card.locator(`[data-action="research-start:${kind}"]`);
      await expect(purchase).toContainText(cost);
      await expect(purchase).toBeEnabled();
      await expect(card.locator(`[data-action="research-review:${kind}"]`)).toBeEnabled();
    }
    await page.locator('[data-action="research-start:healer"]').click();
    expect(await page.evaluate(() => window.__game.model.state.research.kind)).toBe('healer');
    await page.locator('[data-action="research-finish"]').click();
    await page.locator('[data-action="confirm-finish"]').click();
    await expect(page.locator('[data-research-kind="healer"] .research-stats')).toHaveText(
      /Healing per second 48 → 60/,
    );
    await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
    await page.locator('[data-action="close-drawer"]').click();
    const badgesClearCounts = () =>
      page
        .locator('.troop-card:has(.air-tag)')
        .evaluateAll((cards) =>
          cards.every(
            (card) =>
              card.querySelector('.air-tag')!.getBoundingClientRect().top >=
              card.querySelector('.troop-count')!.getBoundingClientRect().bottom,
          ),
        );
    expect(await badgesClearCounts()).toBe(true);
    await openCampaignList(page);
    await page.locator('[data-action="attack:0"]').click();
    for (const [kind, key] of [
      ['healer', 'q'],
      ['dragon', 'e'],
      ['pekka', 'z'],
    ]) {
      await page.keyboard.press(key);
      const card = page.locator(`[data-action="troop:${kind}"]`);
      await expect(card).toHaveClass(/selected/);
      await expect(card).toBeInViewport({ ratio: 1 });
      await expect(card.locator('kbd')).toHaveText(key.toUpperCase());
      if (kind !== 'pekka') {
        await expect(card).toHaveAccessibleName(/air unit/);
        await expect(page.locator('.deploy-label')).toContainText(/\bair\b/i);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.locator('#deployment-cards .air-tag')).toHaveCount(0);
    expect(errors).toEqual([]);
    await page.screenshot({ path: `output/playtest/late-troops-tray-${width}-${browserName}.png` });
  });
}

test('air animation, friendly healing and Dragon breath share the battle clock and clean up on return', async ({
  page,
  browserName,
}) => {
  const result = await page.evaluate(async () => {
    const { model: m, scene } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const { iso } = await import('/src/game/scene.ts');
    scene.paused = true;
    m.state.army = { ...m.state.army, giant: 1, healer: 1, dragon: 1, pekka: 1, swordsman: 1 };
    m.startBattle(0, true);
    const b = m.battle;
    b.buildings = [makeBuilding(9000, 'townhall', 10, 10), makeBuilding(9001, 'builder', 30, 30)];
    for (const kind of ['giant', 'healer', 'dragon', 'pekka']) {
      m.activeTroop = kind;
      m.deploy(1, 13);
    }
    const [giant, healer, dragon, pekka] = b.units;
    Object.assign(giant, { x: 9.6, y: 11, hp: 100, cooldown: 100, target: 9000 });
    Object.assign(healer, { x: 6, y: 11, cooldown: 0 });
    Object.assign(dragon, { x: 10, y: 8, cooldown: 0, target: 9000 });
    Object.assign(pekka, { x: 9.5, y: 13.4, cooldown: 100, target: 9000 });
    scene.sync();
    const { campSheet } = await import('/src/game/camp-sheets.ts');
    const art = (u) => campSheet(u.kind, u.level ?? 1);
    scene.drawOverlay(0);
    await Promise.all(b.units.map(u => scene.deferredArt.whenSettled(art(u).key)));
    scene.drawOverlay(0);
    // This is a current practice attack. Both troops have a windup.
    for (let tick = 0; tick < 3; tick++) m.step(0.05);
    const early = b.projectiles.some((p) => p.weapon === 'healing');
    m.step(0.05);
    scene.drawOverlay(0);
    const at = iso(10, 11);
    scene.setZoom(1.4);
    scene.cameras.main.centerOn(at.x, at.y - 50);
    const breath = scene.children.list.find((g) => g.getData?.('dragonBreath'));
    const shot = b.projectiles.find((p) => p.weapon === 'healing');
    const sprites = [healer, dragon, pekka].map((u) => {
      const im = scene.unitSprites.get(u.id);
      return {
        kind: u.kind,
        texture: im.texture.key,
        width: im.displayWidth,
        height: im.displayHeight,
        frames: im.texture.frameTotal,
        expected: art(u),
      };
    });
    const fireAnchors = scene.projectileAnchors({
      type: 'breath',
      x: dragon.x,
      y: dragon.y,
      toX: 10,
      toY: 10,
      sourceId: dragon.id,
      targetId: 9000,
      targetBuilding: true,
      fromAir: true,
    });
    const healingAnchors = scene.projectileAnchors({
      type: 'projectile',
      weapon: 'healing',
      x: healer.x,
      y: healer.y,
      toX: giant.x,
      toY: giant.y,
      sourceId: healer.id,
      targetId: giant.id,
      targetBuilding: false,
      fromAir: true,
    });
    return {
      sprites,
      shot: shot?.weapon,
      early,
      breath: !!breath,
      health: giant.hp,
      fireLift: iso(dragon.x, dragon.y).y - fireAnchors.from.y,
      healingLift: iso(healer.x, healer.y).y - healingAnchors.from.y,
    };
  });
  expect(result.early).toBe(false);
  expect(result.breath).toBe(false);
  expect(result.shot).toBe('healing');
  expect(result.health).toBe(100);
  const [healer, dragon] = result.sprites.map(s => s.expected);
  expect(result.fireLift).toBeCloseTo(dragon.bottom + (dragon.top - dragon.bottom) * 0.27);
  expect(result.healingLift).toBeCloseTo(healer.bottom + (healer.top - healer.bottom) * 0.37);
  for (const s of result.sprites) {
    expect(s.texture).toBe(s.expected.key);
    expect(s.frames).toBe(s.expected.walkFrames + 2); // Walking, resting and base frames.
    expect(s.width).toBe(s.height);
  }
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          window.__game.scene.drawOverlay(0);
          return window.__game.model.battle.units.every((unit) =>
            window.__game.scene.troopNativePresentation.hasView(unit.id),
          );
        }),
      { timeout: 15000 },
    )
    .toBe(true);
  const before = await page.evaluate(async () => {
    const { nativeTroopProbe } = await import('/tests/fixtures/native-troop-probe.ts');
    const { scene, model } = window.__game;
    return {
      effects: [...scene.combatEffects.objects].map((g) => ({ x: g.x, y: g.y, alpha: g.alpha })),
      healer: nativeTroopProbe(scene, model.battle.units[1].id),
    };
  });
  await page.waitForTimeout(400);
  expect(
    await page.evaluate(async () => {
      const { nativeTroopProbe } = await import('/tests/fixtures/native-troop-probe.ts');
      const { scene, model } = window.__game;
      return {
        effects: [...scene.combatEffects.objects].map((g) => ({ x: g.x, y: g.y, alpha: g.alpha })),
        healer: nativeTroopProbe(scene, model.battle.units[1].id),
      };
    }),
  ).toEqual(before);
  await page.screenshot({ path: `output/playtest/late-troops-battle-${browserName}.png` });
  const after = await page.evaluate(async () => {
    const { nativeTroopProbe } = await import('/tests/fixtures/native-troop-probe.ts');
    const { model: m, scene } = window.__game;
    for (let tick = 0; tick < 6; tick++) m.step(0.05);
    scene.drawOverlay(0);
    const health = m.battle.units[0].hp;
    const impact = scene.children.list.some((g) => g.getData?.('impact') === 'healing');
    const healer = m.battle.units[1];
    const frames = [];
    for (let i = 0; i < 14; i++) {
      m.step(0.05);
      scene.drawOverlay(0);
      frames.push(nativeTroopProbe(scene, healer.id));
    }
    const dragon = m.battle.units[2];
    const beforeRelease = dragon.native?.attacks ?? 0;
    m.step(0.05);
    scene.drawOverlay(0);
    const release = dragon.native?.lastAttackAt;
    const breath = scene.children.list.some((g) => g.visible && g.getData?.('dragonBreath'));
    m.state.settings.reducedMotion = true;
    scene.drawOverlay(0);
    const reduced = nativeTroopProbe(scene, healer.id);
    m.returnHome();
    scene.sync();
    return {
      health,
      beforeRelease,
      release,
      breath,
      impact,
      frames,
      reduced,
      effects: scene.combatEffects.objects.size,
      nativeAfterReturn: scene.troopNativePresentation.hasView(healer.id),
    };
  });
  expect(after.health).toBeCloseTo(125.2);
  expect(after.beforeRelease).toBe(0);
  expect(after.release).toBeCloseTo(1.25, 8);
  expect(after.breath).toBe(true);
  expect(after.impact).toBe(true);
  expect(after.frames.every((frame) => frame.drawn > 0 && !frame.fallback)).toBe(true);
  expect(new Set(after.frames.map((frame) => frame.pose)).size).toBeGreaterThanOrEqual(4);
  expect(after.reduced.frame).toBe(0);
  expect(after.reduced.drawn).toBeGreaterThan(0);
  expect(after.nativeAfterReturn).toBe(false);
  expect(after.effects).toBe(0);
});
