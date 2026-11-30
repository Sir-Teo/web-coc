import { expect, test } from '@playwright/test';
import frame from '../../reference/hud/opening-home-camera.json' with { type: 'json' };

test.use({ viewport: { width: 1280, height: 720 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

test('the first village, adviser and touch-to-continue match the published welcome frame', async ({ page }) => {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  const next = page.getByRole('button', { name: /Continue: Welcome Chief!/ });
  await expect(next).toBeVisible();

  const mineIcon = await page.evaluate(() => {
    const { scene, model } = window.__game;
    const mine = model.buildings.find(b => b.kind === 'goldmine')!;
    const icon = scene.bubbles.get(mine.id)!;
    const sprite = scene.sprites.get(mine.id)!;
    return { frame: Number(icon.frame.name), width: icon.displayWidth * scene.viewZoom,
      aboveGround: (sprite.y - icon.y) * scene.viewZoom, wholeGold: Math.floor(mine.stored) };
  });
  expect(mineIcon.frame).toBe(0);
  expect(mineIcon.width).toBeCloseTo(frame.tileWidth, 1);
  expect(mineIcon.aboveGround).toBeGreaterThanOrEqual(frame.mineIconPivotAboveGround - 1);
  expect(mineIcon.aboveGround).toBeLessThan(frame.mineIconPivotAboveGround + 6);
  // The normal game clock can add one unit on slow runners.
  expect(mineIcon.wholeGold).toBeGreaterThanOrEqual(579);

  const centers = await page.evaluate(() => {
    const { scene, model } = window.__game;
    const footprint = (kind: 'townhall' | 'goldmine' | 'builder', size: number) => {
      const building = model.buildings.find(b => b.kind === kind)!;
      return scene.screenFor(building.x + size / 2, building.y + size / 2);
    };
    return { townhall: footprint('townhall', 4), goldmine: footprint('goldmine', 3), builder: footprint('builder', 2) };
  });
  for (const key of ['townhall', 'goldmine', 'builder'] as const) {
    const [x, y] = frame.groundCenters[key];
    expect(Math.hypot(centers[key].x - x, centers[key].y - y)).toBeLessThan(3);
  }
  const bubble = (await next.locator('.opening-speech').boundingBox())!;
  [bubble.x, bubble.y, bubble.width, bubble.height].forEach((v, i) =>
    expect(Math.abs(v - frame.speechXYWH[i])).toBeLessThan(2));
  expect(Math.abs((await page.locator('.opening-dialogue img').boundingBox())!.y - frame.guideTop)).toBeLessThan(2);
  const wallet = page.getByRole('group', { name: 'Village resources' });
  await expect(wallet.locator('[data-resource="gold"]')).toBeVisible();
  await expect(wallet.locator('[data-resource="elixir"]')).toBeVisible();
  await expect(wallet.locator('[data-resource="gems"]')).toBeVisible();
  await expect(wallet.getByRole('button')).toHaveCount(0);
  const gold = (await wallet.locator('[data-resource="gold"]').boundingBox())!;
  await page.touchscreen.tap(gold.x + gold.width / 2, gold.y + gold.height / 2);
  await expect(page.locator('[data-action="opening-next"]')).toContainText('This is our new Village!');
  await page.touchscreen.tap(1050, 340);
  await expect(page.locator('.opening-dialogue.enemy')).toContainText('Another puny human!');
  await page.keyboard.press('Enter');
  await expect(page.locator('.opening-shop')).toContainText('set up a Cannon');
  await expect(page.locator('[data-action="opening-next"]')).toHaveCount(0);
  await expect(wallet.locator('[data-resource="gold"]')).toBeVisible();
  const pointer = await page.locator('.shop-btn').evaluate(el => getComputedStyle(el, '::after').backgroundImage);
  expect(pointer).toContain('place-pointer.webp');
  await page.touchscreen.tap(1050, 340);
  await expect(page.locator('.opening-cannon-shop')).toBeVisible();
  await page.locator('.shop-btn').tap();
  await expect(page.locator('[data-action="build:cannon"]')).toBeVisible();
});

test('rotating an untouched first greeting restores the landscape frame', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?lazyart');
  await expect(page.locator('.opening-dialogue')).toBeVisible({ timeout: 45000 });
  await page.setViewportSize({ width: 844, height: 390 });
  const [refW, refH] = frame.gameViewport;
  const [x, y] = frame.groundCenters.townhall;
  await expect.poll(() => page.evaluate(() => {
    const { x, y } = window.__game.scene.screenFor(26, 25);
    return [Math.round(x), Math.round(y)];
  })).toEqual([Math.round(422 + (x - refW / 2) * 390 / refH), Math.round(y * 390 / refH)]);
  await page.touchscreen.tap(805, 248);
  await expect(page.locator('.opening-dialogue')).toContainText('This is our new Village!');
});
