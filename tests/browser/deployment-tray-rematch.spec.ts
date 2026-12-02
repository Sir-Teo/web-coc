import { openSinglePlayer } from '../../scripts/open-single-player.mjs';
import { expect, test } from '@playwright/test';
import { makeBuilding } from '../../src/game/model';
import { wizardTowerVillage } from '../fixtures/wizard-tower-battle';

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  // Firefox uses the resized touch viewport directly. Its mobile viewport
  // emulation can stall a resize before the game has started.
  isMobile: async ({ browserName }, use) => { await use(browserName !== 'firefox'); },
});

test('a selected spell stays visible after rotation and a Practice rematch resets the tray', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  const save = wizardTowerVillage();
  save.buildings.push(makeBuilding(7, 'spellfactory', 9, 9, 3));
  // The compact native row fits eleven stacks on this phone. Carry enough
  // distinct TH8 units that the last spell actually starts offscreen.
  save.buildings.push(makeBuilding(8, 'camp', 9, 20, 6), makeBuilding(9, 'darkbarracks', 9, 26, 2));
  save.nextId = 10;
  Object.assign(save.army, {
    swordsman: 1,
    archer: 1,
    giant: 1,
    goblin: 1,
    wallbreaker: 1,
    balloon: 1,
    wizard: 1,
    healer: 1,
    dragon: 1,
    minion: 1,
    hogrider: 1,
  });
  Object.assign(save.spells, { lightning: 1, heal: 1, rage: 1 });
  save.settings.sound = false;
  await page.addInitScript(
    (json) => localStorage.setItem('crown-clan-save-v1', json),
    JSON.stringify(save),
  );
  await page.goto('/');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  const tap = (action: string) => page.locator(`[data-action="${action}"]`).tap();
  await openSinglePlayer(page, 'tap');
  await tap('practice');
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  const tray = page.locator('.deploy-tray .army-tray');
  const rage = tray.locator('[data-action="spell:rage"]');
  const offset = () => tray.evaluate((el) => el.scrollLeft);
  await tap('spell:rage');
  await expect.poll(offset).toBeGreaterThan(30);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(rage).toHaveClass(/\bselected\b/);
  await expect(rage).toBeInViewport({ ratio: 1 });
  const point = await page.evaluate(async () => {
    const { scene, game, model } = window.__game;
    const { battleMapSize } = await import('/src/game/grid.ts');
    const size = battleMapSize(model.battle);
    scene.paused = true;
    for (let x = 0; x < size; x++) {
      for (let y = 0; y < size; y++) {
        const p = scene.screenFor(x + 0.5, y + 0.5);
        if (
          p.x >= 8 && p.x <= innerWidth - 8 &&
          p.y > innerHeight * 0.3 &&
          p.y < innerHeight * 0.55 &&
          document.elementFromPoint(p.x, p.y) === game.canvas
        )
          return p;
      }
    }
    throw Error('No visible cast point');
  });
  await page.touchscreen.tap(point.x, point.y);
  await expect(rage).toBeDisabled();
  const scrolled = await offset();
  expect(scrolled).toBeGreaterThan(30);
  await page.evaluate(async () => {
    window.__game.model.changed();
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  });
  expect(await offset()).toBe(scrolled);
  await tap('surrender');
  await tap('end');
  await tap('raid-again');
  await expect(rage).toBeEnabled();
  await expect.poll(offset).toBe(0);
  await expect(tray.locator('[data-action="troop:swordsman"]')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.__game.model.battle!.started)).toBe(false);
});
