import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
import { expect, test, type Page } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true });

for (const { index, width, height } of [
  { index: 0, width: 390, height: 844 },
  { index: 1, width: 568, height: 320 },
]) {
  test(`campaign deployment follows the drawn fractional edge on stage ${index + 1}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/?lazyart');
    await page.locator('#loading').waitFor({ state: 'detached' });
    await page.locator('[data-action="skip-tutorial"]').tap();
    await openCampaignList(page, 'tap');
    await page.locator(`[data-action="attack:${index}"]`).tap();
    await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
    await page.locator('[data-action="troop:swordsman"]').tap();

    const probe = await boundaryPoints(page);
    // Keep the next touches inside a single rapid-tap window even on a slow runner.
    await page.evaluate(() => {
      const now = performance.now();
      Object.defineProperty(performance, 'now', { value: () => now, configurable: true });
      const { scene } = window.__game;
      scene.paused = true;
      const pick = scene.pickBuilding.bind(scene);
      window.pickCalls = 0;
      scene.pickBuilding = (...args) => {
        window.pickCalls++;
        return pick(...args);
      };
    });
    await page.touchscreen.tap(probe.blocked.x, probe.blocked.y);
    expect(await page.evaluate(() => window.__game.model.battle.units.length)).toBe(0);
    await page.touchscreen.tap(probe.allowed.x, probe.allowed.y);
    await expect.poll(() => page.evaluate(() => window.__game.model.battle.units.length)).toBe(1);
    // A rejected tap cannot trigger a burst on the next legal tap.
    await page.touchscreen.tap(probe.blocked.x, probe.blocked.y);
    await page.touchscreen.tap(probe.allowed.x, probe.allowed.y);
    expect(await page.evaluate(() => window.__game.model.battle.units.length)).toBe(2);
    // Only the two blocked points can require a building inspection.
    expect(await page.evaluate(() => window.pickCalls)).toBe(2);
  });
}

async function boundaryPoints(page: Page) {
  return page.evaluate(async () => {
    const { iso } = await import('/src/game/scene.ts');
    const { model, scene } = window.__game;
    for (const building of model.battle.buildings) {
      if (building.kind === 'wall') continue;
      const y = building.y + 0.25;
      const x = building.x - 1.5;
      if (!model.deployBlocked(x + 0.25, y) || model.deployBlocked(x - 0.25, y)) continue;
      const edges = scene.battleBoundary();
      const line = edges.find(
        ([left, top, right, bottom]) => left === right && top < y && bottom > y && left === x,
      );
      if (!line) continue;
      scene.setZoom(1.5);
      const p = iso(x, y);
      scene.cameras.main.centerOn(p.x, p.y + (innerWidth > innerHeight ? 54 : -90));
      const blocked = scene.screenFor(x + 0.25, y);
      const allowed = scene.screenFor(x - 0.25, y);
      if (
        [blocked, allowed].every((p) => document.elementFromPoint(p.x, p.y) === scene.game.canvas)
      )
        return { blocked, allowed };
    }
    throw Error('No exposed half-tile edge matches placement legality');
  });
}

test('a blocked hold warns once, slides onto grass and stops on release', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Uses Chromium touch injection');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?lazyart');
  await page.locator('#loading').waitFor({ state: 'detached' });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await openCampaignList(page, 'tap');
  await page.locator('[data-action="attack:0"]').tap();
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await page.locator('[data-action="troop:swordsman"]').tap();
  const { blocked, allowed } = await boundaryPoints(page);
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    const toast = model.onToast;
    window.boundaryLog = { errors: 0, sounds: 0 };
    model.onToast = (text, step) => {
      if (text === 'You cannot deploy troops on the red area!') window.boundaryLog.errors++;
      toast(text, step);
    };
    scene.audio.playInvalid = () => window.boundaryLog.sounds++;
  });
  const cdp = await page.context().newCDPSession(page);
  const read = () =>
    page.evaluate(() => ({
      ...window.boundaryLog,
      units: window.__game.model.battle.units.length,
      started: window.__game.model.battle.started,
    }));
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ id: 1, ...blocked }],
  });
  await expect.poll(read).toEqual({ errors: 1, sounds: 1, units: 0, started: false });
  await page.waitForTimeout(550);
  expect(await read()).toEqual({ errors: 1, sounds: 1, units: 0, started: false });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ id: 1, ...allowed }],
  });
  await expect.poll(async () => (await read()).units).toBeGreaterThan(0);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const after = await read();
  expect(after).toMatchObject({ errors: 1, sounds: 1, started: true });
  await page.waitForTimeout(350);
  expect(await read()).toEqual(after);
});
