import { expect, type Page } from '@playwright/test';

/** Exercise normal placement and wait for the actual five-second build. */
export async function buildOpeningCannon(page: Page, reload = false) {
  const banner = page.locator('.coach-banner');
  await expect(banner).toContainText('Build a Cannon');
  const gold = await page.evaluate(() => window.__game.model.state.gold);
  await banner.locator('.coach-cannon').click();
  const point = await page.evaluate(() => {
    const { model, scene, game } = window.__game;
    for (let x = 2; x < 41; x++)
      for (let y = 2; y < 41; y++) {
        if (!model.canPlace('cannon', x, y)) continue;
        const p = scene.screenFor(x + 0.5, y + 0.5);
        if (p.y > innerHeight * 0.22 && p.y < innerHeight * 0.72 &&
            document.elementFromPoint(p.x, p.y) === game.canvas) return p;
      }
    throw Error('No visible Cannon tile');
  });
  await page.mouse.click(point.x, point.y);
  await expect(banner).toContainText('Construction in progress');
  expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(gold - 250);
  if (reload) {
    await page.reload();
    await page.waitForFunction(() => window.__game?.scene.artSettled);
  }
  await expect(banner.locator('.coach-watch')).toBeVisible({ timeout: 12000 });
  expect(await page.evaluate(() => window.__game.model.countOf('cannon'))).toBe(1);
}

/** Existing five-step villages have no mission marker and retain their old progression. */
export async function resumeOriginalCoach(page: Page) {
  await page.evaluate(async () => {
    const { initialSave } = await import('/src/game/model.ts');
    const { model, scene, hud } = window.__game;
    model.state = initialSave();
    model.changed();
    scene.sync();
    hud.render();
  });
}
