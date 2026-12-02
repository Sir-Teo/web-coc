import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

test.use({ hasTouch: true, isMobile: true });

async function village(page: Page, geared: boolean) {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async geared => {
    const { model, scene } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const mortar = makeBuilding(3, 'mortar', 22, 25, 8);
    if (geared) mortar.geared = true;
    model.state.buildings = [makeBuilding(1, 'townhall', 15, 15, 14),
      makeBuilding(2, 'builder', 13, 22), mortar, makeBuilding(4, 'goldstorage', 19, 19, 15),
      makeBuilding(5, 'goldstorage', 25, 19, 15)];
    model.state.obstacles = [];
    model.state.gold = 6500000;
    model.state.nextId = 6;
    model.changed();
    scene.sync();
  }, geared);
  await page.keyboard.press('b');
  await page.locator('[data-action="select-building:3"]').tap();
}

test('field rings, active barrel, mode controls and the four-Barbarian preview agree', async ({ page }) => {
  await page.setViewportSize({ width: 852, height: 393 });
  await village(page, true);
  const row = page.getByRole('region', { name: 'Selected Mortar' });
  const buttons = row.locator('.cannon-commands button');
  await expect(buttons).toHaveCount(3);
  await expect(buttons.nth(1)).toHaveAccessibleName(/Upgrade Mortar/);
  for (const mode of ['burst', 'normal']) {
    const burst = mode === 'burst';
    const toggle = buttons.nth(2);
    await expect(toggle).toHaveAccessibleName(burst ? 'Burst mode. Switch to Normal' : 'Normal mode. Switch to Burst');
    await expect(toggle).toHaveCSS('background-image', new RegExp('cannon-mode-' + mode));
    const field = await page.evaluate(() => {
      const { scene } = window.__game;
      const rings = (scene.children.list as Phaser.GameObjects.Image[]).filter(o => o.texture?.key === 'mortar-range' && o.visible);
      const pose = scene.children.list.map(o => o.getData('nativeMortar')).find(pose => pose?.id === 3);
      return { mode: pose?.mode, rings: rings.map(o => ({ w: o.displayWidth, h: o.displayHeight, tint: o.tintTopLeft })).sort((a,b) => a.w-b.w) };
    });
    expect(field.mode).toBe(burst ? 'burst' : 'equipped');
    expect(field.rings).toHaveLength(2);
    for (const [i, radius] of [4, 11].entries()) {
      expect(field.rings[i].w).toBeCloseTo(radius * 64 * Math.SQRT2);
      expect(field.rings[i].h).toBeCloseTo(radius * 48 * Math.SQRT2);
    }
    expect(field.rings.map(r => r.tint)).toEqual([0xd73402, 0xffffff]);
    await buttons.first().tap();
    const dialog = page.getByRole('dialog', { name: 'Mortar Level 8' });
    await expect(dialog.getByRole('img', { name: 'Level 8 Mortar in ' + (burst ? 'Burst' : 'Normal') + ' mode against four Barbarians' })).toBeVisible();
    const troops = dialog.locator('.mo-barbarian');
    expect(await troops.evaluateAll(nodes => nodes.map(node => [node.getAttribute('data-tile'), (node as HTMLElement).style.getPropertyValue('--deploy')]))).toEqual([
      ['31,31','0.1s'], ['32,33','0.15s'], ['31,33','0.2s'], ['31,34','0.25s'],
    ]);
    await expect(dialog.locator('.ci-tiles')).toContainText('4–11 Tiles');
    await expect(dialog.locator('.ci-tile')).toHaveCount(burst ? 7 : 5);
    await expect(dialog.locator('.mo-tower')).toHaveAttribute('src', new RegExp('8-' + (burst ? 'burst' : 'equipped') + '.webp$'));
    await dialog.getByRole('button', { name: 'Mortar details' }).tap();
    await expect(dialog.getByRole('row', { name: /Attack speed/ })).toContainText(burst ? '0.5s between shots' : '5s');
    await dialog.getByRole('button', { name:'Close dialog' }).tap();
    await expect(buttons.first()).toBeFocused();
    if (burst) await toggle.tap();
  }
});

test('Gear Up review spends once, starts the Master Builder job and hides the mode switch', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await village(page, false);
  const gear = page.locator('[data-action="gear-up:3"]');
  await gear.tap();
  const review = page.getByRole('dialog', { name: 'Gear Up Building?' });
  await expect(review.getByRole('img', { name: 'Geared level 8 Mortar' })).toHaveAttribute('src', /8-burst\.(png|webp)$/);
  await expect(review).toContainText('14d');
  await review.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(gear).toBeFocused();
  await gear.tap();
  await review.getByRole('button', { name: 'Gear Up Mortar for 6,000,000 gold' }).tap();
  await expect(page.getByRole('button', { name: /Finish Mortar now with gems/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /mode. Switch/ })).toHaveCount(0);
  expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(500000);
});

test('registers the level-three range to the historical field crop', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 1280 });
  await village(page, false);
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    const mortar = model.state.buildings.find(b => b.kind === 'mortar')!;
    mortar.level = 3;
    model.changed();
    scene.sync();
    const rim = (scene.children.list as Phaser.GameObjects.Image[]).find(o => o.texture?.key === 'mortar-range' && o.tintTopLeft === 0xffffff)!;
    scene.setZoom(828 / rim.displayWidth);
    scene.cameras.main.centerOn(rim.x, rim.y);
  });
  await expect(page.getByRole('region', { name: 'Selected Mortar' })).toContainText('Level 3');
  await page.waitForTimeout(400);
  // The published 857 × 646 crop has its field center at (432, 324).
  const crop = await page.screenshot({ path: 'output/playtest/mortar-level-3-field.png',
    clip: { x: 600 - 432, y: 640 - 324, width: 857, height: 646 }, scale: 'css' });
  const { data, info } = await sharp(crop).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const heading = { left: 494, top: 266, right: 370, bottom: 218 };
  let wheelsBottom = 0;
  for (let y = 218; y < 359; y++) for (let x = 370; x < 494; x++) {
    const i = (y * info.width + x) * info.channels;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (y < 266 && r > 190 && g > 180 && b > 145) {
      heading.left = Math.min(heading.left, x);
      heading.right = Math.max(heading.right, x);
      heading.top = Math.min(heading.top, y);
      heading.bottom = Math.max(heading.bottom, y);
    }
    if (y >= 314 && x >= 400 && x < 462 && Math.max(r,g,b) < 92 && Math.max(r,g,b) - Math.min(r,g,b) < 29)
      wheelsBottom = y;
  }
  const original = { left: 390, top: 246, right: 473, bottom: 260 };
  for (const edge of ['left', 'top', 'right', 'bottom'] as const)
    expect(Math.abs(heading[edge] - original[edge]), edge).toBeLessThanOrEqual(4);
  expect(Math.abs(wheelsBottom - 350)).toBeLessThanOrEqual(3);
});
