import { expect, test, type Page } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

async function prepare(page: Page) {
  await openVillage(page, 'tap');
  await page.evaluate(() => {
    const { model: m, scene } = window.__game;
    scene.paused = true;
    m.townhall!.level = 18;
    m.state.troopLevels = { ...m.state.troopLevels, swordsman: 9 };
    m.state.dark = 100000;
    m.state.superBoosts = {};
    m.clearArmy();
    m.addMagicItem('super-potion', 1);
    m.changed();
  });
  await page.locator('.train-add').tap();
  await page.locator('#army-search').fill('Super Barbarian');
}
function balance(page: Page) {
  return page.evaluate(() => {
    const m = window.__game.model;
    return [
      m.state.dark,
      m.magicItemCount('super-potion'),
      m.state.superBoosts?.superbarbarian ?? 0,
    ];
  });
}

test('boost review fits phone and desktop and closing costs nothing', async ({ page }, info) => {
  await prepare(page);
  const open = page.locator('[data-action="boost-super:superbarbarian"]');
  await open.tap();
  const panel = page.locator('[data-panel=super-boost]');
  await expect(panel).toContainText('Boost Barbarian into Super Barbarian for 3 days?');
  await expect(panel.locator('.boost-review')).toHaveAttribute('data-offer', 'both');
  await panel.locator('img').evaluateAll((images) => Promise.all(images.map((i) => i.decode())));
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [844, 390],
    [390, 844],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(panel).toBeInViewport({ ratio: 1 });
    const buttons = panel.locator('button');
    await expect(buttons).toHaveCount(3);
    for (const b of await buttons.all()) {
      await b.tap({ trial: true });
      expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await panel.screenshot({ path: info.outputPath(`boost-${width}.png`) });
  }
  await panel.locator('[data-action="close"]').tap();
  await expect(panel).toBeHidden();
  await expect(page.locator('#army-search')).toHaveValue('Super Barbarian');
  await open.tap();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  expect(await balance(page)).toEqual([100000, 1, 0]);
});

test('changed payment options and changed army counts require another review', async ({
  page,
}, info) => {
  await prepare(page);
  const open = page.locator('[data-action="boost-super:superbarbarian"]');
  const pay = page.locator('[data-action="super-buy:superbarbarian"]');
  await open.tap();
  await page.evaluate(() => {
    window.__game.model.state.dark = 0;
  });
  await pay.tap();
  await expect(pay).toBeHidden();
  expect(await balance(page)).toEqual([0, 1, 0]);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.dark = 100000;
    m.changed();
  });
  await open.tap();
  await pay.tap();
  const paid = await balance(page);
  expect(paid.slice(0, 2)).toEqual([75000, 1]);
  expect(paid[2]).toBeGreaterThan(0);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.army.superbarbarian = 1;
    m.changed();
  });
  await page.locator('[data-action="super-cancel-request:superbarbarian"]').tap();
  const stop = page.locator('[data-panel=super-stop]');
  await expect(stop).toContainText('Remove 1 × Super Barbarian');
  await stop.screenshot({ path: info.outputPath('stop.png') });
  await page.evaluate(() => {
    window.__game.model.state.army.superbarbarian = 2;
  });
  await stop.locator('[data-action="super-cancel-confirm:superbarbarian"]').tap();
  await expect(stop).toBeHidden();
  expect(await balance(page)).toEqual(paid);
  expect(await page.evaluate(() => window.__game.model.state.army.superbarbarian)).toBe(2);
});
