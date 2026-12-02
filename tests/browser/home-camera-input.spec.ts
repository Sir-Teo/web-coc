import { expect, test } from '@playwright/test';
import { initialSave, makeBuilding } from '../../src/game/model';
import { enableHomeCameraButtons } from './home-camera-buttons';
import returningFrame from '../../reference/hud/returning-home-camera.json' with { type: 'json' };

test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });

test('a returning village receives the Cannon tap and remembers optional camera controls', async ({ page }) => {
  const save = initialSave();
  save.tutorial = true;
  save.obstacles = [];
  save.buildings = [
    makeBuilding(1, 'townhall', 16, 22, 8),
    makeBuilding(2, 'cannon', 24, 24, 7),
    makeBuilding(3, 'builder', 17, 18),
  ];
  save.nextId = 4;
  await page.addInitScript(state => {
    if (!localStorage.getItem('crown-clan-save-v1'))
      localStorage.setItem('crown-clan-save-v1', JSON.stringify(state));
  }, save);
  await page.goto('/?lazyart');
  const loading = page.locator('#loading');
  await expect(loading).toBeHidden({ timeout: 45000 });
  const controls = page.getByRole('group', { name: 'Village camera' });
  await expect(controls).toHaveCount(0);
  await expect(page.locator('.collect-btn')).toBeHidden();
  // Fixed CSS point on the roof of the saved Cannon, on the previous Center button.
  const field = { x: 248, y: 426 };
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, field)).toBe('CANVAS');
  await page.touchscreen.tap(field.x, field.y);
  await expect(page.locator('.cannon-command-info')).toBeVisible();
  await page.keyboard.press('Escape');

  const zoom = () => page.evaluate(() => window.__game.scene.viewZoom);
  const initialZoom = await zoom();
  await page.keyboard.press('=');
  await expect.poll(zoom).toBeGreaterThan(initialZoom);
  await enableHomeCameraButtons(page);
  await page.getByRole('button', { name: 'Center village' }).tap();
  await expect.poll(zoom).toBeCloseTo(initialZoom);
  await page.reload();
  await expect(loading).toBeHidden({ timeout: 45000 });
  await expect(controls).toBeVisible();
  await page.getByRole('button', { name: 'Settings', exact: true }).tap();
  const toggle = page.getByRole('switch', { name: 'Village camera buttons' });
  await expect(toggle).toBeChecked();
  await toggle.tap();
  await expect(toggle).not.toBeChecked();
  await page.keyboard.press('Escape');
  await expect(controls).toHaveCount(0);
  await page.getByRole('button', { name: 'Edit village layout' }).tap();
  await expect(controls).toBeVisible();
  await page.getByRole('button', { name: 'Zoom out' }).tap();
  await expect.poll(zoom).toBeLessThan(initialZoom);
  await page.locator('[data-action="edit-done"]').tap();
  await page.reload();
  await expect(loading).toBeHidden({ timeout: 45000 });
  await expect(controls).toHaveCount(0);
  await page.touchscreen.tap(field.x, field.y);
  await expect(page.locator('.cannon-title')).toHaveText('Cannon (Level 7)');
});

test('the Classic landscape wall spacing is reachable from Home by touch', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Multi-touch injection uses Chromium CDP.');
  await page.setViewportSize({ width: 956, height: 440 });
  const save = initialSave();
  save.tutorial = true;
  await page.addInitScript(state => localStorage.setItem('crown-clan-save-v1', JSON.stringify(state)), save);
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  const widthOfTile = () => page.evaluate(() => {
    const { scene } = window.__game;
    return scene.screenFor(21, 20).x - scene.screenFor(20, 21).x;
  });
  const originalSpacing = returningFrame.tileWidth;
  expect(await widthOfTile()).toBeGreaterThan(originalSpacing);
  const touch = await context.newCDPSession(page);
  const fingers = (apart: number) => [{ x: 478 - apart, y: 200, id: 1 }, { x: 478 + apart, y: 200, id: 2 }];
  for (let i = 0; i < 2; i++) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(100) });
    for (const distance of [80, 60, 30])
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(distance) });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  // Compare projected ground coordinates on the displayed canvas to the original wall spacing.
  await expect.poll(widthOfTile).toBeCloseTo(originalSpacing, 1);
  const hall = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const building = model.buildings.find(b => b.kind === 'townhall')!;
    return scene.screenFor(building.x + 2, building.y + 2);
  });
  await page.touchscreen.tap(hall.x, hall.y - 3);
  await expect(page.locator('.building-context h2')).toHaveText('Town Hall');
});

test('the Classic field beside Battle Log stays playable and village shortcuts survive a reload', async ({ page }) => {
  await page.setViewportSize({ width: 956, height: 440 });
  const save = initialSave();
  save.tutorial = true;
  await page.addInitScript(state => {
    if (!localStorage.getItem('crown-clan-save-v1')) localStorage.setItem('crown-clan-save-v1', JSON.stringify(state));
  }, save);
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  const activities = page.getByRole('navigation', { name: 'Village activities' });
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  const shortcuts = page.getByRole('switch', { name: 'Village shortcuts' });
  const controls = activities.getByRole('button');
  await expect(controls).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Current army roster' })).toHaveCount(0);
  expect(await page.evaluate(() => document.elementFromPoint(137, 327)?.tagName)).toBe('CANVAS');
  await page.locator('.train-add').tap();
  await expect(page.getByRole('dialog', { name: 'Army', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  for (const x of [137, 193])
    expect(await page.evaluate(x => document.elementFromPoint(x, 102)?.tagName, x)).toBe('CANVAS');
  await page.locator('.attack-btn').tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('button', {name:/Find a Match for/})).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('.level-shield').tap();
  await expect(page.locator('.starter-card')).toBeVisible();
  await page.keyboard.press('Escape');
  await settings.tap();
  await shortcuts.tap();
  await page.keyboard.press('Escape');
  await expect(controls).toHaveCount(3);
  await page.getByRole('button', { name: 'Current army roster' }).tap();
  await expect(page.locator('.home-army .army-tray')).toBeVisible();
  await page.reload();
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await expect(controls).toHaveCount(3);
  await activities.getByRole('button', { name: 'Campaign map' }).tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  const awards = activities.getByRole('button', { name: /Achievements/ });
  await awards.tap();
  await expect(page.locator('.starter-card')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(awards).toBeFocused();
  await settings.tap();
  await shortcuts.tap();
  await page.keyboard.press('Escape');
  await expect(controls).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Current army roster' })).toHaveCount(0);
});
