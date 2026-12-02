import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import { GameModel } from '../../src/game/model';
import { openingHome } from '../../src/game/opening-home';

test.use({
  viewport: { width: 1126, height: 520 },
  hasTouch: true,
  isMobile: async ({ browserName }, use) => {
    await use(browserName !== 'firefox');
  },
});

test('Payback draws the first target over the Cannon on a legal Wizard tap', async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const m = new GameModel(openingHome(Date.now()));
  m.state.openingLine = 3;
  m.beginBuild('cannon');
  m.place(26, 27);
  m.tick(m.clock + 5001);
  m.state.openingMission = 'payback';
  m.state.army.wizard = 3;
  await page.addInitScript(
    (save) => localStorage.setItem('crown-clan-save-v1', JSON.stringify(save)),
    m.state,
  );
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Attack!', exact: true }).tap();
  await page.waitForFunction(() => {
    const { scene, model } = window.__game;
    return (
      model.battle &&
      !scene.battleArtPending() &&
      scene.deploymentFeedbackView.prefetch() &&
      scene.deploymentFeedbackView.ringReady()
    );
  });
  const points = await page.evaluate(() => {
    const { model, scene } = window.__game;
    scene.paused = true;
    scene.tweens.pauseAll();
    const cannon = model.battle.buildings.find((b) => b.npc === 'tutorial-cannon');
    return {
      ground: scene.screenFor(cannon.x + 1.5, cannon.y + 1.5),
      drop: scene.screenFor(24.5, 28.05),
      tileWidth: scene.screenFor(cannon.x + 2, cannon.y).x - scene.screenFor(cannon.x, cannon.y).x,
    };
  });
  const card = page.getByRole('button', { name: /Wizard/ });
  await page.touchscreen.tap(points.ground.x, points.ground.y);
  await expect(card.locator('.troop-count')).toHaveText('x3');
  await page.touchscreen.tap(points.drop.x, points.drop.y);
  await expect(card.locator('.troop-count')).toHaveText('x2');
  const capture = async (time: number) => {
    await page.evaluate((t) => {
      const { scene, model } = window.__game;
      while (model.battle.elapsed < t - 1e-8) model.step(0.05);
      scene.drawOverlay(0);
    }, time);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
  };
  await capture(0.2);
  expect(
    await page.evaluate(() => {
      const { model, scene } = window.__game;
      return (
        model.battle.units[0].target ===
          model.battle.buildings.find((b) => b.npc === 'tutorial-cannon').id &&
        scene.deploymentFeedbackView.actors[0].objects.some((o) => o.visible)
      );
    }),
  ).toBe(true);
  const ring = await page.evaluate(() => {
    const { scene } = window.__game;
    const view = Array.from(scene.deploymentFeedbackView.rings.views.values())[0];
    return view?.objects.filter((o) => o.visible).map((o) => o.getData('deploymentRing').emitter);
  });
  expect(ring).toEqual(['Deploy']);
  const marked = await page.screenshot({ path: info.outputPath('first-wizard-target.png') });
  // Compare identical simulation frames. Only the five original crosshair parts are hidden.
  await page.evaluate(() => {
    const { scene } = window.__game;
    for (const o of scene.deploymentFeedbackView.actors[0].objects) o.setVisible(false);
  });
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const clear = await page.screenshot({ path: info.outputPath('first-wizard-no-marker.png') });
  const crop = {
    left: Math.round(points.ground.x - 1.3 * points.tileWidth),
    top: Math.round(points.ground.y - 1.1 * points.tileWidth),
    width: Math.round(2.6 * points.tileWidth),
    height: Math.round(2.2 * points.tileWidth),
  };
  const [a, b] = await Promise.all(
    [marked, clear].map((buf) => sharp(buf).extract(crop).removeAlpha().raw().toBuffer()),
  );
  const xs: number[] = [],
    ys: number[] = [];
  for (let i = 0; i < a.length; i += 3) {
    const delta =
      Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    if (delta > 60 && a[i] > 145 && a[i] > a[i + 1] && a[i + 1] > 1.6 * a[i + 2]) {
      xs.push(crop.left + ((i / 3) % crop.width));
      ys.push(crop.top + Math.floor(i / 3 / crop.width));
    }
  }
  expect(xs.length).toBeGreaterThan(100);
  const width = Math.max(...xs) - Math.min(...xs) + 1;
  const centerX = (Math.max(...xs) + Math.min(...xs)) / 2;
  const centerY = (Math.max(...ys) + Math.min(...ys)) / 2;
  expect(Math.abs(centerX - points.ground.x)).toBeLessThan(3);
  expect((points.ground.y - centerY) / points.tileWidth).toBeCloseTo(0.2925, 1);
  expect(width / points.tileWidth).toBeGreaterThan(1.45);
  expect(width / points.tileWidth).toBeLessThan(1.8);
  await info.attach('target-registration', {
    body: JSON.stringify({ points, width, centerX, centerY, pixels: xs.length }),
    contentType: 'application/json',
  });
  await capture(0.3);
  expect(
    await page.evaluate(() => window.__game.scene.deploymentFeedbackView.rings.views.size),
  ).toBe(0);
  expect(await page.evaluate(() => window.__game.scene.deploymentFeedbackView.actors.length)).toBe(
    1,
  );
  await capture(0.95);
  expect(await page.evaluate(() => window.__game.scene.deploymentFeedbackView.actors.length)).toBe(
    0,
  );
  expect(
    await page.evaluate(
      () => window.__game.model.battle.buildings.find((b) => b.npc === 'tutorial-cannon').hp,
    ),
  ).toBe(250);
});
