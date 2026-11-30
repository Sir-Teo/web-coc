import { expect, test } from '@playwright/test';
import shopReference from '../../reference/hud/opening-shop.json' with { type: 'json' };
import { playOpeningDialogue } from './opening-dialogue';

for (const viewport of [
  { width: 844, height: 390 },
  { width: 390, height: 844 },
]) {
  test.describe('opening at ' + viewport.width, () => {
    test.use({ viewport, isMobile: true, hasTouch: true });
    test('place a Cannon, defend Home and deploy the three Wizards in Payback', async ({
      page,
    }) => {
      test.setTimeout(150000);
      await page.goto('/?lazyart');
      await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
      await playOpeningDialogue(page);
      const speech = page.locator('.opening-speech');
      await expect(speech).toContainText('set up a Cannon');
      const bubble = (await speech.boundingBox())!;
      const shop = (await page.locator('.shop-btn').boundingBox())!;
      expect(shop.y >= bubble.y + bubble.height || shop.x >= bubble.x + bubble.width).toBe(true);
      await page.screenshot({ path: 'output/playtest/starting-home-' + viewport.width + '.png' });
      await page.locator('.shop-btn').tap();
      const shopScreen = page.getByRole('dialog', { name: 'Shop' });
      const cannonCard = shopScreen.locator('[data-kind="cannon"]');
      await expect(shopScreen.locator('.shop-tile h3')).toHaveText([
        'Dark Elixir Drill', 'Dark Elixir Storage', 'Cannon', 'Archer Tower', 'Wall',
      ]);
      await expect(shopScreen.locator('.shop-buy:enabled')).toHaveCount(1);
      await expect(cannonCard.locator('.shop-built')).toContainText('0/1');
      await expect(cannonCard.locator('.shop-time')).toHaveText('5s');
      await expect(shopScreen.locator('.shop-balances b')).toHaveText(['750', '750', '250']);
      const card = (await cannonCard.boundingBox())!;
      expect(Math.abs(card.x + card.width / 2 - viewport.width / 2)).toBeLessThan(2);
      await shopScreen.getByRole('button', { name: 'About Cannon' }).tap();
      await expect(cannonCard.locator('.shop-item-description')).toBeVisible();
      await shopScreen.getByRole('button', { name: 'Back to Cannon' }).tap();
      await shopScreen.locator('[data-action="build:cannon"]').tap();
      await page.getByRole('button', { name: 'Cancel placement' }).tap();
      expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(750);
      await page.locator('.shop-btn').tap();
      await page.locator('[data-action="build:cannon"]').tap();
      await expect(page.locator('.placement-banner')).toContainText('protect the Town Hall');
      const confirm = page.getByRole('button', { name: 'Confirm placement' });
      await expect(confirm).toBeEnabled();
      const ground = (clear: boolean) => page.evaluate((clear) => {
        const { model, scene, game } = window.__game;
        const hall = model.townhall!;
        const choices = [];
        for (let y = 3; y < 43; y++)
          for (let x = 3; x < 43; x++) {
            const point = scene.screenFor(x + 1.5, y + 1.5);
            if (model.canPlace('cannon', x, y) === clear &&
                document.elementFromPoint(point.x, point.y) === game.canvas)
              choices.push({ point, tile: { x, y }, distance: Math.hypot(x - hall.x, y - hall.y) });
          }
        return choices.sort((a, b) => a.distance - b.distance)[0];
      }, clear);
      const blocked = await ground(false);
      await page.touchscreen.tap(blocked.point.x, blocked.point.y);
      await expect(confirm).toBeDisabled();
      expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(750);
      const clear = await ground(true);
      await page.touchscreen.tap(clear.point.x, clear.point.y);
      await expect(confirm).toBeEnabled();
      expect(await page.evaluate(() => window.__game.model.openingPlacementPreview)).toEqual(clear.tile);
      expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(750);
      await confirm.tap();
      expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(500);
      await expect(speech).toContainText('spend some Gems');
      await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled();
      await expect(page.locator('.resource-bar.gems')).toBeVisible();
      const guide = (await speech.boundingBox())!;
      await page.touchscreen.tap(guide.x + guide.width / 2, guide.y + guide.height / 2);
      expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(250);
      await page.getByRole('button', { name: 'Finish Now, 1 gem' }).tap();
      expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(249);
      await expect(speech).toContainText('Bring it on!');
      const camera = () => page.evaluate(() => {
        const s = window.__game.scene;
        return [s.screenFor(26, 27).x, s.screenFor(26, 27).y, s.cameras.main.zoom];
      });
      const beforeAttack = await camera();
      await page.getByRole('button', { name: 'Bring it on!' }).tap();
      await expect(page.getByRole('region', { name: 'Goblin raid' })).toContainText(
        'Goblins attacking',
      );
      await expect
        .poll(() => page.evaluate(() => window.__game.model.battle?.units.length ?? 0))
        .toBeGreaterThan(0);
      const duringAttack = await camera();
      duringAttack.forEach((value, i) => expect(Math.abs(value - beforeAttack[i])).toBeLessThan(2));
      await expect(page.locator('.cloud-veil')).toBeHidden();
      await page.screenshot({ path: 'output/playtest/cannon-defense-' + viewport.width + '.png' });
      await page.evaluate(() => {
        const m = window.__game.model;
        for (let i = 0; i < 3800 && m.openingDefense; i++) m.step(0.05);
      });
      await expect(speech).toContainText('Thanks Chief!');
      await page.reload();
      await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
      await expect(speech).toContainText('Thanks Chief!');
      expect(await page.evaluate(() => window.__game.model.state.army.wizard)).toBe(3);
      await speech.tap();
      await expect(speech).toContainText('Buildings repair themselves');
      await speech.tap();
      await speech.getByRole('button', { name: 'Attack!' }).tap();
      const troop = page.locator('[data-action="troop:wizard"]');
      await expect(troop.locator('.troop-count')).toHaveText('x3');
      await page.waitForFunction(() => !window.__game.scene.battleArtPending());
      await troop.tap();
      const drop = await page.evaluate(() => {
        const { model, scene, game } = window.__game;
        const cannon = model.battle!.buildings.find((b) => b.kind === 'cannon')!;
        const choices = [];
        for (let y = 1.25; y < 47; y++)
          for (let x = 1.25; x < 47; x++) {
            if (
              [
                [0, 0],
                [0.6, 0],
                [-0.6, 0],
                [0, 0.6],
                [0, -0.6],
              ].some(([dx, dy]) => model.deployBlocked(x + dx, y + dy))
            )
              continue;
            const p = scene.screenFor(x, y);
            if (document.elementFromPoint(p.x, p.y) === game.canvas)
              choices.push({ p, distance: Math.hypot(x - (cannon.x + 1.5), y - (cannon.y + 1.5)) });
          }
        return choices.sort((a, b) => a.distance - b.distance)[0].p;
      });
      for (let i = 0; i < 3; i++) await page.touchscreen.tap(drop.x, drop.y);
      await expect(troop.locator('.troop-count')).toHaveText('x0');
      await page.screenshot({ path: 'output/playtest/payback-wizards-' + viewport.width + '.png' });
      await page.evaluate(() => {
        const m = window.__game.model;
        for (let i = 0; i < 3800 && !m.battle!.finished; i++) m.step(0.05);
      });
      await expect(page.locator('.result-modal')).toBeVisible();
      await page.getByRole('button', { name: 'Return Home' }).tap();
      const settled = await page.evaluate(() => {
        const m = window.__game.model;
        return {
          mission: m.state.openingMission,
          stars: m.state.nativeCampaign?.stars[0],
          raids: m.state.stats.raids,
        };
      });
      expect(settled.mission).toBe('builderWelcome');
      expect(settled.stars).toBeGreaterThan(0);
      expect(settled.raids).toBe(1);
    });
  });
}

// Read edges from the published Shop frame after removing its emulator chrome.
test('the opening Shop aligns its main regions with the landscape Cannon reference', async ({ page }) => {
  const [width, height] = shopReference.comparisonSize;
  await page.setViewportSize({ width, height });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await playOpeningDialogue(page);
  await page.locator('.shop-btn').click();
  const shop = page.getByRole('dialog', { name: 'Shop' });
  const cannon = (await shop.locator('[data-kind="cannon"]').boundingBox())!;
  const measured = [cannon.x, cannon.y, cannon.width, cannon.height];
  shopReference.bounds.cannonXYWH.forEach((edge, i) => {
    expect(Math.abs(measured[i] - edge)).toBeLessThanOrEqual(3);
  });
  for (const [selector, edge] of [
    ['.shop-ribbon', shopReference.bounds.ribbonTop],
    ['.shop-strip', shopReference.bounds.catalogueTop],
    ['.shop-balances', shopReference.bounds.balancesTop],
  ] as const) {
    const rect = (await shop.locator(selector).boundingBox())!;
    expect(Math.abs(rect.y - edge)).toBeLessThanOrEqual(3);
  }
  await expect(shop.getByRole('tab', { name: 'Defenses' })).toHaveAttribute('aria-selected', 'true');
  await expect(shop.getByRole('button', { name: 'About Wall' })).toBeEnabled();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => {
    const card = (await shop.locator('[data-kind="cannon"]').boundingBox())!;
    return Math.round(card.x + card.width / 2);
  }).toBe(195);
  await page.keyboard.press('Escape');
  await expect(shop).toBeHidden();
  await expect(page.locator('.shop-btn')).toBeFocused();
});
