import sharp from 'sharp';
import { measureDeploymentCrosshair, waitForDeploymentPaint } from './deployment-crosshair-pixels';
import { expect, test } from '@playwright/test';
import { makeBuilding } from '../../src/game/model';
import { emptyArmy } from '../../src/game/army';
import { wizardTowerVillage } from '../fixtures/wizard-tower-battle';

test.use({ viewport: { width: 1600, height: 1200 }, hasTouch: true });

test('an Archer marks the photographed Wizard Tower across its wall enclosure', async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const village = wizardTowerVillage(2);
  village.army = { ...emptyArmy(), archer: 4 };
  const tower = village.buildings.find((b) => b.kind === 'wizardtower')!;
  for (let x = -1; x <= 3; x++)
    for (let y = -1; y <= 3; y++) {
      if (x === -1 || x === 3 || y === -1 || y === 3)
        village.buildings.push(makeBuilding(village.nextId++, 'wall', tower.x + x, tower.y + y, 5));
    }
  await page.addInitScript(
    (save) => localStorage.setItem('crown-clan-save-v1', JSON.stringify(save)),
    village,
  );
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.evaluate(() => window.__game.model.startBattle(0, true));
  await page.waitForFunction(() => {
    const { model, scene } = window.__game;
    return (
      model.battle &&
      !scene.battleArtPending() &&
      scene.deploymentFeedbackView.prefetch() &&
      scene.deploymentFeedbackView.ringReady() &&
      scene.wizardTowerPresentation.towers.has(6)
    );
  });
  await page.locator('[data-action="troop:archer"]').tap();
  const position = await page.evaluate(async () => {
    const { scene, model } = window.__game;
    scene.paused = true;
    scene.tweens.pauseAll();
    const { iso } = await import('/src/game/scene.ts');
    const tower = model.battle.buildings.find((b) => b.kind === 'wizardtower');
    const ground = iso(tower.x + 1.5, tower.y + 1.5);
    // Measured pitch and enclosure center of the published 1600 × 1200 frame.
    scene.setZoom(60.8 / 64);
    scene.cameras.main.centerOn(
      ground.x - (887 - 800) / scene.viewZoom,
      ground.y - (607.5 - 600) / scene.viewZoom,
    );
    scene.cameras.main.preRender();
    return scene.screenFor(tower.x + 1.5, tower.y + 1.5);
  });
  expect(position.x).toBeCloseTo(887, 0);
  expect(position.y).toBeCloseTo(607.5, 0);
  await page.touchscreen.tap(1129, 522);
  await expect(page.locator('[data-action="troop:archer"] .troop-count')).toHaveText('x3');
  const result = await page.evaluate(() => {
    const { scene, model } = window.__game;
    for (let i = 0; i < 4; i++) model.step(0.05);
    scene.sync();
    scene.drawOverlay(0);
    return {
      target: model.battle.units[0]?.target,
      pieces: scene.deploymentFeedbackView.actors[0]?.objects.filter((o) => o.visible).length,
    };
  });
  expect(result.target).toBe(tower.id);
  expect(result.pieces).toBeGreaterThan(0);
  await waitForDeploymentPaint(page);
  const marked = await page.screenshot({ path: info.outputPath('matched-wizard-tower.png') });
  await page.evaluate(() => {
    for (const o of window.__game.scene.deploymentFeedbackView.actors[0].objects)
      o.setVisible(false);
  });
  await waitForDeploymentPaint(page);
  const clear = await page.screenshot({ path: info.outputPath('matched-wizard-tower-clear.png') });
  const ink = await measureDeploymentCrosshair(marked, clear, {
    left: 814,
    top: 527,
    width: 145,
    height: 128,
  });
  expect(ink.pixels).toBeGreaterThan(1000);
  expect(Math.abs(ink.centerX - 887)).toBeLessThanOrEqual(2);
  expect(Math.abs(ink.centerY - 590)).toBeLessThanOrEqual(2);
  expect(Math.abs(ink.width - 94)).toBeLessThanOrEqual(3);
  // On the photographed grass the source rim is pale. Double-multiplying its alpha
  // darkens red and green while still leaving a clearly detectable circle.
  await page.evaluate(() => {
    for (const view of window.__game.scene.deploymentFeedbackView.rings.views.values())
      for (const object of view.objects) object.setVisible(false);
  });
  await waitForDeploymentPaint(page);
  const bareGround = await page.screenshot({
    path: info.outputPath('matched-wizard-tower-no-ring.png'),
  });
  const [withRing, withoutRing] = await Promise.all(
    [clear, bareGround].map((buf) =>
      sharp(buf)
        .extract({ left: 1091, top: 491, width: 76, height: 62 })
        .removeAlpha()
        .raw()
        .toBuffer(),
    ),
  );
  const redLift: number[] = [],
    greenLift: number[] = [];
  for (let i = 0; i < withRing.length; i += 3) {
    if (withRing[i + 2] - withoutRing[i + 2] < 24) continue;
    redLift.push(withRing[i] - withoutRing[i]);
    greenLift.push(withRing[i + 1] - withoutRing[i + 1]);
  }
  expect(redLift.length).toBeGreaterThan(100);
  const median = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
  expect(median(redLift)).toBeGreaterThan(12);
  expect(median(greenLift)).toBeGreaterThan(9);
});
