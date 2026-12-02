import { openSinglePlayer } from '../../scripts/open-single-player.mjs';
import { expect, test } from '@playwright/test';
import { wizardTowerVillage } from '../fixtures/wizard-tower-battle';

test.use({ viewport: { width: 1194, height: 834 }, deviceScaleFactor: 2, hasTouch: true });

test('a raid wall follows a moving pinch midpoint and keeps its position through the first deployment', async ({
  page, context, browserName,
}, info) => {
  test.setTimeout(120_000);
  const village = wizardTowerVillage();
  village.army.swordsman = 12;
  village.spells.lightning = 1;
  await page.addInitScript(save => {
    if (!localStorage.getItem('crown-clan-save-v1')) localStorage.setItem('crown-clan-save-v1', JSON.stringify(save));
    localStorage.setItem('crown-clan-deployment-size', '80');
    localStorage.setItem('crown-clan-deployment-rows', 'true');
  }, village);
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await openSinglePlayer(page, 'tap');
  await page.locator('.campaign-summary [data-action="ladder"]').tap();
  await page.waitForFunction(() => window.__game.model.battle && !window.__game.scene.battleArtPending());
  await page.locator('[data-action="troop:swordsman"]').tap();
  const hint = page.locator('.raid-placement-hint');
  await expect(hint).toBeVisible();
  await expect(hint).toHaveText('Tap or press and hold to deploy troops');
  await expect(page.locator('#toast.raid-placement-warning')).toHaveCount(0);
  const wall = await page.evaluate(() => {
    const { model, scene } = window.__game;
    // Choose an actual wall well inside the playfield, away from the camera's pan limits.
    return model.battle!.buildings.filter(b => b.kind === 'wall').map(b => {
      const tile = { x: b.x + .5, y: b.y + .5 };
      const p = scene.screenFor(tile.x, tile.y);
      return { tile, distance: Math.hypot(p.x - 600, p.y - 320) };
    }).sort((a, b) => a.distance - b.distance)[0].tile;
  });
  const sample = () => page.evaluate(tile => {
    const { model, scene } = window.__game;
    const pt = scene.screenFor(tile.x, tile.y);
    return { ...pt, width: scene.screenFor(tile.x + 1, tile.y).x - scene.screenFor(tile.x, tile.y + 1).x,
      stock: model.battle!.remaining.swordsman, started: model.battle!.started, terrain: scene.terrain.texture.key };
  }, wall);
  const start = await sample();
  expect(start.terrain).toBe('terrain');
  let focus = { x: start.x, y: start.y };
  if (browserName === 'chromium') {
    const cdp = await context.newCDPSession(page);
    const gesture = async (dx: number, dy: number, scale: number) => {
      const fingers = (t: number) => {
        const half = 48 * (1 + (scale - 1) * t);
        return [-1, 1].map((side, i) => ({ id: i + 1, x: focus.x + dx * t + half * side, y: focus.y + dy * t }));
      };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(0) });
      for (let i = 1; i <= 8; i++)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(i / 8) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      focus = { x: focus.x + dx, y: focus.y + dy };
    };
    // Four original wall runs independently give 82.5 CSS pixels per tile on a 1194 × 834 tablet.
    await gesture(107, 61, 82.5 / start.width);
    const enlarged = await sample();
    expect(enlarged.width).toBeCloseTo(82.5, 1);
    expect(Math.hypot(enlarged.x - focus.x, enlarged.y - focus.y)).toBeLessThan(1);
    await gesture(-80, 28, 1);
  } else {
    // The same camera transform handles the browser wheel with a stationary focal point.
    await page.mouse.move(focus.x, focus.y);
    await page.mouse.wheel(0, -240);
    await expect.poll(async () => (await sample()).width).toBeGreaterThan(start.width);
  }
  const aimed = await sample();
  expect(Math.hypot(aimed.x - focus.x, aimed.y - focus.y)).toBeLessThan(2);
  expect([aimed.started, aimed.stock]).toEqual([false, 12]);
  await page.screenshot({ path: info.outputPath('scout-at-wall.png') });
  await page.locator('[data-action="spell:lightning"]').tap();
  await expect(hint).toBeHidden();
  await page.touchscreen.tap(focus.x, focus.y);
  await expect(page.locator('[data-action="spell:lightning"] .troop-count')).toHaveText('x0');
  await expect.poll(async () => (await sample()).started).toBe(true);
  const active = await sample();
  expect(active.stock).toBe(12);
  expect(active.width).toBeCloseTo(aimed.width, 3);
  // Lightning's transient camera shake settles back on the same wall.
  await expect.poll(async () => {
    const p = await sample();
    return Math.hypot(p.x - aimed.x, p.y - aimed.y);
  }).toBeLessThan(1);
  await page.screenshot({ path: info.outputPath('active-at-wall.png') });
});
