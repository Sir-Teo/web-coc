import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

test('the Cookbook lists its Town Hall’s recipes and confirms substitutions before replacing the army', async ({
  page,
  browserName,
}) => {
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
  await page.locator('.train-add').tap();
  await page.locator('[data-action="army-presets"]').tap();
  await expect(page.locator('#modal-title')).toHaveText('Saved Recipes');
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
    page.locator('.preset-tabs [role="tab"]').first(),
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
  await expect(hogs).toHaveCSS('border-image-source', /army-community\.png/);
  await expect(hogs.locator('.recipe-head')).toHaveCSS(
    'background-image',
    /community-creator-header/,
  );
  await expect(hogs.locator('.recipe-counts img')).toHaveCount(4);
  await expect(hogs.locator('[data-recipe-hero]')).toHaveCount(2);
  await expect(page.locator('.recipe-guide').first()).toHaveCSS(
    'background-image',
    /community-guide/,
  );
  await expect(page.locator('.modal-backdrop:has(.training-window)')).toHaveCSS(
    'animation-name',
    'none',
  );
  await expect(page.locator('.recipe-card .recipe-head:not(.creator)').first()).toHaveCSS(
    'background-image',
    /community-event-header/,
  );
  await page.screenshot({ path: `output/playtest/army-recipes-390-${browserName}.png` });
  const strip = hogs.getByRole('group', { name: 'Army composition' });
  const offset = await strip.evaluate((el) => {
    el.scrollLeft = 64;
    return el.scrollLeft;
  });
  expect(offset).toBeGreaterThan(0);
  const useHogs = hogs.locator('[data-action="recipe-use:EV_TH10_HotHogSummer"]');
  const cookbookBody = page.locator('.cookbook-body');
  await useHogs.scrollIntoViewIfNeeded();
  const sourceScroll = await cookbookBody.evaluate((body) => body.scrollTop);
  const armyBefore = await page.evaluate(() => JSON.stringify(window.__game.model.state.army));
  await useHogs.tap();
  await expect(page.locator('#modal-title')).toHaveText('Use Army Recipe?');
  const firstChange = page.locator('[data-review-note]').first();
  await expect(firstChange).toBeInViewport({ ratio: 1 });
  await expect(page.locator('[data-action="recipe-confirm-cancel"]')).toHaveCSS(
    'border-image-source',
    /button-red/,
  );
  await page.screenshot({ path: `output/playtest/recipe-review-390-${browserName}.png` });
  expect(await page.evaluate(() => JSON.stringify(window.__game.model.state.army))).toBe(
    armyBefore,
  );
  await page.getByRole('button', { name: 'Cancel', exact: true }).tap();
  await expect(useHogs).toBeFocused();
  expect(await strip.evaluate((el) => el.scrollLeft)).toBe(offset);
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
  await expect(page.locator('#toast')).toContainText('Hot Hog Summer saved in recipe slot 1.');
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

test('below Town Hall 10 the Cookbook says when its recipes begin', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => window.__game.hud.show('cookbook'));
  await expect(page.locator('.cookbook-body')).toContainText(
    'Featured and Creator recipes start appearing at Town Hall 10.',
  );
  await expect(page.locator('.recipe-card')).toHaveCount(0);
});
