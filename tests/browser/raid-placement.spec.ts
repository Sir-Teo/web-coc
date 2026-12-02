import { openSinglePlayer } from '../../scripts/open-single-player.mjs';
import { expect, test } from '@playwright/test';
import { wizardTowerVillage } from '../fixtures/wizard-tower-battle';
import labels from '../../reference/hud/raid-placement.json' with { type: 'json' };

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('adjacent raid touches reject, stack feedback and spend one Barbarian per tap', async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const village = wizardTowerVillage();
  village.army.swordsman = 12;
  village.spells.lightning = 1;
  await page.addInitScript((save) => {
    if (!localStorage.getItem('crown-clan-save-v1'))
      localStorage.setItem('crown-clan-save-v1', save);
  }, JSON.stringify(village));
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
  await openSinglePlayer(page, 'tap');
  await page.locator('.campaign-summary [data-action="ladder"]').tap();
  const barb = page.locator('.battle-bottom [data-action="troop:swordsman"]');
  await expect(barb).toBeVisible();
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await barb.tap();
  const points = await page.evaluate(() => {
    const { model, scene, game } = window.__game;
    const edges = scene.battleBoundary();
    const free = (p: { x: number; y: number }) =>
      p.x > 90 &&
      p.x < innerWidth - 100 &&
      p.y > innerHeight * 0.33 &&
      p.y < innerHeight * 0.67 &&
      document.elementFromPoint(p.x, p.y) === game.canvas;
    for (let y = 2.5; y < 46; y++)
      for (let x = 2; x < 46; x++) {
        // Sample on opposite sides of the same painted edge, half a tile apart.
        if (
          !edges.some(
            ([x0, y0, x1, y1]: number[]) =>
              x0 === x && x1 === x && y > Math.min(y0, y1) && y < Math.max(y0, y1),
          )
        )
          continue;
        if (model.deployBlocked(x - 0.25, y) || !model.deployBlocked(x + 0.25, y)) continue;
        const legal = scene.screenFor(x - 0.25, y),
          blocked = scene.screenFor(x + 0.25, y);
        if (free(legal) && free(blocked)) return { legal, blocked, tile: [x, y] };
      }
    throw Error('No adjacent exposed pair on the deployment edge');
  });
  const before = () =>
    page.evaluate(() => ({
      started: window.__game.model.battle!.started,
      amount: window.__game.model.battle!.remaining.swordsman,
      units: window.__game.model.battle!.units.length,
    }));
  const initial = await before();
  expect(initial).toEqual({ started: false, amount: 12, units: 0 });
  const rejected = page.locator('#toast.raid-placement-warning.show');
  const hint = page.locator('.raid-placement-hint');
  for (let tap = 0; tap < 4; tap++) await page.touchscreen.tap(points.blocked.x, points.blocked.y);
  await expect(rejected.locator('span')).toHaveText(Array(4).fill(labels.invalid));
  await expect(hint).toBeVisible();
  const rail = page.locator('.battle-bottom .army-tray');
  expect((await hint.boundingBox())!.y + (await hint.boundingBox())!.height).toBeLessThan(
    (await rail.boundingBox())!.y,
  );
  expect(await before()).toEqual(initial);
  await page.screenshot({ path: info.outputPath('four-rejections.png') });
  await page.touchscreen.tap(points.legal.x, points.legal.y);
  await expect(barb).toHaveAccessibleName('Barbarian, 11 available');
  await expect(rejected).toHaveCount(0);
  await expect(hint).toBeHidden();
  await page.mouse.dblclick(points.legal.x, points.legal.y);
  await expect(barb).toHaveAccessibleName('Barbarian, 9 available');
  expect((await before()).units).toBe(3);
  await page.screenshot({ path: info.outputPath('first-deployments.png') });
  await expect
    .poll(() => page.evaluate(() => window.__game.scene.groundMarks.alpha), { timeout: 10_000 })
    .toBe(0);
  await page.touchscreen.tap(points.blocked.x, points.blocked.y);
  await expect(rejected).toHaveText(labels.invalid);
  await expect.poll(() => page.evaluate(() => window.__game.scene.groundMarks.alpha)).toBe(1);
  await expect(barb).toHaveAccessibleName('Barbarian, 9 available');
  // A red troop exclusion still accepts a spell after the army has engaged.
  await page.locator('.battle-bottom [data-action="spell:lightning"]').tap();
  await page.touchscreen.tap(points.blocked.x, points.blocked.y);
  await expect(page.locator('.battle-bottom [data-action="spell:lightning"]')).toHaveAccessibleName(
    'Lightning Spell, 0 available',
  );
  await page.locator('[data-action="surrender"]').tap();
  await page.locator('[data-action="end"]').tap();
  await page.locator('.result-modal [data-action="home"]').tap();
  await expect(page.locator('.attack-btn')).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.__game.scene.groundMarks.commandBuffer.length))
    .toBe(0);
});
