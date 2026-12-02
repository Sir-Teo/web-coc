import { test, expect } from '@playwright/test';
import sharp from 'sharp';
import { developedSave } from '../fixtures/developed-village';
import { TROOP_KEYS } from '../../src/game/data';
import { validateSave } from '../../src/game/save';
import { emptyArmy } from '../../src/game/army';
import { freshNativeCampaign } from '../../src/game/native-campaign';
import { waitForDeploymentPaint } from './deployment-crosshair-pixels';

test.use({ viewport: { width: 1126, height: 520 }, hasTouch: true });

test('a level-six Balloon crosses the Brute Force palisade with one painted ground shadow', async ({
  page,
}, info) => {
  test.setTimeout(120000);
  const save = developedSave();
  save.buildings.find((b) => b.kind === 'townhall')!.level = 9;
  save.buildings.find((b) => b.kind === 'laboratory')!.level = 7;
  save.troopLevels = Object.fromEntries(
    TROOP_KEYS.map((k) => [k, k === 'balloon' ? 6 : 1]),
  ) as typeof save.army;
  save.army = { ...emptyArmy(), balloon: 2 };
  save.nativeCampaign = freshNativeCampaign();
  save.nativeCampaign.stars.fill(1, 0, 10);
  save.tutorial = true;
  expect(validateSave(save)).toBe(true);
  await page.addInitScript(
    (save) => localStorage.setItem('crown-clan-save-v1', JSON.stringify(save)),
    save,
  );
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
  await page.evaluate(() => window.__game.model.startCampaign(10));
  const card = page.locator('[data-action="troop:balloon"]');
  await card.tap();
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  const tap = await page.evaluate(async () => {
    const { scene } = window.__game;
    const { iso } = await import('/src/game/scene.ts');
    const center = iso(24, 29);
    scene.paused = true;
    scene.cameras.main.useBounds = false;
    // The photographed outer wall spans 324 pixels over 17 tile edges.
    scene.setZoom(19.05 / 32);
    scene.cameras.main.centerOn(center.x, center.y);
    return scene.screenFor(22.9, 33.7);
  });
  await page.touchscreen.tap(tap.x, tap.y);
  await expect(card.locator('.troop-count')).toHaveText('x1');
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    for (let i = 0; i < 5; i++) model.step(0.05);
    model.changed();
    scene.sync();
  });
  await page.waitForFunction(() => {
    const { scene, model } = window.__game;
    scene.drawOverlay(0);
    return scene.troopNativePresentation.drewUnit(model.battle.units[0].id);
  });
  const frame = await page.evaluate(() => {
    const { scene, model } = window.__game;
    const u = model.battle.units[0];
    const v = scene.troopNativePresentation.views.get(u.id);
    const ground = scene.screenFor(u.x, u.y);
    const marks = scene.unitMarks.items.filter((o) => o.visible && o.alpha === 0.28);
    return {
      level: model.battle.troopLevels.balloon,
      target: model.battle.buildings.find((b) => b.id === u.target)?.kind,
      ground,
      shadow: v.groundShadow.objects.map((o) => [o.x - v.x, o.y - v.y, o.depth]),
      bodyAboveBuildings: v.view.objects.every((o) => o.depth >= 7500),
      fallbackOvals: marks.length,
    };
  });
  expect(frame).toMatchObject({
    level: 6,
    target: 'cannon',
    shadow: [[0, 0, -839]],
    bodyAboveBuildings: true,
    fallbackOvals: 0,
  });
  await waitForDeploymentPaint(page);
  const shown = await page.screenshot({ path: info.outputPath('brute-force-balloon.png') });
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    const v = scene.troopNativePresentation.views.get(model.battle.units[0].id);
    for (const o of v.groundShadow.objects) o.setVisible(false);
  });
  await waitForDeploymentPaint(page);
  const hidden = await page.screenshot();
  // Subtract the identical grass without the single native mesh. Count only darkened texels.
  const radius = 13,
    size = 2 * radius + 1;
  const crop = {
    left: Math.round(frame.ground.x) - radius,
    top: Math.round(frame.ground.y) - radius,
    width: size,
    height: size,
  };
  const [a, b] = await Promise.all(
    [shown, hidden].map((buf) => sharp(buf).extract(crop).removeAlpha().raw().toBuffer()),
  );
  const xs: number[] = [],
    ys: number[] = [];
  for (let i = 0; i < a.length; i += 3) {
    if (b[i] + b[i + 1] + b[i + 2] - a[i] - a[i + 1] - a[i + 2] < 24) continue;
    xs.push((i / 3) % size);
    ys.push(Math.floor(i / 3 / size));
  }
  expect(xs.length).toBeGreaterThan(60);
  expect(Math.max(...xs) - Math.min(...xs) + 1).toBeGreaterThanOrEqual(12);
  expect(Math.max(...xs) - Math.min(...xs) + 1).toBeLessThanOrEqual(18);
  expect(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - radius)).toBeLessThanOrEqual(1.5);
  expect(Math.abs((Math.min(...ys) + Math.max(...ys)) / 2 - radius)).toBeLessThanOrEqual(1.5);
  // Follow the same deployment over an occupied wall tile and through its first bomb.
  const attack = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const battle = model.battle;
    const u = battle.units[0],
      cannon = battle.buildings.find((b) => b.id === u.target);
    const initialHp = cannon.hp;
    let wall = false,
      windup = false;
    for (let i = 0; i < 240 && cannon.hp === initialHp; i++) {
      model.step(0.05);
      scene.drawOverlay(0);
      const v = scene.troopNativePresentation.views.get(u.id);
      if (!v) continue;
      const tile = battle.buildings.find(
        (b) => b.kind === 'wall' && b.x === Math.floor(u.x) && b.y === Math.floor(u.y),
      );
      if (
        tile &&
        v.groundShadow.objects[0]?.depth < 0 &&
        v.view.objects.some((o) => o.depth >= 7500)
      )
        wall = true;
      windup ||= v.sample.name.includes('attack');
    }
    return { wall, windup, damage: initialHp - cannon.hp };
  });
  expect(attack.wall).toBe(true);
  expect(attack.windup).toBe(true);
  expect(attack.damage).toBeGreaterThan(0);
  // Re-open the recording from the attack log and seek back to the photographed pose.
  const replay = await page.evaluate(() => {
    const { model, scene } = window.__game;
    model.finishBattle();
    const record = model.state.raidLog[0];
    model.returnHome();
    if (!record.replay || !model.openReplay(record.replay, record.id))
      throw Error('Missing Brute Force replay');
    model.replay.paused = true;
    model.seekReplay(0.25);
    while (model.replay.seeking) model.step(0.05);
    model.changed();
    scene.sync();
    scene.drawOverlay(0);
    const unit = model.battle.units[0];
    return {
      level: model.battle.troopLevels.balloon,
      index: model.battle.index,
      id: unit.id,
      target: model.battle.buildings.find((b) => b.id === unit.target)?.kind,
    };
  });
  expect(replay).toMatchObject({ level: 6, index: 10, target: 'cannon' });
  await page.waitForFunction((id) => {
    const { scene } = window.__game;
    scene.drawOverlay(0);
    const v = scene.troopNativePresentation.views.get(id);
    return (
      scene.terrain.texture.key === 'payback-field' &&
      v?.groundShadow.objects.length === 1 &&
      v.view.objects.some((o) => o.visible && o.depth >= 7500) &&
      v.groundShadow.objects[0].depth === -839
    );
  }, replay.id);
});
