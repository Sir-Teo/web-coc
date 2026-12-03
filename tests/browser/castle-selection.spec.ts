import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('choose, cancel and confirm Castle requests in the regular army review without receiving troops', async ({ page }) => {
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').tap();
  const before = await page.evaluate(async () => {
    const m = window.__game.model;
    const { makeBuilding } = await import('/src/game/model.ts');
    m.state.obstacles = [];
    const castle = m.state.buildings.find(b => b.kind === 'clancastle');
    if (castle) { delete castle.locked; castle.level = 9; }
    else m.state.buildings.push(makeBuilding(m.state.nextId++, 'clancastle', 32, 18, 9));
    m.state.gold = 18000; m.changed();
    return { gold: m.state.gold, army: { ...m.state.army } };
  });
  await page.locator('.train-add').tap();
  await page.getByRole('button', { name: 'Battle', exact: true }).tap();
  await page.getByRole('button', { name: /Find a Match for/ }).tap();
  const castle = page.getByRole('button', { name: 'Edit Clan Castle' });
  const ask = page.getByRole('button', { name: 'Request Clan Castle reinforcements' });
  await ask.tap();
  await expect(page.locator('#toast')).toContainText('You need to join a Clan to get reinforcements');
  await expect(castle).toContainText('0/45');
  await castle.tap();
  const dialog = page.getByRole('dialog', { name: 'Choose reinforcements' });
  await expect(dialog).toBeFocused();
  await dialog.getByRole('button', { name: 'Add one Giant', exact: true }).tap();
  await page.keyboard.press('Escape');
  await expect(castle).toBeFocused();
  await expect(castle).toContainText('0/45');
  await castle.tap();
  for (const name of ['Barbarian', 'Goblin', 'Wall Breaker', 'Giant'])
    await dialog.getByRole('button', { name: 'Add one ' + name, exact: true }).tap();
  await expect(dialog.locator('.meter-troops')).toHaveText('9/45');
  await dialog.getByRole('button', { name: /Only allow highest level/ }).tap();
  await expect(dialog.getByRole('button', { name: /Only allow highest level/ })).toHaveAttribute('aria-pressed', 'true');
  await dialog.locator('[data-action="castle-select-add:freeze"]').scrollIntoViewIfNeeded();
  await dialog.locator('[data-action="castle-select-add:freeze"]').tap();
  await expect(dialog.locator('.meter-spells')).toHaveText('1/2');
  const scrolled = await dialog.locator('.castle-catalog').evaluate(el => el.scrollLeft);
  expect(scrolled).toBeGreaterThan(0);
  await dialog.getByRole('button', { name: /Remove one Freeze/ }).tap();
  expect(await dialog.locator('.castle-catalog').evaluate(el => el.scrollLeft)).toBeCloseTo(scrolled, 0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await dialog.getByRole('button', { name: 'Confirm' }).tap();
  await expect(castle).toBeFocused();
  await expect(castle.locator('.castle-missing')).toHaveCount(4);
  await ask.tap();
  await expect(page.locator('#toast')).toContainText('You need to join a Clan to get reinforcements');
  await expect(castle.locator('.castle-missing')).toHaveCount(4);
  await expect(castle).toContainText('9/45');
  await castle.tap();
  await expect(dialog.getByRole('button', { name: /Only allow highest level/ })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'Close reinforcement selection' }).tap();
  const after = await page.evaluate(() => {
    const m = window.__game.model;
    return { gold: m.state.gold, army: m.state.army, request: m.state.castleRequest };
  });
  expect(after.army).toEqual(before.army);
  expect(after.gold).toBe(before.gold);
  expect(after.request?.troops).toEqual([['swordsman', 1], ['goblin', 1], ['wallbreaker', 1], ['giant', 1]]);
  await page.reload();
  await page.locator('.train-add').tap();
  await expect(castle.locator('.castle-missing')).toHaveCount(4);
  await expect(castle).toContainText('9/45');
  await castle.tap();
  await expect(dialog.getByRole('button', { name: /Only allow highest level/ })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'Close reinforcement selection' }).tap();
  await page.getByRole('button', { name: 'Clear requested reinforcements from My Army' }).tap();
  await expect(castle.locator('.castle-missing')).toHaveCount(0);
  await expect(castle).toBeFocused();
});

test('a saved recipe keeps Castle edits only after Save and applies them to My Army only on Use', async ({ page }) => {
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async () => {
    const m = window.__game.model;
    const { makeBuilding } = await import('/src/game/model.ts');
    const castle = m.state.buildings.find(b => b.kind === 'clancastle');
    if (castle) { delete castle.locked; castle.level = 9; }
    else m.state.buildings.push(makeBuilding(m.state.nextId++, 'clancastle', 30, 15, 9));
    m.saveArmyPreset(0, 'Castle crew');
  });
  await page.locator('.train-add').tap();
  await page.getByRole('button', { name: 'Saved Recipes', exact: true }).tap();
  const slot = page.locator('[data-preset-slot="0"]');
  const edit = slot.getByRole('button', { name: 'Edit', exact: true });
  const change = async () => {
    await edit.tap();
    await page.getByRole('button', { name: 'Edit Clan Castle' }).tap();
    const selector = page.getByRole('dialog', { name: 'Choose reinforcements' });
    await selector.getByRole('button', { name: 'Add one Giant', exact: true }).tap();
    await selector.getByRole('button', { name: 'Confirm' }).tap();
    await expect(page.locator('.editing-recipe .group-castle')).toContainText('5/45');
  };
  await change();
  await page.getByRole('button', { name: 'Back to Saved Recipes' }).tap();
  expect(await page.evaluate(() => window.__game.model.state.armyPresets?.[0]?.castle)).toBeUndefined();
  await change();
  await page.locator('[data-action="preset-edit-save"]').tap();
  await expect(slot.locator('.recipe-row-castle [title="Giant"]')).toBeVisible();
  expect(await page.evaluate(() => window.__game.model.state.castleRequest)).toBeUndefined();
  await slot.getByRole('button', { name: 'Use', exact: true }).tap();
  expect(await page.evaluate(() => window.__game.model.state.castleRequest?.troops)).toEqual([['giant', 1]]);
});


test('six requested unit types fit the Castle row on the regular battle review', async ({ page }) => {
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async () => {
    const m = window.__game.model;
    const { makeBuilding } = await import('/src/game/model.ts');
    const castle = m.state.buildings.find(b => b.kind === 'clancastle');
    if (castle) { delete castle.locked; castle.level = 13; }
    else m.state.buildings.push(makeBuilding(m.state.nextId++, 'clancastle', 32, 18, 13));
    m.setCastleRequest({ troops: [['wallwrecker', 1], ['battleblimp', 1], ['balloon', 7], ['dragon', 1]],
      spells: [['rage', 1], ['freeze', 1]] });
  });
  await page.locator('.train-add').tap();
  await page.getByRole('button', { name: 'Battle', exact: true }).tap();
  await page.getByRole('button', { name: /Find a Match for/ }).tap();
  const castle = page.getByRole('button', { name: 'Edit Clan Castle' });
  await expect(castle.locator('.castle-missing')).toHaveCount(6);
  await expect(castle).toContainText('55/55');
  await expect(castle).toContainText('3/3');
  await expect(castle).toContainText('2/2');
  const row = await castle.locator('.army-group-roster').evaluate(el => {
    const cards = [...el.querySelectorAll('.army-slot')].map(card => card.getBoundingClientRect());
    const last = cards.at(-1)!;
    return { overflow: el.scrollWidth - el.clientWidth,
      lastEdge: last.right - el.getBoundingClientRect().right,
      overlap: cards[0].right - cards[1].left };
  });
  expect(row.overflow).toBeLessThanOrEqual(1);
  expect(row.lastEdge).toBeGreaterThan(-8);
  expect(row.lastEdge).toBeLessThanOrEqual(1);
  expect(row.overlap).toBeGreaterThan(10);
});
