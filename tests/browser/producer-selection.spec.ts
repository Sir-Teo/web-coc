import { expect, test, type Page } from '@playwright/test';

async function selectVillageProducer(page: Page, level = 16, charge = 0) {
  await page.clock.setFixedTime(Date.now());
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async ({ level, charge }) => {
    const { model, scene } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const mines = Array.from({ length: 7 }, (_, i) => makeBuilding(10 + i, 'goldmine', 8 + i * 4, 12, level));
    if (charge) mines[0].supercharge = charge;
    model.state.buildings = [makeBuilding(1, 'townhall', 20, 18, charge ? 18 : 14),
      makeBuilding(2, 'builder', 16, 20), ...mines, makeBuilding(20, 'collector', 21, 26, 5),
      makeBuilding(21, 'darkdrill', 16, 26, 1)];
    model.state.nextId = 22;
    model.state.obstacles = [];
    model.state.gold = model.state.elixir = 500000;
    model.state.gems = 100;
    model.changed();
    scene.sync();
  }, { level, charge });
  await select(page, 10);
}
async function select(page: Page, id: number) {
  await page.keyboard.press('b');
  await page.locator(`[data-action="select-building:${id}"]`).tap();
}

test.use({ hasTouch: true, isMobile: true });

test('a seven-mine village shows the four original actions and reopens with the paid boost active', async ({ page }) => {
  await page.setViewportSize({ width: 852, height: 393 });
  await selectVillageProducer(page);
  const menu = page.getByRole('region', { name: 'Selected Gold Mine' });
  const commands = menu.locator('.cannon-commands > button');
  await expect(commands).toHaveCount(4);
  await expect(commands.nth(0)).toHaveAccessibleName('Info');
  await expect(commands.nth(1)).toHaveAccessibleName('Boost, 11 gems');
  await expect(commands.nth(2)).toHaveAccessibleName('Boost All, 77 gems');
  await expect(commands.nth(3)).toHaveAccessibleName('Collect');
  await expect.poll(() => page.evaluate(() => window.__game.scene.selectedNameplateText)).toBe('Gold Mine\nLevel 16');
  const boxes = await commands.evaluateAll(elements => elements.map(el => {
    const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height };
  }));
  for (let i = 1; i < boxes.length; i++) {
    expect(boxes[i].y).toBeCloseTo(boxes[0].y);
    expect((boxes[i].x - boxes[i-1].x) / boxes[i].width).toBeCloseTo(1.12, 1);
  }
  const all = commands.nth(2);
  await all.tap();
  const dialog = page.getByRole('dialog', { name: 'Boost Production!' });
  await expect(dialog).toContainText('Double the production of all 7 collectors of this type for 1d?');
  await dialog.getByRole('button', { name: 'Close' }).tap();
  await expect(all).toBeFocused();
  await expect(page.locator('[data-resource="gems"]').first()).toHaveText('100');
  await all.tap();
  await dialog.getByRole('button', { name: 'Boost All for 77 gems' }).tap();
  await expect(menu.locator('.producer-time-left')).toContainText('Boost left:');
  await expect(page.locator('[data-resource="gems"]').first()).toHaveText('23');
  await page.reload();
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
  await select(page, 16);
  await expect(page.locator('.producer-time-left b')).toHaveText(/\d/);
  await select(page, 20);
  await expect(page.getByRole('button', { name: 'Boost, 4 gems' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__game.scene.selectedNameplateText)).toBe('Elixir Collector\nLevel 5');
});

test('a short gem balance leaves a Drill boost unpaid and a reviewed producer upgrade can be canceled', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await selectVillageProducer(page);
  await page.evaluate(() => { window.__game.model.state.gems = 3; window.__game.model.changed(); });
  await select(page, 21);
  await page.getByRole('button', { name: 'Boost, 7 gems' }).tap();
  const dialog = page.getByRole('dialog', { name: 'Boost Production!' });
  await expect(dialog).toContainText('Double the dark elixir production for 1d?');
  await expect(dialog.getByRole('button', { name: 'Boost for 7 gems' })).toBeDisabled();
  await page.keyboard.press('Escape');
  const upgrade = page.locator('[data-action="upgrade:21"]');
  await upgrade.tap();
  const review = page.getByRole('dialog', { name: 'Upgrade Dark Elixir Drill to Level 2?' });
  await expect(review).toContainText('Production Rate: per hour');
  await expect(review).toContainText('Capacity');
  await page.keyboard.press('Escape');
  await expect(upgrade).toBeFocused();
  await expect(page.locator('[data-resource="gems"]').first()).toHaveText('3');
  expect(await page.evaluate(() => window.__game.model.busy)).toBe(0);
  await upgrade.tap();
  await review.locator('[data-action="producer-upgrade-commit:21,1"]').tap();
  expect(await page.evaluate(() => window.__game.model.busy)).toBe(1);
});

test('a charged mine displays earned and remaining bolts and keeps the update notice clear of selection', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await selectVillageProducer(page, 17, 2);
  const marks = page.locator('.producer-charge-marks');
  await expect(marks.locator('img[src$="charge-on.webp"]')).toHaveCount(2);
  await expect(marks.locator('img[src$="charge-off.webp"]')).toHaveCount(1);
  await page.evaluate(() => {
    const button = document.createElement('button');
    button.id = 'update-ready'; button.textContent = 'Update ready · Reload'; document.body.append(button);
  });
  await expect(page.locator('#update-ready')).toBeHidden();
  await expect(page.getByRole('button', { name: /Supercharge Gold Mine/ })).toBeVisible();
  const all = page.getByRole('button', { name: 'Boost All, 77 gems' });
  await all.tap();
  await page.keyboard.press('Escape');
  await expect(all).toBeFocused();
  await page.getByLabel('More Gold Mine actions').tap();
  await page.getByRole('button', { name: 'Close building' }).tap();
  await expect(marks).toHaveCount(0);
  await expect(page.locator('#update-ready')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__game.scene.selectedNameplateText)).toBe('');
});

test('the Drill Supercharge review shows the live quote and spends on Confirm', async ({ page }) => {
  await page.setViewportSize({ width: 852, height: 393 });
  await selectVillageProducer(page, 17, 2);
  const quote = await page.evaluate(async () => {
    const { model: m } = window.__game;
    const { superchargeQuote } = await import('/src/game/native-supercharge.ts');
    const { BUILDINGS } = await import('/src/game/data.ts');
    const drill = m.state.buildings.find(b => b.id === 21)!;
    drill.level = BUILDINGS.darkdrill.maxLevel;
    const q = superchargeQuote('darkdrill', 0)!;
    m.state[q.resource] = q.cost;
    m.changed();
    return q;
  });
  await select(page, 21);
  const button = page.getByRole('button', { name: /Supercharge Dark Elixir Drill/ });
  await button.tap();
  const dialog = page.getByRole('dialog', { name: 'Supercharge Dark Elixir Drill to Charge 1?' });
  await expect(dialog).toBeVisible();
  const balance = () => page.evaluate(r => window.__game.model.state[r], quote.resource);
  expect(await balance()).toBe(quote.cost);
  await expect(dialog.locator('.charge-stat')).toHaveCount(3);
  await expect(dialog.locator('.charge-stat.improved')).toHaveCount(2);
  await expect(dialog.locator('.charge-stat.improved strong')).toHaveText(['+ 9', '+ 207']);
  await dialog.getByRole('button', { name: 'Supercharge details' }).tap();
  await expect(dialog.getByRole('table')).toBeVisible();
  await dialog.getByRole('button', { name: 'About Supercharges' }).tap();
  const help = page.getByRole('dialog', { name: 'Supercharge!' });
  await expect(help).toContainText('using your Builders');
  await page.keyboard.press('Escape');
  await expect(dialog.getByRole('button', { name: 'About Supercharges' })).toBeFocused();
  await expect(dialog.getByRole('table')).toBeVisible();
  await dialog.getByRole('button', { name: 'Close', exact: true }).tap();
  await expect(button).toBeFocused();
  expect(await balance()).toBe(quote.cost);
  await button.tap();
  await dialog.getByRole('button', { name: /Confirm Supercharge/ }).tap();
  await expect(dialog).toHaveCount(0);
  expect(await balance()).toBe(0);
  await page.reload();
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
  const saved = await page.evaluate(() => {
    const m = window.__game.model;
    const drill = m.buildings.find(b => b.id === 21)!;
    return { job: drill.improving, seconds: (drill.upgradeEnd! - drill.upgradeStart!) / 1000, builders: m.busy };
  });
  expect(saved).toEqual({ job: 'supercharge', seconds: quote.seconds, builders: 1 });
});

test('a resource shortfall returns to the same charged mine and a busy builder cannot start it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await selectVillageProducer(page, 17, 2);
  const cost = await page.evaluate(async () => {
    const { model: m } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const { superchargeQuote } = await import('/src/game/native-supercharge.ts');
    const q = superchargeQuote('goldmine', 2)!;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'elixirstorage', 3, 5, 18));
    m.state[q.resource] = q.cost - 1;
    m.changed();
    return q.cost;
  });
  const charge = page.getByRole('button', { name: /Supercharge Gold Mine/ });
  await charge.tap();
  const review = page.getByRole('dialog', { name: 'Supercharge Gold Mine to Charge 3?' });
  const confirm = review.getByRole('button', { name: /Confirm Supercharge/ });
  await confirm.tap();
  await expect(page.locator('.shortfall-body')).toBeVisible();
  await page.locator('.shortfall-body [data-action="close"]').tap();
  await expect(review).toBeVisible();
  await expect(confirm).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.state.elixir)).toBe(cost - 1);
  await page.evaluate(() => {
    const m = window.__game.model;
    const other = m.state.buildings.find(b => b.id === 11)!;
    other.upgradeStart = m.clock; other.upgradeEnd = m.clock + 60000;
    m.changed();
  });
  await expect(confirm).toBeDisabled();
  await expect(review.getByRole('status')).toHaveText('All builders are busy.');
  await page.keyboard.press('Escape');
  await expect(charge).toBeFocused();
});

test('Mine Info restores details through an upgrade and a declined shortfall', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await selectVillageProducer(page, 5);
  await page.evaluate(() => { const m = window.__game.model; m.state.elixir = 0; m.changed(); });
  const info = page.getByRole('button', { name: 'Info', exact: true });
  await info.tap();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveAccessibleName('Gold Mine Level 5');
  await dialog.getByRole('button', { name: 'Gold Mine details' }).tap();
  await expect(dialog).toContainText('The Gold Mine produces Gold.');
  const upgrade = dialog.getByRole('button', { name: 'Upgrade Gold Mine for 7,000 elixir' });
  await upgrade.tap();
  await expect(dialog).toHaveAccessibleName('Upgrade Gold Mine to Level 6?');
  await expect(dialog.getByRole('img', { name: 'Level 6 Gold Mine' })).toBeVisible();
  await expect(dialog.locator('.ci-tile strong')).toHaveText(['+ 50', '+ 300', '+ 10 000']);
  const confirm = dialog.getByRole('button', { name: 'Confirm upgrade of Gold Mine for 7,000 elixir' });
  await confirm.tap();
  await page.locator('.shortfall-body [data-action="close"]').tap();
  await expect(confirm).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog.getByRole('table')).toBeVisible();
  await expect(upgrade).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(info).toBeFocused();
  expect(await page.evaluate(() => [window.__game.model.busy, window.__game.model.state.gems])).toEqual([0, 100]);
});

test('Collector Hammer review consumes one item and the selected level advances for free', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await selectVillageProducer(page);
  await select(page, 20);
  await page.evaluate(() => { const m = window.__game.model; m.state.gold = 0; m.addMagicItem('hammer-of-building'); });
  await page.getByRole('button', { name: 'Info', exact: true }).tap();
  const dialog = page.getByRole('dialog');
  const hammer = dialog.getByRole('button', { name: 'Upgrade instantly with the Hammer of Building' });
  await hammer.tap();
  await dialog.getByRole('button', { name: 'Elixir Collector details' }).tap();
  await expect(hammer).toBeEnabled();
  await hammer.tap();
  await dialog.getByRole('button', { name: 'Confirm Hammer of Building' }).tap();
  await expect(dialog).toHaveAccessibleName('Elixir Collector Level 6');
  await expect(hammer).toBeDisabled();
  expect(await page.evaluate(() => {
    const m = window.__game.model;
    return [m.magicItemCount('hammer-of-building'), m.busy, m.state.gold];
  })).toEqual([0, 0, 0]);
});

test('Finish Now reviews the live producer timer and can be declined or paid exactly once', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await selectVillageProducer(page, 5);
  const quote = await page.evaluate(() => {
    const m = window.__game.model, mine = m.buildings.find(b => b.id === 10)!;
    m.upgrade(mine.id);
    return { end: mine.upgradeEnd, gems: m.state.gems, price: m.finishCost(mine) };
  });
  await page.getByRole('button', { name: 'Info', exact: true }).tap();
  await page.getByRole('button', { name: 'Gold Mine details' }).tap();
  const finish = page.getByRole('button', { name: 'Finish Gold Mine now' });
  await finish.tap();
  const popup = page.getByRole('dialog', { name: 'Finish now!' });
  const pay = popup.getByRole('button', { name: 'Confirm Finish Now for Gold Mine' });
  await expect(popup).toContainText('Do you want to finish the upgrade of Gold Mine?');
  await expect(pay).toHaveText(String(quote.price));
  await popup.getByRole('button', { name: 'Cancel' }).tap();
  await expect(finish).toBeFocused();
  await expect(page.getByRole('table')).toBeVisible();
  expect(await page.evaluate(() => [window.__game.model.buildings.find(b => b.id === 10)?.upgradeEnd,
    window.__game.model.state.gems])).toEqual([quote.end, quote.gems]);
  await finish.tap();
  await pay.tap();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Gold Mine Level 6');
  expect(await page.evaluate(() => [window.__game.model.busy, window.__game.model.state.gems])).toEqual([0, quote.gems - quote.price]);
});

test('an expired finish quote leaves the next job and gems intact', async ({ page }) => {
  await selectVillageProducer(page, 5);
  await page.evaluate(() => window.__game.model.upgrade(10));
  await page.locator('[data-action="finish:10"]').tap();
  const dialog = page.getByRole('dialog', { name: 'Finish now!' });
  await expect(dialog).toBeVisible();
  const state = await page.evaluate(() => {
    const m = window.__game.model, mine = m.buildings.find(b => b.id === 10)!;
    m.tick(mine.upgradeEnd! + 1);
    m.upgrade(10);
    return [mine.level, mine.upgradeEnd, m.state.gems];
  });
  await expect(dialog.getByRole('button', { name: 'Confirm Finish Now for Gold Mine' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Cancel' }).tap();
  expect(await page.evaluate(() => {
    const m = window.__game.model, b = m.buildings.find(b => b.id === 10)!;
    return [b.level, b.upgradeEnd, m.state.gems];
  })).toEqual(state);
});

test('an upgrading mine offers Cancel directly before Finish Now and refunds only on Okay', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await selectVillageProducer(page, 5);
  const initial = await page.evaluate(() => {
    const m = window.__game.model;
    m.state.elixir = 12000;
    m.upgrade(10);
    return m.buildings.find(b => b.id === 10)!.upgradeEnd;
  });
  const jobArt = () => page.evaluate(() => {
    const textures = window.__game.scene.children.list.flatMap(object => 'texture' in object && (object as Phaser.GameObjects.Image).visible
      ? [(object as Phaser.GameObjects.Image).texture.key] : []);
    return [textures.includes('producer-job-progress'), textures.includes('opening-builder')];
  });
  await expect.poll(jobArt).toEqual([true, true]);
  const row = page.getByRole('region', { name: 'Selected Gold Mine' });
  await expect(row.locator('.cannon-commands button')).toHaveText(['Info', 'Cancel', /^\d+Finish Now$/]);
  const spacing = await row.locator('.producer-command-cancel').evaluate(button => {
    const left = button.getBoundingClientRect(), right = button.nextElementSibling!.getBoundingClientRect();
    return (right.x - left.x + (right.width - left.width) / 2) / ((left.width + right.width) / 2);
  });
  expect(Math.abs(spacing - 85 / 74.5)).toBeLessThan(.02);
  const cancel = row.getByRole('button', { name: 'Cancel Gold Mine upgrade' });
  const prompt = page.getByRole('dialog', { name: 'Stop upgrade?' });
  await cancel.tap();
  await expect(prompt).toContainText('Do you really want to stop upgrading Gold Mine? Only 50% of the cost will be refunded.');
  await prompt.getByRole('button', { name: 'Cancel' }).tap();
  await expect(cancel).toBeFocused();
  expect(await page.evaluate(() => [window.__game.model.buildings.find(b => b.id === 10)!.upgradeEnd, window.__game.model.state.elixir])).toEqual([initial, 5000]);
  await cancel.tap();
  await prompt.getByRole('button', { name: 'Okay' }).tap();
  await expect(row.getByRole('button', { name: 'Info' })).toBeFocused();
  await expect.poll(jobArt).toEqual([false, false]);
  expect(await page.evaluate(() => [window.__game.model.busy, window.__game.model.state.elixir, window.__game.model.state.gems])).toEqual([0, 8500, 100]);
});

test('a running construction offers gems and reviews exactly the book shown', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await selectVillageProducer(page, 5);
  await page.evaluate(() => {
    const m = window.__game.model, b = m.buildings.find(b => b.id === 10)!;
    b.constructing = true; b.upgradeStart = m.clock; b.upgradeEnd = m.clock + 60_000;
    m.addMagicItem('book-of-everything'); m.addMagicItem('book-of-building');
    m.changed();
  });
  const row = page.getByRole('region', { name: 'Selected Gold Mine' });
  await expect(row.getByRole('button', { name: /Cancel.*upgrade/ })).toHaveCount(0);
  const launcher = row.getByRole('button', { name: 'Finish with the Book of Building' });
  await launcher.tap();
  const dialog = page.getByRole('dialog', { name: 'Finish now!' });
  await expect(dialog).toContainText('Do you want to finish the construction of Gold Mine with Book of Building?');
  await page.keyboard.press('Escape');
  await expect(launcher).toBeFocused();
  await launcher.tap();
  await page.evaluate(() => {
    const m = window.__game.model;
    delete m.state.magicItems?.['book-of-building'];
    m.changed();
  });
  await expect(dialog.getByRole('button', { name: 'Use one Book of Building' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Cancel' }).tap();
  await row.getByRole('button', { name: 'Finish with the Book of Everything' }).tap();
  await dialog.getByRole('button', { name: 'Use one Book of Everything' }).tap();
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(() => [window.__game.model.busy, window.__game.model.state.gems,
    window.__game.model.magicItemCount('book-of-everything'), window.__game.model.buildings.find(b => b.id === 10)!.constructing])).toEqual([0, 100, 0, false]);
});

test('a stopped Supercharge warns about storage space and retains the earned charge', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await selectVillageProducer(page, 17, 1);
  await page.evaluate(async () => {
    const m = window.__game.model;
    const { superchargeQuote } = await import('/src/game/native-supercharge.ts');
    m.state.elixir = superchargeQuote('goldmine', 1)!.cost;
    m.supercharge(10);
    m.state.elixir = m.resourceCap('elixir') - 250;
    m.changed();
  });
  await page.getByRole('button', { name: 'Cancel Gold Mine upgrade' }).tap();
  const dialog = page.getByRole('dialog', { name: 'Stop upgrade?' });
  await expect(dialog).toContainText('Do you really want to stop Supercharging Gold Mine?');
  await expect(dialog).toContainText('Room in storage for 250 Elixir.');
  await dialog.getByRole('button', { name: 'Okay' }).tap();
  await expect(page.locator('.producer-charge-marks')).toHaveAccessibleName('Supercharge 1 of 3');
  expect(await page.evaluate(() => {
    const m = window.__game.model;
    return [m.busy, m.state.elixir === m.resourceCap('elixir'), m.buildings.find(b => b.id === 10)!.supercharge];
  })).toEqual([0, true, 1]);
});
