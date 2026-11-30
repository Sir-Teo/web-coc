import { expect, test } from '@playwright/test';
import construction from '../../reference/hud/opening-construction.json' with { type: 'json' };
import frame from '../../reference/hud/opening-placement.json' with { type: 'json' };
import { playOpeningDialogue } from './opening-dialogue';

test.use({ viewport: { width: frame.size[0], height: frame.size[1] }, isMobile: true, hasTouch: true });

test('the Cannon opens on the measured tile and follows a touch drag until confirmed', async ({ page, browserName }) => {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await playOpeningDialogue(page);
  await page.locator('.shop-btn').tap();
  await page.locator('[data-action="build:cannon"]').tap();
  const confirm = page.getByRole('button', { name: 'Confirm placement' });
  const cancel = page.getByRole('button', { name: 'Cancel placement' });
  await expect(confirm).toBeEnabled();
  const within = (actual: number, expected: number) =>
    expect(Math.abs(actual - expected)).toBeLessThanOrEqual(3);
  for (const [control, center] of [[cancel, frame.cancelCenter], [confirm, frame.confirmCenter]] as const) {
    const box = (await control.boundingBox())!;
    within(box.x + box.width / 2, center[0]);
    within(box.y + box.height / 2, center[1]);
  }
  const bubble = (await page.locator('.placement-speech').boundingBox())!;
  [bubble.x, bubble.y, bubble.width, bubble.height].forEach((value, i) => within(value, frame.balloonXYWH[i]));
  const { from, to, width } = await page.evaluate(() => {
    const { scene, model } = window.__game;
    const { x, y } = model.openingPlacementPreview!;
    return {
      from: scene.screenFor(x + 1.5, y + 1.5),
      to: scene.screenFor(x + 3.5, y - .5),
      width: scene.screenFor(x + 3, y).x - scene.screenFor(x, y + 3).x,
    };
  });
  within(from.x, frame.footprintCenter[0]);
  within(from.y, frame.footprintCenter[1]);
  within(width, frame.footprintWidth);
  if (browserName === 'chromium') {
    const session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...from, id: 1 }] });
    for (let step = 1; step <= 8; step++)
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{
        x: from.x + (to.x - from.x) * step / 8, y: from.y + (to.y - from.y) * step / 8, id: 1,
      }] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const [sx, sy] = frame.suggestedTile;
    await expect.poll(() => page.evaluate(() => window.__game.model.openingPlacementPreview)).toEqual({ x: sx + 2, y: sy - 2 });
    expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(750);
  }
  await cancel.tap();
  await expect(page.locator('.opening-speech')).toContainText('set up a Cannon');
  await page.locator('.shop-btn').tap();
  await page.locator('[data-action="build:cannon"]').tap();
  await confirm.tap();
  await expect(page.locator('.opening-speech')).toContainText('spend some Gems');
  expect(await page.evaluate(() => {
    const m = window.__game.model;
    const cannon = m.state.buildings.find(b => b.kind === 'cannon')!;
    return [cannon.x, cannon.y, m.state.gold, m.countOf('cannon')];
  })).toEqual([...frame.suggestedTile, 500, 1]);
});

test('the no-button adviser and building actions stay separate until construction finishes naturally', async ({ page }) => {
  await page.setViewportSize({ width: 1250, height: 938 });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await playOpeningDialogue(page);
  await page.locator('.shop-btn').tap();
  await page.locator('[data-action="build:cannon"]').tap();
  await page.getByRole('button', { name: 'Confirm placement' }).tap();
  const actions = page.getByRole('group', { name: 'Cannon (Level 1)' });
  const speech = page.locator('.opening-construction .opening-speech');
  const finish = actions.getByRole('button', { name: 'Finish Now, 1 gem' });
  const cancel = actions.getByRole('button', { name: 'Cancel' });
  await expect(finish).toBeVisible();
  await expect(cancel).toBeDisabled();
  for (const [control, center] of [[cancel, construction.cancelCenter], [finish, construction.finishCenter]] as const) {
    const rect = (await control.boundingBox())!;
    expect(Math.abs(rect.x + rect.width / 2 - center[0])).toBeLessThanOrEqual(4);
    expect(Math.abs(rect.y + rect.height / 2 - center[1])).toBeLessThanOrEqual(4);
  }
  const balloon = (await speech.boundingBox())!;
  [balloon.x, balloon.y, balloon.width, balloon.height].forEach((value, i) =>
    expect(Math.abs(value - construction.speechXYWH[i])).toBeLessThanOrEqual(4));
  await page.touchscreen.tap(balloon.x + balloon.width / 2, balloon.y + balloon.height / 2);
  const builderVisible = () => page.evaluate(() => window.__game.scene.children.list.some(child =>
    'texture' in child && (child as Phaser.GameObjects.Image).texture?.key === 'opening-builder' &&
    (child as Phaser.GameObjects.Image).visible));
  await expect.poll(builderVisible).toBe(true);
  await page.screenshot({ path: 'output/playtest/first-cannon-construction.png' });
  await expect(page.getByRole('button', { name: 'Bring it on!' })).toBeVisible({ timeout: 10000 });
  await expect.poll(builderVisible).toBe(false);
  await page.screenshot({ path: 'output/playtest/first-cannon-challenge.png' });
  expect(await page.evaluate(() => {
    const m = window.__game.model;
    return [m.state.gems, m.state.gold, m.busy];
  })).toEqual([250, 500, 0]);
});
