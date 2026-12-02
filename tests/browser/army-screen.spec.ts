import { toggleHomeRoster } from './optional-home-roster';
import { expect, test } from '@playwright/test';

test.use({
  hasTouch: true,
  isMobile: async ({ browserName }, use) => { await use(browserName !== 'firefox'); },
});

for (const [width, height] of [[568, 320], [844, 390], [390, 844]]) {
  test(`Army editing, recipes and attack at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/?lazyart');
    await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
    await page.locator('[data-action="skip-tutorial"]').tap();
    await page.locator('.train-add').tap();
    const overview = page.getByRole('dialog', { name: 'Army', exact: true });
    await expect(overview.getByRole('heading', { name: 'My Army' })).toBeVisible();
    const troops = overview.getByRole('button', { name: 'Edit Troops' });
    await troops.tap();
    const picker = page.getByRole('dialog', { name: 'Troops', exact: true });
    await expect(picker.locator('.picker-card').first()).toBeInViewport({ ratio: 1 });
    await picker.getByRole('button', { name: 'Add one Barbarian', exact: true }).tap();
    await expect(picker.locator('[data-picker-unit="swordsman"] .picker-count')).toHaveText('×13');
    await expect(picker.locator('.picker-capacity')).toHaveText('23/30');
    await picker.getByRole('button', { name: 'Close picker' }).tap();
    await expect(troops).toBeFocused();
    await expect(troops).toContainText('23/30');
    await expect(troops).toContainText('×13');
    await overview.getByRole('button', { name: 'Saved Recipes' }).tap();
    const saved = page.getByRole('dialog', { name: 'Saved Recipes' });
    await expect(saved.getByRole('button', { name: 'Cookbook' })).toBeDisabled();
    await saved.getByRole('button', { name: 'My Army', exact: true }).tap();
    await troops.tap();
    await picker.getByRole('button', { name: 'Remove one Barbarian', exact: true }).tap();
    await page.keyboard.press('Escape');
    await expect(troops).toBeFocused();
    await expect(troops).toContainText('22/30');
    await overview.getByRole('button', { name: 'Battle', exact: true }).tap();
    await page.getByRole('button', { name: 'Single Player', exact: true }).tap();
    const campaign = page.getByRole('dialog', { name: 'Single Player' });
    await expect(campaign).toBeVisible();
    await campaign.locator('[data-action="attack:0"]').tap();
    await expect(page.locator('.battle-enemy h2')).toHaveText('Payback');
    const barbarian = page.locator('[data-action="troop:swordsman"]');
    await expect(barbarian.locator('.troop-count')).toHaveText('x12');
    await page.waitForFunction(() => !window.__game.scene.battleArtPending());
    await expect(page.locator('.cloud-veil')).toBeHidden();
    await barbarian.tap();
    const drop = await page.evaluate(() => {
      const { model, scene, game } = window.__game;
      for (let y = 2.5; y < 46; y++) {
        for (let x = 2.5; x < 46; x++) {
          if (model.deployBlocked(x, y)) continue;
          const p = scene.screenFor(x, y);
          if (document.elementFromPoint(p.x, p.y) === game.canvas) return { x: p.x, y: p.y };
        }
      }
      throw new Error('No visible legal deployment tile');
    });
    await page.touchscreen.tap(drop.x, drop.y);
    await expect(barbarian.locator('.troop-count')).toHaveText('x11');
  });
}

test('an empty roster explains how to edit and Close returns to the Home roster', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.locator('.train-add').tap();
  await page.getByRole('button', { name: 'Edit Troops', exact: true }).tap();
  await page.getByRole('button', { name: 'Clear troops' }).tap();
  await page.getByRole('button', { name: 'Close picker' }).tap();
  await page.locator('[data-action="close-drawer"]').tap();
  await toggleHomeRoster(page);
  const opener = page.locator('.home-overview');
  await opener.tap();
  const overview = page.getByRole('dialog', { name: 'Army', exact: true });
  await expect(overview.getByRole('button', { name: 'Edit Troops' })).toContainText('Tap to edit');
  await expect(overview.getByRole('button', { name: 'Battle', exact: true })).toBeDisabled();
  await expect(overview.getByRole('button', { name: 'Cookbook' })).toBeDisabled();
  await overview.getByRole('button', { name: 'Saved Recipes' }).tap();
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('My Army shows the equipped hero, previews a boost, and saves only to the chosen slot', async ({ page }) => {
  await page.setViewportSize({ width: 903, height: 498 });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { heroDefaultItems } = await import('/src/game/native-hero-data.ts');
    const m = window.__game.model;
    m.townhall!.level = 15;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'herohall', 30, 20, 5),
      makeBuilding(m.state.nextId++, 'blacksmith', 35, 20, 5), makeBuilding(m.state.nextId++, 'pethouse', 30, 25, 4));
    m.state.king = { level: 15 };
    m.state.heroLineup = ['king'];
    const loadout = heroDefaultItems('king').slice(0, 2);
    m.state.gear = { levels: Object.fromEntries(loadout.map(slug => [slug, 4])), loadouts: { king: loadout } };
    m.state.pets = { levels: { lassi: 1 }, assigned: { king: 'lassi' } };
    m.addMagicItem('hero-potion');
    m.changed();
  });
  const train = page.getByRole('button', { name: 'Train troops', exact: true });
  await train.tap();
  const army = page.getByRole('dialog', { name: 'Army', exact: true });
  const king = army.locator('.army-hero').filter({ has: page.getByAltText('Barbarian King', { exact: true }) });
  await expect(king.locator('.army-equipped')).toHaveCount(2);
  const pet = king.locator('.army-hero-pet');
  await expect(pet).toHaveAttribute('alt', /L.A.S.S.I/);
  await expect(pet).toHaveAttribute('src', '/assets/hud-native/army-pet-lassi.webp');
  const cardBounds = (await king.boundingBox())!;
  const petBounds = (await pet.boundingBox())!;
  const equipmentBounds = (await king.locator('.army-equipment').boundingBox())!;
  expect(petBounds.y).toBeGreaterThan(cardBounds.y + cardBounds.height * .7);
  expect(petBounds.y + petBounds.height).toBeLessThanOrEqual(equipmentBounds.y);
  await expect(king.locator('.army-hero-level')).toHaveText('15');
  const openHero = king.getByRole('button', { name: 'Edit Barbarian King, level 15' });
  await openHero.tap();
  await expect(page.locator('[data-hero="king"] h2').first()).toBeFocused();
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(openHero).toBeFocused();
  const openPet = king.locator('.army-pet-open');
  await openPet.tap();
  await expect(page.locator('[data-pet="lassi"] h2').first()).toBeFocused();
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(openPet).toBeFocused();
  const item = king.locator('.army-equipped').first();
  await item.tap();
  await expect(page.locator('.equipment-detail h2')).toBeVisible();
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(item).toBeFocused();
  await expect(army.getByRole('button', { name: 'Boost Army', exact: true })).toBeDisabled();
  const heroes = army.getByRole('button', { name: 'Boost Heroes', exact: true });
  await heroes.tap();
  const use = page.locator('[data-action="mi-use:hero-potion"]');
  await expect(use).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.magicItemCount('hero-potion'))).toBe(1);
  await use.tap();
  await page.getByRole('button', { name: 'Cancel', exact: true }).tap();
  await expect(use).toBeFocused();
  await use.tap();
  await page.getByRole('button', { name: 'Okay', exact: true }).tap();
  await expect(heroes).toBeFocused();
  await expect(heroes.locator('[data-boost-end]')).toBeVisible();
  await heroes.tap();
  await expect(use).toBeDisabled();
  await expect(page.getByRole('dialog').locator('[data-boost-end]')).toBeVisible();
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(heroes).toBeFocused();
  await expect(king.locator('.hero-level-boost')).toHaveCSS('background-image', /army-hero-level-boost/);
  await expect(king.locator('.army-hero-level')).toHaveText(String(await page.evaluate(() => window.__game.model.battleHeroLevel('king'))));
  await army.getByRole('button', { name: 'Save current army to a recipe slot' }).tap();
  const saved = page.getByRole('dialog', { name: 'Saved Recipes' });
  await expect(saved.locator('[data-action="preset-save:0"]')).toBeFocused();
  await saved.locator('[data-action="preset-save:1"]').tap();
  await saved.locator('#preset-name-1').fill('Home lineup');
  await saved.locator('#preset-name-1').press('Tab');
  expect(await page.evaluate(() => window.__game.model.state.armyPresets?.map(slot => slot?.name ?? null))).toEqual([null, 'Home lineup', null]);
  await saved.getByRole('button', { name: 'My Army', exact: true }).tap();
  await army.getByRole('button', { name: 'Close', exact: true }).tap();
  await expect(train).toBeFocused();
});
