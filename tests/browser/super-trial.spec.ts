import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ hasTouch: true, reducedMotion: 'reduce', viewport: { width: 844, height: 390 } });
test('a locked Super Troop can be tried, deployed and retried without purchasing a boost', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await openVillage(page, 'tap');
  const stock = () =>
    page.evaluate(() => {
      const {
        army,
        spells,
        gems,
        gold,
        elixir,
        dark,
        trophies,
        nativeCampaign,
        raidLog,
        superBoosts,
        nextId,
      } = window.__game.model.state;
      return {
        army,
        spells,
        gems,
        gold,
        elixir,
        dark,
        trophies,
        nativeCampaign,
        raidLog,
        superBoosts,
        nextId,
      };
    });
  const before = await stock();
  await page.locator('.train-add').tap();
  await page.locator('#army-search').fill('Super Barbarian');
  const tile = page.locator('[data-action="troop-info:superbarbarian"]');
  await tile.tap();
  const start = page.getByRole('button', { name: 'Try Super Barbarian', exact: true });
  await expect(start).toBeInViewport();
  await page.screenshot({ path: info.outputPath('details.png') });
  await start.tap();
  const title = page.locator('.battle-enemy');
  await expect(title).toContainText('PLAYGROUND');
  await expect(title).toContainText('Super Barbarian');
  await expect(page.locator('[data-action="troop:superbarbarian"]')).toContainText('56');
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await expect(page.locator('.prep-banner')).not.toContainText('Loading village art');
  await page.screenshot({ path: info.outputPath('scout.png') });
  const point = await page.evaluate(() => {
    const { scene, game, model } = window.__game;
    for (let y = 1.5; y < 46; y++)
      for (let x = 1.5; x < 46; x++) {
        const p = scene.screenFor(x, y);
        if (
          !model.deployBlocked(x, y) &&
          p.x > 10 &&
          p.x < innerWidth - 10 &&
          p.y > innerHeight * 0.32 &&
          p.y < innerHeight * 0.6 &&
          document.elementFromPoint(p.x, p.y) === game.canvas
        )
          return { x: p.x, y: p.y };
      }
    throw new Error('No deployment point');
  });
  await page.touchscreen.tap(point.x, point.y);
  await expect(page.locator('[data-action="troop:superbarbarian"]')).toContainText('55');
  await page.locator('[data-action="spell:jump"]').tap();
  await page.touchscreen.tap(point.x, point.y);
  await expect.poll(() => page.evaluate(() => window.__game.model.battle?.spells.jump)).toBe(2);
  await page.locator('[data-action="surrender"]').tap();
  await page.locator('[data-action="end"]').tap();
  await expect(page.locator('[data-result-mode="trial"]')).toBeVisible();
  await page.locator('.result-actions button').evaluateAll(async (buttons) => {
    await Promise.all(
      buttons.map(async (button) => {
        const image = new Image();
        image.src = getComputedStyle(button).backgroundImage.slice(5, -2);
        await image.decode();
      }),
    );
  });
  await page.screenshot({ path: info.outputPath('result.png') });
  await page.locator('[data-action="raid-again"]').tap();
  await expect(page.locator('[data-action="troop:superbarbarian"]')).toContainText('56');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#battle-exit')).toBeInViewport();
  await page.screenshot({ path: info.outputPath('retry.png') });
  await page.locator('#battle-exit').tap();
  await expect(start).toBeFocused();
  await page.locator('[data-panel=troop-info] [data-action=close]').tap();
  await expect(tile).toBeFocused();
  await expect(page.locator('#army-search')).toHaveValue('Super Barbarian');
  expect(await stock()).toEqual(before);
  expect(errors).toEqual([]);
});
