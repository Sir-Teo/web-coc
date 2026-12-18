import { test, expect, type Page } from '@playwright/test';
import codes from '../fixtures/native-army-codes.json' with { type: 'json' };
import { openVillage } from './open-village';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
const action = (page: Page, name: string) => page.locator(`[data-action="${name}"]`);
const evidence = 'output/menu-evidence/training';
const cards = (page: Page) => page.locator('[data-preset-slot]');

test('imported Castle plans survive a full list, overwrite, undo, edit and reload without preparing donated troops', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openVillage(page, 'tap');
  await page.locator('.train-add').tap();
  await page.getByRole('tab', { name: 'Saved Recipes' }).tap();
  const first = cards(page).first();
  const read = () => page.evaluate(() => window.__game.model.state.armyPresets);
  const home = () =>
    page.evaluate(() => {
      const { army, spells, heroLineup, queue, spellQueue } = window.__game.model.state;
      return { army, spells, heroLineup, queue, spellQueue };
    });
  const before = await home();
  await action(page, 'preset-jump:shared').tap();
  const field = page.locator('#army-code');
  await field.fill(codes.EV_TH10_ClasheramaMassMiners);
  await expect(action(page, 'army-import')).toBeDisabled();
  await action(page, 'save-shared-recipe').tap();
  await expect(first.locator('h3')).toBeFocused();
  await expect(first.locator('[data-castle-capacity]')).toHaveText('35/0');
  await expect(first.locator('[data-castle-unit="hogrider"]')).toContainText('×7');
  await expect(first.locator('[data-castle-unit="wallwrecker"]')).toContainText('×1');
  await expect(first.locator('[data-castle-unit="freeze"]')).toContainText('×1');
  await expect(first.locator('.castle-practice')).toContainText('completed Clan Castle');
  const original = (await read())![0]!;
  const spell = first.locator('[data-composition-kind="heal"] .preset-unit-face');
  await expect(spell).toHaveCSS('background-image', /army-shared-spell/);
  await expect(spell.locator('.preset-amount')).toHaveText('5');
  await action(page, 'recipe-edit:0').tap();
  const heal = action(page, 'recipe-adjust:heal,1');
  await expect(heal).toBeDisabled();
  await expect(heal.locator('.preset-amount')).toHaveText('5');
  await action(page, 'recipe-adjust:heal,-1').tap();
  await expect(heal.locator('.preset-amount')).toHaveText('4');
  await expect(heal).toBeDisabled();
  await action(page, 'recipe-dismiss').tap();
  expect((await read())![0]).toEqual(original);
  await action(page, 'preset-save:1').tap();
  await action(page, 'preset-save:2').tap();
  await action(page, 'preset-jump:shared').tap();
  await field.fill('i3x0d1x1u4x0');
  await expect(page.locator('.shared-replace button')).toHaveCount(3);
  await expect(action(page, 'save-shared-recipe')).toHaveCount(0);
  await action(page, 'save-shared-recipe:0').tap();
  const plan = { troops: [['swordsman', 3]], spells: [['heal', 1]] };
  expect((await read())![0]!.castle).toEqual(plan);
  await action(page, 'preset-undo:0').tap();
  expect((await read())![0]).toEqual(original);
  await action(page, 'save-shared-recipe:0').tap();
  await action(page, 'recipe-edit:0').tap();
  await page.locator('#recipe-title').fill('New plan');
  await action(page, 'recipe-adjust:swordsman,1').tap();
  await action(page, 'recipe-commit').tap();
  expect(await home()).toEqual(before);
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect((await read())![0]).toMatchObject({ name: 'New plan', castle: plan });
  await page.locator('.train-add').tap();
  await page.getByRole('tab', { name: 'Saved Recipes' }).tap();
  await action(page, 'preset-load:0').tap();
  expect((await home()).army.swordsman).toBe(5);
  expect((await home()).spells.heal).toBe(0);
});

test('Cookbook Castle troops use practice review with the current siege and return to their card', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
    m.state.obstacles = [];
    m.state.buildings = [
      makeBuilding(1, 'townhall', 24, 18, 10),
      makeBuilding(2, 'clancastle', 36, 32, 6),
      makeBuilding(3, 'cannon', 34, 18, 1),
      makeBuilding(4, 'workshop', 30, 32, 1),
      makeBuilding(5, 'barracks', 32, 22, 10),
      makeBuilding(6, 'darkbarracks', 16, 22, 4),
    ];
    m.state.nextId = 100;
    m.state.army = { ...emptyArmy(), battleblimp: 1 };
    m.state.spells = emptySpells();
    m.changed();
    hud.render();
  });
  const home = () =>
    page.evaluate(() => {
      const { army, spells, gold, elixir, dark, trophies } = window.__game.model.state;
      return { army, spells, gold, elixir, dark, trophies };
    });
  const before = await home();
  await page.locator('.train-add').tap();
  await page.getByRole('tab', { name: 'Cookbook' }).tap();
  await action(page, 'recipe-save:EV_TH10_ClasheramaMassMiners').tap();
  await action(page, 'recipe-save:EV_TH10_HotHogSummer').tap();
  await page.getByRole('tab', { name: 'Saved Recipes' }).tap();
  await page.evaluate(() => window.__game.hud.toast(''));
  const first = cards(page).first();
  await expect(first.locator('[data-castle-capacity]')).toHaveText('35/35');
  await expect(first.locator('.castle-plan')).toContainText('Spells 1/1 · Siege 1/1');
  await expect(cards(page).nth(1).locator('.castle-practice')).toContainText('regular troops');
  const launch = action(page, 'recipe-cargo:0');
  for (const [width, height] of [
    [1200, 800],
    [390, 844],
    [320, 568],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await action(page, 'preset-jump:0').tap();
    expect(await first.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await launch.scrollIntoViewIfNeeded();
    await expect(launch).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: `${evidence}/castle-${width}.png` });
  }
  await launch.tap();
  await expect(page.locator('.practice-cargo-capacity')).toHaveText('35 / 35 troop housing');
  await action(page, 'practice-cargo-back').tap();
  await expect(launch).toBeFocused();
  expect(await home()).toEqual(before);
  await launch.tap();
  await action(page, 'practice-cargo-start').tap();
  await expect(page.locator('.prep-banner')).toBeVisible();
  expect(
    await page.evaluate(() => {
      const battle = window.__game.model.battle!;
      return {
        practice: battle.practice,
        cargo: battle.siegeCargo?.troops,
        machine: battle.remaining.battleblimp,
        extra: battle.remaining.hogrider,
      };
    }),
  ).toEqual({
    practice: true,
    cargo: [{ kind: 'hogrider', level: 1, count: 7 }],
    machine: 1,
    extra: 0,
  });
  expect(await home()).toEqual(before);
  await action(page, 'home').first().tap();
});

test('hero equipment changes from a vertical pair to a row above the pet', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await openVillage(page, 'tap');
  await page.locator('.train-add').tap();
  await page.getByRole('tab', { name: 'Saved Recipes' }).tap();
  for (const [i, code] of [
    codes.EV_TH14_HotHogSummer,
    codes.EV_TH10_HotHogSummer,
    'h0e63u1x0',
  ].entries()) {
    await action(page, 'preset-jump:shared').tap();
    await page.locator('#army-code').fill(code);
    await action(page, 'save-shared-recipe').tap();
    await page.evaluate(() => window.__game.hud.toast(''));
    const card = cards(page).nth(i);
    const king = card.locator('[data-recipe-hero="king"]');
    await expect(king).toBeVisible();
    await expect
      .poll(() =>
        card
          .locator('img')
          .evaluateAll((images) => images.every((im) => im.complete && im.naturalWidth > 0)),
      )
      .toBe(true);
    const gear = king.locator('[data-recipe-gear]');
    if (i === 2) {
      await expect(gear.first()).toHaveAttribute('data-recipe-gear', 'legendary');
      await expect(gear.first()).toHaveCSS('background-image', /army-gear-legendary/);
      await expect(gear.first().locator('img')).toHaveAttribute('src', /equipment-blizzard-axe/);
      await expect(gear.last()).toHaveAttribute('data-recipe-gear', 'empty');
    }
    const top = (await gear.first().boundingBox())!;
    const second = (await gear.last().boundingBox())!;
    const pet = king.locator('.recipe-pet');
    const box = (await king.boundingBox())!;
    expect(box.height).toBe(66);
    if (i === 0) {
      expect(box.width).toBe(131);
      const lineup = card.locator('.recipe-lineup');
      await expect(lineup.locator('[data-recipe-hero]')).toHaveCount(4);
      expect(await lineup.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(top.y).toBe(second.y);
      expect(top.x).toBeLessThan(second.x);
      expect((await pet.boundingBox())!.y).toBeGreaterThan(top.y);
      await page.screenshot({ path: evidence + '/castle-pets.png' });
    } else {
      expect(box.width).toBe(98);
      expect(top.x).toBe(second.x);
      expect(top.y).toBeLessThan(second.y);
      await expect(pet).toHaveCount(0);
    }
  }
});
