import { openHomeArmyEditor } from '../../scripts/open-home-army-editor.mjs';
import { test, expect, type Page } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

async function openTownHallTenVillage(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.locator('#loading').waitFor({ state: 'detached' });
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { BUILDINGS } = await import('/src/game/data.ts');
    const m = window.__game.model;
    m.state.obstacles = [];
    m.townhall!.level = 10;
    // Complete army buildings and camps for 240 troop spaces, set apart from the village.
    const kinds = ['barracks', 'darkbarracks', 'spellfactory', 'darkspellfactory', 'workshop'];
    m.state.buildings = m.state.buildings.filter(
      (b) => !kinds.includes(b.kind) && b.kind !== 'camp',
    );
    kinds.forEach((kind, i) =>
      m.state.buildings.push(
        makeBuilding(
          m.state.nextId++,
          kind as 'barracks',
          4 + i * 5,
          36,
          BUILDINGS[kind as 'barracks'].maxLevel,
        ),
      ),
    );
    for (let x = 4; m.capacity < 240; x += 5)
      m.state.buildings.push(makeBuilding(m.state.nextId++, 'camp', x, 4, BUILDINGS.camp.maxLevel));
    m.changed();
  });
}

test('the Cookbook lists its Town Hall’s recipes and confirms substitutions before replacing the army', async ({
  page,
  browserName,
}) => {
  await openTownHallTenVillage(page);
  await openHomeArmyEditor(page, 'tap');
  await page.locator('[data-action="army-presets"]').tap();
  await expect(page.locator('#modal-title')).toHaveText('Quick armies');
  // Unsaved names belong to the old slot contents, not a recipe saved there later.
  await page.locator('#preset-name-0').fill('Old draft name');
  await page.locator('#preset-name-1').fill('Another old draft');
  await page.locator('.preset-tabs [data-action="cookbook"]').tap();
  await expect(page.locator('#modal-title')).toHaveText('Cookbook');
  await expect(page.locator('.preset-tabs [aria-selected="true"]')).toHaveText('Cookbook');
  // Town Hall 10's four recipes, in the client's order.
  await expect(page.locator('.recipe-card h3')).toHaveText([
    'Hot Hog Summer',
    'Army of the Month',
    'Miner-a-rama!',
    'Wicked Witches',
  ]);
  const hogs = page.locator('[data-recipe="EV_TH10_HotHogSummer"]');
  await expect(hogs.locator('.recipe-head small')).toContainText('by Hog Rider · 240 troop');
  await expect(hogs.locator('.preset-heroes')).toContainText('Barbarian King');
  await expect(hogs).toContainText('Unavailable Heroes, Pets, or Equipment will be swapped');
  // Measure the final hit areas after the dialog's entrance scale has finished.
  await page.locator('.modal').evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((animation) => animation.finished));
  });
  for (const target of [
    page.locator('.preset-tabs .tab').first(),
    hogs.locator('[data-action^="recipe-use:"]'),
    hogs.locator('.recipe-castle summary'),
  ]) {
    const box = (await target.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  // A creator's recipe links its guide.
  await expect(
    page.locator('[data-recipe="EV_TH10_June2025"] a[href*="youtube.com"]'),
  ).toHaveAttribute('target', '_blank');
  await page.screenshot({ path: `output/playtest/army-recipes-390-${browserName}.png` });
  const useHogs = hogs.locator('[data-action="recipe-use:EV_TH10_HotHogSummer"]');
  const cookbookBody = page.locator('.cookbook-body');
  await useHogs.scrollIntoViewIfNeeded();
  const sourceScroll = await cookbookBody.evaluate((body) => body.scrollTop);
  const armyBefore = await page.evaluate(() => JSON.stringify(window.__game.model.state.army));
  await useHogs.tap();
  await expect(page.locator('#modal-title')).toHaveText('Confirm recipe changes');
  expect(await page.evaluate(() => JSON.stringify(window.__game.model.state.army))).toBe(
    armyBefore,
  );
  await page.getByRole('button', { name: 'Cancel', exact: true }).tap();
  await expect(useHogs).toBeFocused();
  expect(await cookbookBody.evaluate((body) => body.scrollTop)).toBe(sourceScroll);
  expect(await page.evaluate(() => JSON.stringify(window.__game.model.state.army))).toBe(
    armyBefore,
  );
  await useHogs.tap();
  await page.getByRole('button', { name: 'Use army', exact: true }).tap();
  await expect(page.locator('#toast')).toContainText('Recipe Hot Hog Summer set as active army!');
  expect(
    await page.evaluate(() => {
      const s = window.__game.model.state;
      return {
        army: Object.fromEntries(Object.entries(s.army).filter(([, n]) => n)),
        spells: Object.fromEntries(Object.entries(s.spells).filter(([, n]) => n)),
      };
    }),
  ).toEqual({
    army: { hogrider: 16, valkyrie: 16, wizard: 8 },
    spells: { heal: 3, rage: 2, freeze: 1 },
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  // Save keeps a recipe as a Quick army, in the first empty slot.
  await page.locator('[data-action="recipe-save:EV_TH10_HotHogSummer"]').tap();
  await expect(page.locator('#toast')).toContainText('Hot Hog Summer saved as Quick army 1.');
  await page.locator('[data-action="recipe-save:EV_TH10_June2025"]').tap();
  await page.locator('[data-action="recipe-save:EV_TH10_ClasheramaMassMiners"]').tap();
  // With all three slots full, a card offers the slot to save over, each a 44-pixel target.
  const over = hogs.locator('.recipe-slots .game-btn');
  await expect(over).toHaveText(['1', '2', '3']);
  for (const box of await over.evaluateAll((all) =>
    all.map((b) => b.getBoundingClientRect().height),
  ))
    expect(box).toBeGreaterThanOrEqual(44);
  await page.locator('[data-action="recipe-save:EV_TH10_SeptemberWitches,1"]').tap();
  // Back on the Quick armies tab, the saved recipes are there.
  await page.locator('.preset-tabs [data-action="army-presets"]').tap();
  await expect(page.locator('#preset-name-0')).toHaveValue('Hot Hog Summer');
  await expect(page.locator('#preset-name-1')).toHaveValue('Wicked Witches');
  await expect(page.locator('#preset-name-2')).toHaveValue('Miner-a-rama!');
  await expect(page.locator('[data-action="preset-undo:1"]')).toBeVisible();
});

test('Cookbook unlocks at Town Hall 4 on both Army screens', async ({ page }) => {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await page.locator('[data-action="skip-tutorial"]').click();
  const setHall = (level: number) => page.evaluate(level => {
    window.__game.model.townhall!.level = level;
    window.__game.model.changed();
  }, level);
  await setHall(3);
  await page.locator('.train-add').click();
  const army = page.getByRole('dialog', { name: 'Army', exact: true });
  await expect(army.getByRole('button', { name: 'Cookbook' })).toBeDisabled();
  await army.getByRole('button', { name: 'Saved Recipes' }).click();
  await expect(page.getByRole('button', { name: 'Cookbook' })).toHaveAttribute('title', 'Unlocks at Town Hall 4');
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await openHomeArmyEditor(page);
  await page.locator('[data-action="army-presets"]').click();
  const quick = page.getByRole('tab', { name: 'Quick armies' });
  await quick.focus();
  await page.keyboard.press('End');
  await expect(quick).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Cookbook' })).toBeDisabled();
  await setHall(4);
  await expect(page.getByRole('tab', { name: 'Cookbook' })).toBeEnabled();
  await quick.focus();
  await page.keyboard.press('End');
  await expect(page.getByRole('tabpanel', { name: 'Cookbook' })).toBeVisible();
  await expect(page.locator('.cookbook-body')).toContainText('Featured and Creator recipes start appearing at Town Hall 10.');
  await expect(page.locator('.recipe-card')).toHaveCount(0);
});

test('Home Cookbook previews the requested army, selects an overwrite slot, and applies only on Use', async ({ page }) => {
  await page.setViewportSize({ width: 903, height: 498 });
  await openTownHallTenVillage(page);
  await page.locator('.train-add').tap();
  const cookbook = page.getByRole('button', { name: 'Cookbook', exact: true });
  await cookbook.tap();
  const list = page.getByRole('tabpanel', { name: 'Cookbook' });
  const recipes = list.locator('article[data-recipe]');
  await expect(recipes).toHaveCount(4);
  const hogs = recipes.first();
  await expect(hogs.getByRole('heading')).toHaveText('Hot Hog Summer');
  await expect(hogs.locator('.community-header small')).toHaveText('by Hog Rider');
  await expect(hogs.locator('.recipe-row-army [aria-label="16 Hog Rider"]')).toBeVisible();
  await expect(hogs.locator('.recipe-row-heroes img[alt="Barbarian King"]')).toBeVisible();
  await expect(hogs.locator('.recipe-row-castle .composition img').first()).toBeVisible();
  await expect(recipes.nth(1).getByRole('link', { name: 'Guide' })).toHaveAttribute('href', /youtube/);
  const areas = await list.evaluate(panel => {
    const rows = [...panel.querySelectorAll('article')].map(el => el.getBoundingClientRect());
    const body = panel.closest('.preset-body')!.getBoundingClientRect();
    return { whole: rows.filter(r => r.top >= body.top - 1 && r.bottom <= body.bottom + 1).length,
      next: rows[2].top < body.bottom && rows[2].bottom > body.bottom };
  });
  expect(areas).toEqual({ whole: 2, next: true });
  const army = () => page.evaluate(() => JSON.stringify([window.__game.model.state.army, window.__game.model.state.spells]));
  const start = await army();
  for (const row of await recipes.all()) await row.getByRole('button', { name: 'Save', exact: true }).tap();
  const target = page.getByRole('tabpanel', { name: 'Saved Recipes' });
  await expect(target.getByRole('status')).toContainText('Wicked Witches');
  const slot = target.locator('[data-preset-slot="1"]');
  await slot.getByRole('button', { name: 'Save Army' }).tap();
  await expect(slot.getByRole('textbox')).toHaveValue('Wicked Witches');
  await expect(slot.locator('.recipe-row-castle .composition img').first()).toBeVisible();
  await slot.getByRole('button', { name: 'Undo' }).tap();
  await expect(slot.getByRole('textbox')).toHaveValue('Army of the Month');
  await expect(target.getByRole('button', { name: 'Edit current army' })).toHaveCount(0);
  await slot.getByRole('button', { name: 'Edit', exact: true }).tap();
  await expect(page.locator('.editing-recipe .group-castle .army-slot').first()).toHaveAccessibleName(/requested/);
  await page.getByRole('button', { name: 'Back to Saved Recipes' }).tap();
  expect(await army()).toBe(start);
  await cookbook.tap();
  const use = hogs.getByRole('button', { name: 'Use', exact: true });
  await use.tap();
  await page.getByRole('button', { name: 'Cancel', exact: true }).tap();
  await expect(use).toBeFocused();
  expect(await army()).toBe(start);
  await use.tap();
  await page.getByRole('button', { name: 'Use army', exact: true }).tap();
  await expect(page.locator('#toast')).toContainText('Hot Hog Summer set as active army');
  expect(await page.evaluate(() => window.__game.model.state.army.hogrider)).toBe(16);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.buildings = m.state.buildings.filter(b => b.kind !== 'camp');
    m.changed();
  });
  await expect(use).toBeDisabled();
  await page.setViewportSize({ width: 390, height: 844 });
  const heading = page.locator('.army-book .army-nav h2');
  const textBox = await heading.evaluate(h => {
    const range = document.createRange();
    range.selectNodeContents(h);
    return range.getBoundingClientRect().right;
  });
  expect(textBox).toBeLessThan((await page.getByRole('button', { name: 'Close dialog' }).boundingBox())!.x);
  const why = hogs.getByRole('button', { name: 'Why this army is unavailable' });
  const warning = (await why.boundingBox())!;
  expect(warning.y + warning.height).toBeLessThan((await use.boundingBox())!.y);
  const blocked = await army();
  await hogs.getByRole('button', { name: 'Why this army is unavailable' }).tap();
  await expect(page.locator('#toast')).toContainText('spaces');
  expect(await army()).toBe(blocked);
});
